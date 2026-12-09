import { describe, expect, it } from "vitest";
import { assert_tenant_scoped, Tenant_Scope_Error } from "@/lib/db/tenant_guard";
import { Audit_Metadata_Error, sanitize_audit_metadata } from "@/modules/audit/services/audit_service";

describe("assert_tenant_scoped", () => {
  it("rejects unscoped reads and writes on tenant models", () => {
    expect(() => assert_tenant_scoped("person", "findMany", {})).toThrow(Tenant_Scope_Error);
    expect(() => assert_tenant_scoped("person", "findUnique", { where: { id: "p1" } })).toThrow(Tenant_Scope_Error);
    expect(() => assert_tenant_scoped("legal_case", "updateMany", { where: { status: "active" }, data: {} })).toThrow(
      Tenant_Scope_Error,
    );
    expect(() => assert_tenant_scoped("person", "create", { data: { first_name: "x" } })).toThrow(Tenant_Scope_Error);
    expect(() => assert_tenant_scoped("tag", "createMany", { data: [{ law_firm_id: "a" }, { name: "x" }] })).toThrow(
      Tenant_Scope_Error,
    );
  });

  it("rejects a non-literal law_firm_id filter", () => {
    expect(() => assert_tenant_scoped("person", "findMany", { where: { law_firm_id: { in: ["a", "b"] } } })).toThrow(
      Tenant_Scope_Error,
    );
  });

  it("accepts scoped queries", () => {
    expect(() => assert_tenant_scoped("person", "findMany", { where: { law_firm_id: "a" } })).not.toThrow();
    expect(() =>
      assert_tenant_scoped("person", "findUnique", { where: { id_law_firm_id: { id: "p1", law_firm_id: "a" } } }),
    ).not.toThrow();
    expect(() =>
      assert_tenant_scoped("person", "findFirst", { where: { AND: [{ law_firm_id: "a" }, { id: "p1" }] } }),
    ).not.toThrow();
    expect(() => assert_tenant_scoped("person", "create", { data: { law_firm_id: "a" } })).not.toThrow();
  });

  it("ignores non-tenant models", () => {
    expect(() => assert_tenant_scoped("user", "findMany", {})).not.toThrow();
  });
});

describe("sanitize_audit_metadata", () => {
  it("rejects keys that could carry personal data", () => {
    for (const key of ["document_number", "birth_date", "search_query", "phone", "verification_code"]) {
      expect(() => sanitize_audit_metadata({ [key]: "x" })).toThrow(Audit_Metadata_Error);
    }
  });

  it("keeps safe keys and truncates long strings", () => {
    const result = sanitize_audit_metadata({ field_name: "document_number_field", previous_role: "plaintiff", note: "a".repeat(500) });
    expect(result?.previous_role).toBe("plaintiff");
    expect(String(result?.note).length).toBe(200);
  });
});
