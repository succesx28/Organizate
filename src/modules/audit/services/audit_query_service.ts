import "server-only";
import type { Firm_Context } from "@/lib/auth/firm_context";
import { require_permission } from "@/lib/auth/permissions";
import { tenant_db } from "@/lib/db/prisma";

export type Audit_Event_Row = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  user_name: string | null;
  created_at: Date;
};

/** Latest audit events of the active firm (admins only). */
export async function list_audit_events(context: Firm_Context, options: { limit?: number; entity?: { type: string; id: string } } = {}) {
  require_permission(context, "audit.read");
  return query_audit_events(context, options);
}

/**
 * Activity history of one record, visible to anyone who can read that record
 * (spec: "historial de actividad permitido"). Callers must check read access.
 */
export async function list_entity_activity(context: Firm_Context, entity: { type: string; id: string }) {
  return query_audit_events(context, { entity, limit: 30 });
}

/** The current user's own recent activity in the active firm (no extra permission needed). */
export async function list_own_activity(context: Firm_Context, limit = 10) {
  return query_audit_events(context, { limit, user_id: context.user_id });
}

async function query_audit_events(
  context: Firm_Context,
  options: { limit?: number; entity?: { type: string; id: string }; user_id?: string },
): Promise<Audit_Event_Row[]> {
  const events = await tenant_db.audit_log.findMany({
    where: {
      law_firm_id: context.law_firm_id,
      ...(options.entity ? { entity_type: options.entity.type, entity_id: options.entity.id } : {}),
      ...(options.user_id ? { user_id: options.user_id } : {}),
    },
    orderBy: { created_at: "desc" },
    take: Math.min(options.limit ?? 50, 200),
    select: { id: true, action: true, entity_type: true, entity_id: true, user_id: true, created_at: true },
  });
  const user_ids = [...new Set(events.map((event) => event.user_id).filter((id): id is string => Boolean(id)))];
  const users = user_ids.length
    ? await tenant_db.user.findMany({ where: { id: { in: user_ids } }, select: { id: true, name: true } })
    : [];
  const names = new Map(users.map((user) => [user.id, user.name]));
  return events.map((event) => ({
    id: event.id,
    action: event.action,
    entity_type: event.entity_type,
    entity_id: event.entity_id,
    user_name: event.user_id ? (names.get(event.user_id) ?? null) : null,
    created_at: event.created_at,
  }));
}
