import type { PrismaClient } from "@/generated/prisma/client";
import {
  Authorization_Error,
  type Member_Role,
  type Permission,
  resolve_permissions,
} from "@/lib/auth/permissions";

/**
 * Authorized context of every business operation. It is derived ONLY from the
 * authenticated user id and the database; the client never supplies the law
 * firm, the role or the permissions.
 */
export type Firm_Context = {
  user_id: string;
  law_firm_id: string;
  member_id: string;
  role: Member_Role;
  permissions: ReadonlySet<Permission>;
};

export type Membership_Summary = {
  law_firm_id: string;
  law_firm_name: string;
  role: Member_Role;
};

type Membership_Db = Pick<PrismaClient, "law_firm_member">;

/** Active memberships of a user, oldest first. */
export async function list_active_memberships(db: Membership_Db, user_id: string): Promise<Membership_Summary[]> {
  const memberships = await db.law_firm_member.findMany({
    where: { user_id, status: "active" },
    orderBy: { created_at: "asc" },
    select: { law_firm_id: true, role: true, law_firm: { select: { name: true } } },
  });
  return memberships.map((membership) => ({
    law_firm_id: membership.law_firm_id,
    law_firm_name: membership.law_firm.name,
    role: membership.role,
  }));
}

/**
 * Resolves the firm context for a user. `preferred_law_firm_id` (e.g. the
 * session's active law firm) is honored only if the user has an ACTIVE
 * membership there; otherwise the oldest active membership is used.
 */
export async function resolve_firm_context(
  db: Membership_Db,
  input: { user_id: string; preferred_law_firm_id?: string | null },
): Promise<Firm_Context> {
  const memberships = await db.law_firm_member.findMany({
    where: { user_id: input.user_id, status: "active" },
    orderBy: { created_at: "asc" },
    select: {
      id: true,
      law_firm_id: true,
      role: true,
      permission_overrides: { select: { permission: true, granted: true } },
    },
  });
  if (memberships.length === 0) throw new Authorization_Error("no_membership");

  const selected =
    memberships.find((membership) => membership.law_firm_id === input.preferred_law_firm_id) ?? memberships[0]!;

  return {
    user_id: input.user_id,
    law_firm_id: selected.law_firm_id,
    member_id: selected.id,
    role: selected.role,
    permissions: resolve_permissions(selected.role, selected.permission_overrides),
  };
}
