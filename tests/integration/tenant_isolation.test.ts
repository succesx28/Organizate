import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolve_firm_context } from "@/lib/auth/firm_context";
import { Authorization_Error } from "@/lib/auth/permissions";
import { prisma, tenant_db } from "@/lib/db/prisma";
import { Tenant_Scope_Error } from "@/lib/db/tenant_guard";
import { compute_document_lookup_hash, field_cipher } from "@/lib/encryption";
import { decrypt_person_field } from "@/modules/persons/services/person_protected_fields";
import { record_audit_event } from "@/modules/audit/services/audit_service";
import {
  create_test_case,
  create_test_firm,
  create_test_member,
  create_test_person,
  create_test_user,
  reset_database,
} from "../support/test_factories";

/**
 * Phase 2 exit criterion: data of two fictitious law firms stays completely
 * separated, both at the application layer and at the database layer.
 */
describe("multi-tenant isolation", () => {
  let firm_a: { id: string };
  let firm_b: { id: string };
  let user_a: { id: string };
  let user_b: { id: string };
  let person_a: Awaited<ReturnType<typeof create_test_person>>;
  let person_b: Awaited<ReturnType<typeof create_test_person>>;
  let case_a: { id: string };
  let case_b: { id: string };

  beforeAll(async () => {
    await reset_database();
    firm_a = await create_test_firm("Estudio Ficticio A");
    firm_b = await create_test_firm("Estudio Ficticio B");
    user_a = await create_test_user("a");
    user_b = await create_test_user("b");
    await create_test_member(firm_a.id, user_a.id, "lawyer");
    await create_test_member(firm_b.id, user_b.id, "lawyer");
    person_a = await create_test_person(firm_a.id, user_a.id, "00000011");
    person_b = await create_test_person(firm_b.id, user_b.id, "00000022");
    case_a = await create_test_case(firm_a.id, user_a.id, "00001-2026-0-1801-JR-FC-01");
    case_b = await create_test_case(firm_b.id, user_b.id, "00002-2026-0-1801-JR-FC-01");
  });

  afterAll(async () => {
    await reset_database();
    await prisma.$disconnect();
  });

  describe("firm context", () => {
    it("resolves the user's own law firm", async () => {
      const context = await resolve_firm_context(prisma, { user_id: user_a.id });
      expect(context.law_firm_id).toBe(firm_a.id);
      expect(context.permissions.has("person.create")).toBe(true);
    });

    it("ignores a preferred law firm where the user has no membership", async () => {
      const context = await resolve_firm_context(prisma, { user_id: user_a.id, preferred_law_firm_id: firm_b.id });
      expect(context.law_firm_id).toBe(firm_a.id);
    });

    it("honors a preferred law firm when the user is an active member of several", async () => {
      const multi_user = await create_test_user("multi");
      await create_test_member(firm_a.id, multi_user.id, "read_only");
      await create_test_member(firm_b.id, multi_user.id, "admin");
      const context = await resolve_firm_context(prisma, { user_id: multi_user.id, preferred_law_firm_id: firm_b.id });
      expect(context.law_firm_id).toBe(firm_b.id);
      expect(context.role).toBe("admin");
    });

    it("denies users whose only membership is disabled", async () => {
      const disabled_user = await create_test_user("disabled");
      await create_test_member(firm_a.id, disabled_user.id, "admin", "disabled");
      await expect(resolve_firm_context(prisma, { user_id: disabled_user.id })).rejects.toBeInstanceOf(
        Authorization_Error,
      );
    });

    it("applies permission overrides stored in the database", async () => {
      const assistant = await create_test_user("assistant");
      const member = await create_test_member(firm_a.id, assistant.id, "assistant");
      await prisma.member_permission_override.create({
        data: { law_firm_id: firm_a.id, member_id: member.id, permission: "case.create", granted: true },
      });
      const context = await resolve_firm_context(prisma, { user_id: assistant.id });
      expect(context.permissions.has("case.create")).toBe(true);
    });
  });

  describe("application layer (tenant_db)", () => {
    it("rejects queries that are not scoped by law_firm_id", async () => {
      await expect(tenant_db.person.findMany()).rejects.toBeInstanceOf(Tenant_Scope_Error);
      await expect(tenant_db.person.findUnique({ where: { id: person_b.id } })).rejects.toBeInstanceOf(
        Tenant_Scope_Error,
      );
    });

    it("firm A cannot read firm B's person by id", async () => {
      const found = await tenant_db.person.findFirst({ where: { id: person_b.id, law_firm_id: firm_a.id } });
      expect(found).toBeNull();
    });

    it("firm A cannot update or archive firm B's case", async () => {
      const result = await tenant_db.legal_case.updateMany({
        where: { id: case_b.id, law_firm_id: firm_a.id },
        data: { archived_at: new Date() },
      });
      expect(result.count).toBe(0);
    });

    it("listings only return the active firm's rows", async () => {
      const persons = await tenant_db.person.findMany({ where: { law_firm_id: firm_a.id }, select: { id: true } });
      expect(persons.map((person) => person.id)).toEqual([person_a.id]);
    });

    it("the same document number in another firm does not match the lookup hash", async () => {
      const hash_in_a = compute_document_lookup_hash({
        law_firm_id: firm_a.id,
        document_type: "dni",
        document_number: "00000022",
      });
      const found = await tenant_db.person.findFirst({
        where: { law_firm_id: firm_a.id, document_number_lookup_hash: hash_in_a },
      });
      expect(found).toBeNull();
    });
  });

  describe("database layer (composite foreign keys)", () => {
    it("rejects linking a person of firm A to a case of firm B", async () => {
      await expect(
        prisma.case_participant.create({
          data: { law_firm_id: firm_b.id, case_id: case_b.id, person_id: person_a.id, role: "plaintiff" },
        }),
      ).rejects.toThrow();
      await expect(
        prisma.case_participant.create({
          data: { law_firm_id: firm_a.id, case_id: case_b.id, person_id: person_a.id, role: "plaintiff" },
        }),
      ).rejects.toThrow();
    });

    it("allows linking within the same firm and prevents duplicate relations", async () => {
      const data = { law_firm_id: firm_a.id, case_id: case_a.id, person_id: person_a.id, role: "plaintiff" as const };
      await prisma.case_participant.create({ data });
      await expect(prisma.case_participant.create({ data })).rejects.toThrow();
      // A different role in the same case is allowed.
      await prisma.case_participant.create({ data: { ...data, role: "representative" } });
    });

    it("rejects documents and tags that cross law firms", async () => {
      await expect(
        prisma.document.create({
          data: {
            law_firm_id: firm_a.id,
            person_id: person_b.id,
            uploaded_by_user_id: user_a.id,
            name: "Documento ficticio",
            kind: "other",
            storage_key: `test/${person_b.id}`,
            mime_type: "application/pdf",
            size_bytes: 1,
            checksum_sha256: "0".repeat(64),
          },
        }),
      ).rejects.toThrow();

      const tag_b = await prisma.tag.create({ data: { law_firm_id: firm_b.id, name: "Etiqueta B" } });
      await expect(
        prisma.person_tag.create({ data: { law_firm_id: firm_a.id, person_id: person_a.id, tag_id: tag_b.id } }),
      ).rejects.toThrow();
    });

    it("enforces one person per document number within a firm", async () => {
      await expect(create_test_person(firm_a.id, user_a.id, "00000011")).rejects.toThrow();
      // The same number is independent in another firm.
      await expect(create_test_person(firm_b.id, user_b.id, "00000011")).resolves.toBeTruthy();
    });
  });

  describe("protected fields at rest", () => {
    it("stores no plaintext document number and decrypts only with the right firm", async () => {
      const row = await prisma.person.findUniqueOrThrow({ where: { id: person_a.id } });
      expect(row.document_number_ciphertext).not.toContain("00000011");
      expect(row.document_number_suffix).toBe("11");
      expect(
        decrypt_person_field(field_cipher, { law_firm_id: firm_a.id, person_id: person_a.id }, "document_number", row.document_number_ciphertext),
      ).toBe("00000011");
      expect(() =>
        decrypt_person_field(field_cipher, { law_firm_id: firm_b.id, person_id: person_a.id }, "document_number", row.document_number_ciphertext),
      ).toThrow();
    });
  });

  describe("audit", () => {
    it("records events scoped to the firm without personal data", async () => {
      await record_audit_event(tenant_db, { law_firm_id: firm_a.id, user_id: user_a.id }, {
        action: "person.field_revealed",
        entity_type: "person",
        entity_id: person_a.id,
        metadata: { field_name: "document_number" },
      });
      const logs_b = await tenant_db.audit_log.findMany({ where: { law_firm_id: firm_b.id } });
      expect(logs_b).toHaveLength(0);
      const logs_a = await tenant_db.audit_log.findMany({ where: { law_firm_id: firm_a.id } });
      expect(JSON.stringify(logs_a)).not.toContain("00000011");
    });
  });
});
