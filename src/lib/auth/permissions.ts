/**
 * Role / permission matrix (docs/PERMISSIONS.md). Deny by default: anything
 * not granted here or by an explicit per-member override is denied.
 */

export const all_permissions = [
  "person.read",
  "person.create",
  "person.update",
  "person.archive",
  "person.reveal_protected",
  "case.read",
  "case.create",
  "case.update",
  "case.archive",
  "participant.manage",
  "document.read",
  "document.upload",
  "document.download",
  "document.delete",
  "tag.manage",
  "data.export",
  "audit.read",
  "member.manage",
  "firm.settings",
] as const;

export type Permission = (typeof all_permissions)[number];

export const member_roles = ["admin", "lawyer", "assistant", "read_only"] as const;
export type Member_Role = (typeof member_roles)[number];

const read_permissions: Permission[] = ["person.read", "case.read", "document.read"];

export const role_permissions: Readonly<Record<Member_Role, ReadonlySet<Permission>>> = {
  admin: new Set<Permission>(all_permissions),
  lawyer: new Set<Permission>([
    ...read_permissions,
    "person.create",
    "person.update",
    "person.archive",
    "person.reveal_protected",
    "case.create",
    "case.update",
    "case.archive",
    "participant.manage",
    "document.upload",
    "document.download",
    "document.delete",
    "tag.manage",
  ]),
  assistant: new Set<Permission>([
    ...read_permissions,
    "person.create",
    "person.update",
    "person.reveal_protected",
    "participant.manage",
    "document.upload",
    "document.download",
  ]),
  read_only: new Set<Permission>(read_permissions),
};

/**
 * Permissions that may be granted to a role through an override. Membership
 * and firm administration can never be granted to non-admins this way.
 */
export const overridable_permissions: Readonly<Record<Member_Role, ReadonlySet<Permission>>> = {
  admin: new Set(),
  lawyer: new Set<Permission>(["data.export"]),
  assistant: new Set<Permission>(["case.create", "case.update"]),
  read_only: new Set<Permission>(["person.reveal_protected", "document.download"]),
};

export type Permission_Override = { permission: string; granted: boolean };

export function is_permission(value: string): value is Permission {
  return (all_permissions as readonly string[]).includes(value);
}

/** Effective permission set for a role plus its explicit overrides. */
export function resolve_permissions(
  role: Member_Role,
  overrides: readonly Permission_Override[] = [],
): ReadonlySet<Permission> {
  const effective = new Set(role_permissions[role]);
  for (const override of overrides) {
    if (!is_permission(override.permission)) continue;
    if (override.granted) {
      if (overridable_permissions[role].has(override.permission)) effective.add(override.permission);
    } else if (role !== "admin") {
      // Revocations are allowed for any non-admin permission.
      effective.delete(override.permission);
    }
  }
  return effective;
}

export class Authorization_Error extends Error {
  constructor(public readonly reason: "unauthenticated" | "no_membership" | "forbidden") {
    super(reason === "unauthenticated" ? "Authentication required" : "Not allowed");
    this.name = "Authorization_Error";
  }
}

export function has_permission(context: { permissions: ReadonlySet<Permission> }, permission: Permission): boolean {
  return context.permissions.has(permission);
}

export function require_permission(context: { permissions: ReadonlySet<Permission> }, permission: Permission): void {
  if (!has_permission(context, permission)) throw new Authorization_Error("forbidden");
}
