import type { Prisma } from "@/generated/prisma/client";
import type { Firm_Context } from "@/lib/auth/firm_context";
import type { Tenant_Db } from "@/lib/db/prisma";

/**
 * Audit trail for sensitive operations. Metadata is restricted to flat
 * primitive values and keys that cannot carry personal data: document numbers,
 * birth dates, contact data, document contents and search queries are never
 * stored here (spec §6.1 AuditLog).
 */

export const audit_actions = [
  "person.created",
  "person.updated",
  "person.identity_changed",
  "person.archived",
  "person.restored",
  "person.field_revealed",
  "case.created",
  "case.updated",
  "case.archived",
  "case.restored",
  "participant.added",
  "participant.role_changed",
  "participant.removed",
  "document.uploaded",
  "document.downloaded",
  "document.deleted",
  "member.invited",
  "member.role_changed",
  "member.disabled",
  "member.permission_changed",
  "firm.settings_changed",
  "firm.switched",
  "tag.created",
  "tag.deleted",
  "tags.changed",
] as const;

export type Audit_Action = (typeof audit_actions)[number];

export type Audit_Entity_Type = "person" | "legal_case" | "case_participant" | "document" | "member" | "law_firm" | "tag";

export type Audit_Metadata = Record<string, string | number | boolean | null>;

const forbidden_metadata_key =
  /document_number|dni|passport|birth|issue_date|address|phone|email|query|search|text|content|value|password|token|secret|code/i;

const max_metadata_string_length = 200;

export class Audit_Metadata_Error extends Error {
  constructor(key: string) {
    super(`Audit metadata key "${key}" is not allowed`);
    this.name = "Audit_Metadata_Error";
  }
}

export function sanitize_audit_metadata(metadata: Audit_Metadata | undefined): Audit_Metadata | undefined {
  if (!metadata) return undefined;
  const sanitized: Audit_Metadata = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (forbidden_metadata_key.test(key)) throw new Audit_Metadata_Error(key);
    sanitized[key] = typeof value === "string" ? value.slice(0, max_metadata_string_length) : value;
  }
  return sanitized;
}

export async function record_audit_event(
  db: Pick<Tenant_Db, "audit_log">,
  context: Pick<Firm_Context, "law_firm_id" | "user_id">,
  event: { action: Audit_Action; entity_type: Audit_Entity_Type; entity_id?: string | null; metadata?: Audit_Metadata },
): Promise<void> {
  const metadata = sanitize_audit_metadata(event.metadata);
  await db.audit_log.create({
    data: {
      law_firm_id: context.law_firm_id,
      user_id: context.user_id,
      action: event.action,
      entity_type: event.entity_type,
      entity_id: event.entity_id ?? null,
      ...(metadata ? { metadata: metadata as Prisma.InputJsonObject } : {}),
    },
  });
}
