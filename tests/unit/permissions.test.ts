import { describe, expect, it } from "vitest";
import {
  all_permissions,
  Authorization_Error,
  require_permission,
  resolve_permissions,
} from "@/lib/auth/permissions";

describe("role matrix", () => {
  it("gives admins every permission", () => {
    expect(resolve_permissions("admin").size).toBe(all_permissions.length);
  });

  it("restricts read_only to reading", () => {
    const permissions = resolve_permissions("read_only");
    expect([...permissions].sort()).toEqual(["case.read", "document.read", "person.read"]);
  });

  it("does not let lawyers or assistants manage members or read the audit log", () => {
    for (const role of ["lawyer", "assistant"] as const) {
      const permissions = resolve_permissions(role);
      expect(permissions.has("member.manage")).toBe(false);
      expect(permissions.has("audit.read")).toBe(false);
      expect(permissions.has("firm.settings")).toBe(false);
    }
  });

  it("denies case creation to assistants unless overridden", () => {
    expect(resolve_permissions("assistant").has("case.create")).toBe(false);
    expect(resolve_permissions("assistant", [{ permission: "case.create", granted: true }]).has("case.create")).toBe(
      true,
    );
  });

  it("ignores overrides that are not allowed for the role or unknown", () => {
    const permissions = resolve_permissions("read_only", [
      { permission: "member.manage", granted: true },
      { permission: "made.up", granted: true },
    ]);
    expect(permissions.has("member.manage")).toBe(false);
  });

  it("allows revoking a permission from non-admins only", () => {
    expect(
      resolve_permissions("lawyer", [{ permission: "person.reveal_protected", granted: false }]).has(
        "person.reveal_protected",
      ),
    ).toBe(false);
    expect(resolve_permissions("admin", [{ permission: "audit.read", granted: false }]).has("audit.read")).toBe(true);
  });

  it("require_permission throws a generic authorization error", () => {
    const context = { permissions: resolve_permissions("read_only") };
    expect(() => require_permission(context, "person.create")).toThrow(Authorization_Error);
    expect(() => require_permission(context, "person.read")).not.toThrow();
  });
});
