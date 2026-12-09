import "server-only";
import { randomUUID } from "node:crypto";
import type { Firm_Context } from "@/lib/auth/firm_context";
import {
  type Member_Role,
  is_permission,
  overridable_permissions,
  require_permission,
} from "@/lib/auth/permissions";
import { tenant_db } from "@/lib/db/prisma";
import { Domain_Error, Not_Found_Error } from "@/lib/errors";
import { record_audit_event } from "@/modules/audit/services/audit_service";

/** Creates a law firm with `user_id` as its first admin. */
export async function create_law_firm_for_user(user_id: string, law_firm_name: string) {
  return tenant_db.$transaction(async (tx) => {
    const law_firm = await tx.law_firm.create({ data: { name: law_firm_name } });
    await tx.law_firm_member.create({ data: { law_firm_id: law_firm.id, user_id, role: "admin", status: "active" } });
    return law_firm;
  });
}

/** Sets the session's active law firm after checking an ACTIVE membership there. */
export async function switch_active_law_firm(input: { session_id: string; user_id: string; law_firm_id: string }) {
  const membership = await tenant_db.law_firm_member.findFirst({
    where: { user_id: input.user_id, law_firm_id: input.law_firm_id, status: "active" },
    select: { id: true },
  });
  if (!membership) throw new Not_Found_Error();
  await tenant_db.session.update({
    where: { id: input.session_id },
    data: { active_law_firm_id: input.law_firm_id },
  });
  await record_audit_event(tenant_db, { law_firm_id: input.law_firm_id, user_id: input.user_id }, {
    action: "firm.switched",
    entity_type: "law_firm",
    entity_id: input.law_firm_id,
  });
}

export async function get_law_firm(context: Firm_Context) {
  return tenant_db.law_firm.findUniqueOrThrow({
    where: { id: context.law_firm_id },
    select: { id: true, name: true, time_zone: true, created_at: true },
  });
}

export async function update_law_firm(context: Firm_Context, input: { name: string }) {
  require_permission(context, "firm.settings");
  await tenant_db.$transaction(async (tx) => {
    await tx.law_firm.update({ where: { id: context.law_firm_id }, data: { name: input.name } });
    await record_audit_event(tx, context, { action: "firm.settings_changed", entity_type: "law_firm", entity_id: context.law_firm_id });
  });
}

export async function list_members(context: Firm_Context) {
  require_permission(context, "member.manage");
  return tenant_db.law_firm_member.findMany({
    where: { law_firm_id: context.law_firm_id },
    orderBy: [{ status: "asc" }, { created_at: "asc" }],
    select: {
      id: true,
      role: true,
      status: true,
      created_at: true,
      user: { select: { id: true, name: true, email: true, email_verified: true } },
      permission_overrides: { select: { permission: true, granted: true } },
    },
  });
}

type Transaction = Parameters<Parameters<typeof tenant_db.$transaction>[0]>[0];

async function find_member_in_firm(tx: Transaction, context: Firm_Context, member_id: string) {
  const member = await tx.law_firm_member.findFirst({
    where: { id: member_id, law_firm_id: context.law_firm_id },
    select: { id: true, user_id: true, role: true, status: true },
  });
  if (!member) throw new Not_Found_Error();
  return member;
}

/** Throws if the change would leave the firm without an active admin. */
async function assert_admin_remains(tx: Transaction, context: Firm_Context, excluded_member_id: string) {
  const other_admins = await tx.law_firm_member.count({
    where: { law_firm_id: context.law_firm_id, role: "admin", status: "active", id: { not: excluded_member_id } },
  });
  if (other_admins === 0) throw new Domain_Error("El estudio debe conservar al menos un administrador activo.");
}

/**
 * Adds a member. If the email has no account yet, a user without password is
 * created and must define one through the emailed link (returned flag).
 */
export async function add_member(
  context: Firm_Context,
  input: { name: string; email: string; role: Member_Role },
): Promise<{ needs_password: boolean; email: string }> {
  require_permission(context, "member.manage");
  return tenant_db.$transaction(async (tx) => {
    let user = await tx.user.findUnique({
      where: { email: input.email },
      select: { id: true, accounts: { where: { provider_id: "credential" }, select: { id: true } } },
    });
    if (!user) {
      user = await tx.user.create({
        data: { id: randomUUID(), name: input.name, email: input.email, email_verified: false },
        select: { id: true, accounts: { select: { id: true } } },
      });
    }
    const existing = await tx.law_firm_member.findFirst({
      where: { law_firm_id: context.law_firm_id, user_id: user.id },
      select: { id: true },
    });
    if (existing) throw new Domain_Error("Esa persona ya es miembro del estudio.");

    const member = await tx.law_firm_member.create({
      data: { law_firm_id: context.law_firm_id, user_id: user.id, role: input.role, status: "active" },
    });
    await record_audit_event(tx, context, {
      action: "member.invited",
      entity_type: "member",
      entity_id: member.id,
      metadata: { role: input.role },
    });
    return { needs_password: user.accounts.length === 0, email: input.email };
  });
}

export async function change_member_role(context: Firm_Context, input: { member_id: string; role: Member_Role }) {
  require_permission(context, "member.manage");
  if (input.member_id === context.member_id) throw new Domain_Error("No puedes cambiar tu propio rol.");
  await tenant_db.$transaction(async (tx) => {
    const member = await find_member_in_firm(tx, context, input.member_id);
    if (member.role === "admin" && input.role !== "admin") await assert_admin_remains(tx, context, member.id);
    await tx.law_firm_member.update({ where: { id: member.id }, data: { role: input.role } });
    // Overrides are role specific: clear them when the role changes.
    await tx.member_permission_override.deleteMany({ where: { law_firm_id: context.law_firm_id, member_id: member.id } });
    await record_audit_event(tx, context, {
      action: "member.role_changed",
      entity_type: "member",
      entity_id: member.id,
      metadata: { previous_role: member.role, new_role: input.role },
    });
  });
}

export async function set_member_status(context: Firm_Context, input: { member_id: string; status: "active" | "disabled" }) {
  require_permission(context, "member.manage");
  if (input.member_id === context.member_id) throw new Domain_Error("No puedes desactivar tu propia membresía.");
  await tenant_db.$transaction(async (tx) => {
    const member = await find_member_in_firm(tx, context, input.member_id);
    if (input.status === "disabled" && member.role === "admin") await assert_admin_remains(tx, context, member.id);
    await tx.law_firm_member.update({ where: { id: member.id }, data: { status: input.status } });
    await record_audit_event(tx, context, {
      action: "member.disabled",
      entity_type: "member",
      entity_id: member.id,
      metadata: { new_status: input.status },
    });
  });
}

export async function set_member_override(
  context: Firm_Context,
  input: { member_id: string; permission: string; state: "grant" | "revoke" | "default" },
) {
  require_permission(context, "member.manage");
  if (!is_permission(input.permission)) throw new Domain_Error("Permiso desconocido.");
  const permission = input.permission;
  await tenant_db.$transaction(async (tx) => {
    const member = await find_member_in_firm(tx, context, input.member_id);
    if (member.role === "admin") throw new Domain_Error("Los administradores tienen todos los permisos.");
    if (input.state === "grant" && !overridable_permissions[member.role].has(permission)) {
      throw new Domain_Error("Ese permiso no puede concederse a este rol.");
    }
    await tx.member_permission_override.deleteMany({
      where: { law_firm_id: context.law_firm_id, member_id: member.id, permission },
    });
    if (input.state !== "default") {
      await tx.member_permission_override.create({
        data: { law_firm_id: context.law_firm_id, member_id: member.id, permission, granted: input.state === "grant" },
      });
    }
    await record_audit_event(tx, context, {
      action: "member.permission_changed",
      entity_type: "member",
      entity_id: member.id,
      metadata: { permission, state: input.state },
    });
  });
}
