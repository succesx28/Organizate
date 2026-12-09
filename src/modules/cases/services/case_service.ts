import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Firm_Context } from "@/lib/auth/firm_context";
import { require_permission } from "@/lib/auth/permissions";
import { tenant_db } from "@/lib/db/prisma";
import { Not_Found_Error } from "@/lib/errors";
import { mask_document_number } from "@/lib/security/masking";
import { consume_rate_limit } from "@/lib/security/rate_limit";
import { normalize_case_number } from "@/lib/utils/text_normalization";
import { record_audit_event } from "@/modules/audit/services/audit_service";
import {
  type Case_Fields_Input,
  type Case_List_Input,
  type Case_Status,
  case_list_schema,
  case_number_check_schema,
} from "@/modules/cases/schemas/case_schemas";

export const cases_page_size = 20;

const case_list_select = {
  id: true,
  case_number: true,
  subject: true,
  court: true,
  status: true,
  archived_at: true,
  updated_at: true,
  _count: { select: { participants: true } },
} satisfies Prisma.legal_caseSelect;

export type Case_Summary = {
  id: string;
  case_number: string;
  subject: string | null;
  court: string | null;
  status: Case_Status;
  archived: boolean;
  participant_count: number;
  updated_at: Date;
};

function to_case_summary(row: Prisma.legal_caseGetPayload<{ select: typeof case_list_select }>): Case_Summary {
  return {
    id: row.id,
    case_number: row.case_number,
    subject: row.subject,
    court: row.court,
    status: row.status,
    archived: row.archived_at !== null,
    participant_count: row._count.participants,
    updated_at: row.updated_at,
  };
}

/** Text filter for the cases list: case number, subject, court or description. */
export function build_case_text_filter(query: string): Prisma.legal_caseWhereInput {
  const normalized_number = normalize_case_number(query);
  return {
    OR: [
      { case_number_normalized: { contains: normalized_number } },
      { subject: { contains: query } },
      { court: { contains: query } },
      { description: { contains: query } },
    ],
  };
}

export async function list_cases(context: Firm_Context, raw: Case_List_Input) {
  require_permission(context, "case.read");
  const input = case_list_schema.parse(raw);
  if (input.query) consume_rate_limit(`search:${context.user_id}`, { max: 60, window_ms: 60_000 });

  const filters: Prisma.legal_caseWhereInput[] = [{ law_firm_id: context.law_firm_id }];
  if (input.status === "open") filters.push({ archived_at: null });
  else if (input.status !== "all") filters.push({ status: input.status });
  if (input.tag_id) filters.push({ tags: { some: { tag_id: input.tag_id, law_firm_id: context.law_firm_id } } });
  if (input.query) filters.push(build_case_text_filter(input.query));

  const where: Prisma.legal_caseWhereInput = { AND: filters };
  const [rows, total] = await Promise.all([
    tenant_db.legal_case.findMany({
      where,
      select: case_list_select,
      orderBy: [{ updated_at: "desc" }, { id: "desc" }],
      skip: (input.page - 1) * cases_page_size,
      take: cases_page_size,
    }),
    tenant_db.legal_case.count({ where }),
  ]);
  return {
    cases: rows.map(to_case_summary),
    total,
    page: input.page,
    page_count: Math.max(1, Math.ceil(total / cases_page_size)),
  };
}

/** Cases with the same normalized number (a warning, not a block: numbers can repeat across courts). */
export async function find_cases_with_same_number(context: Firm_Context, raw: unknown) {
  require_permission(context, "case.read");
  const input = case_number_check_schema.parse(raw);
  const normalized = normalize_case_number(input.case_number);
  if (normalized.length < 3) return [];
  const rows = await tenant_db.legal_case.findMany({
    where: {
      law_firm_id: context.law_firm_id,
      case_number_normalized: normalized,
      ...(input.exclude_case_id ? { id: { not: input.exclude_case_id } } : {}),
    },
    select: case_list_select,
    take: 5,
  });
  return rows.map(to_case_summary);
}

function to_case_columns(input: Case_Fields_Input) {
  return {
    case_number: input.case_number,
    case_number_normalized: normalize_case_number(input.case_number),
    judicial_district: input.judicial_district,
    court: input.court,
    specialty: input.specialty,
    subject: input.subject,
    status: input.status,
    description: input.description,
    context: input.context,
    started_on: input.started_on ? new Date(`${input.started_on}T00:00:00Z`) : null,
  };
}

export async function create_case(context: Firm_Context, input: Case_Fields_Input) {
  require_permission(context, "case.create");
  return tenant_db.$transaction(async (tx) => {
    const legal_case = await tx.legal_case.create({
      data: { law_firm_id: context.law_firm_id, created_by_user_id: context.user_id, ...to_case_columns(input) },
      select: { id: true },
    });
    await record_audit_event(tx, context, { action: "case.created", entity_type: "legal_case", entity_id: legal_case.id });
    return legal_case;
  });
}

export async function update_case(context: Firm_Context, input: Case_Fields_Input & { case_id: string }) {
  require_permission(context, "case.update");
  await tenant_db.$transaction(async (tx) => {
    const result = await tx.legal_case.updateMany({
      where: { id: input.case_id, law_firm_id: context.law_firm_id },
      data: to_case_columns(input),
    });
    if (result.count !== 1) throw new Not_Found_Error();
    await record_audit_event(tx, context, { action: "case.updated", entity_type: "legal_case", entity_id: input.case_id });
  });
}

export async function set_case_archived(context: Firm_Context, input: { case_id: string; archived: boolean }) {
  require_permission(context, "case.archive");
  await tenant_db.$transaction(async (tx) => {
    const result = await tx.legal_case.updateMany({
      where: { id: input.case_id, law_firm_id: context.law_firm_id },
      data: { archived_at: input.archived ? new Date() : null },
    });
    if (result.count !== 1) throw new Not_Found_Error();
    await record_audit_event(tx, context, {
      action: input.archived ? "case.archived" : "case.restored",
      entity_type: "legal_case",
      entity_id: input.case_id,
    });
  });
}

export async function get_case_detail(context: Firm_Context, case_id: string) {
  require_permission(context, "case.read");
  const row = await tenant_db.legal_case.findFirst({
    where: { id: case_id, law_firm_id: context.law_firm_id },
    select: {
      ...case_list_select,
      judicial_district: true,
      specialty: true,
      description: true,
      context: true,
      started_on: true,
      created_at: true,
      tags: { select: { tag: { select: { id: true, name: true, color: true } } } },
      participants: {
        orderBy: { created_at: "asc" },
        select: {
          id: true,
          role: true,
          notes: true,
          person: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              second_last_name: true,
              document_type: true,
              document_number_suffix: true,
              archived_at: true,
            },
          },
        },
      },
    },
  });
  if (!row) throw new Not_Found_Error();
  return {
    ...to_case_summary(row),
    judicial_district: row.judicial_district,
    specialty: row.specialty,
    description: row.description,
    context: row.context,
    started_on: row.started_on ? row.started_on.toISOString().slice(0, 10) : null,
    created_at: row.created_at,
    tags: row.tags.map((item) => item.tag),
    participants: row.participants.map((participant) => ({
      id: participant.id,
      role: participant.role,
      notes: participant.notes,
      person: {
        id: participant.person.id,
        full_name: [participant.person.first_name, participant.person.last_name, participant.person.second_last_name].filter(Boolean).join(" "),
        document_type: participant.person.document_type,
        masked_document: mask_document_number(participant.person.document_number_suffix),
        archived: participant.person.archived_at !== null,
      },
    })),
  };
}
export type Case_Detail = Awaited<ReturnType<typeof get_case_detail>>;

/** Cases a person participates in (for the person's profile). */
export async function list_person_cases(context: Firm_Context, person_id: string) {
  require_permission(context, "case.read");
  const rows = await tenant_db.case_participant.findMany({
    where: { law_firm_id: context.law_firm_id, person_id },
    orderBy: { created_at: "desc" },
    select: {
      id: true,
      role: true,
      legal_case: { select: { id: true, case_number: true, subject: true, status: true, archived_at: true } },
    },
  });
  return rows.map((row) => ({
    participant_id: row.id,
    role: row.role,
    case_id: row.legal_case.id,
    case_number: row.legal_case.case_number,
    subject: row.legal_case.subject,
    status: row.legal_case.status,
    archived: row.legal_case.archived_at !== null,
  }));
}

/** Minimal case reference (number + subject) for pickers; null when missing or from another firm. */
export async function find_case_option(context: Firm_Context, case_id: string) {
  require_permission(context, "case.read");
  return tenant_db.legal_case.findFirst({
    where: { id: case_id, law_firm_id: context.law_firm_id },
    select: { id: true, case_number: true, subject: true },
  });
}
