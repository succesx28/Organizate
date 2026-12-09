import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { Firm_Context } from "@/lib/auth/firm_context";
import { has_permission } from "@/lib/auth/permissions";
import { prisma, tenant_db } from "@/lib/db/prisma";
import { consume_rate_limit } from "@/lib/security/rate_limit";
import { normalize_search_text } from "@/lib/utils/text_normalization";
import { build_case_text_filter } from "@/modules/cases/services/case_service";
import type { Case_Status } from "@/modules/cases/schemas/case_schemas";
import * as person_repository from "@/modules/persons/repositories/person_repository";
import {
  type Person_Summary,
  build_name_filter,
  looks_like_document_number,
  lookup_hashes_for_any_type,
  to_person_summary,
} from "@/modules/persons/services/person_service";
import { type Global_Search_Input, global_search_schema } from "@/modules/search/schemas/search_schemas";
import { build_snippet, to_boolean_query, to_fulltext_words } from "@/modules/search/services/search_text";

export const search_page_size = 10;

export type Person_Hit = Person_Summary & { matched_by: "document" | "name" | "tag" };
export type Case_Hit = {
  id: string;
  case_number: string;
  subject: string | null;
  court: string | null;
  status: Case_Status;
  archived: boolean;
  snippet: string | null;
};
type Group<T> = { items: T[]; total: number; page: number; has_more: boolean } | null;

/**
 * Case ids whose number/subject/description/context match every word
 * (FULLTEXT boolean mode). Raw SQL: the law_firm_id filter is written explicitly.
 */
async function find_fulltext_case_ids(law_firm_id: string, words: string[]): Promise<string[]> {
  if (words.length === 0) return [];
  const rows = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT id FROM legal_case
    WHERE law_firm_id = ${law_firm_id}
      AND MATCH(case_number, subject, description, context) AGAINST (${to_boolean_query(words)} IN BOOLEAN MODE)
    LIMIT 500`);
  return rows.map((row) => row.id);
}

async function search_persons_group(context: Firm_Context, query: string, page: number): Promise<Group<Person_Hit>> {
  if (!has_permission(context, "person.read")) return null;
  const by_document = looks_like_document_number(query);
  const where: Prisma.personWhereInput = by_document
    ? { document_number_lookup_hash: { in: lookup_hashes_for_any_type(context.law_firm_id, query) } }
    : {
        OR: [
          build_name_filter(query),
          { tags: { some: { law_firm_id: context.law_firm_id, tag: { name: { contains: query } } } } },
        ],
      };
  const { rows, total } = await person_repository.find_person_page({
    law_firm_id: context.law_firm_id,
    where,
    page,
    page_size: search_page_size,
  });
  const name_words = normalize_search_text(query).split(" ").filter(Boolean);
  return {
    items: rows.map((row) => {
      const summary = to_person_summary(row);
      const normalized_name = normalize_search_text(summary.full_name);
      const matched_by = by_document ? "document" : name_words.every((word) => normalized_name.includes(word)) ? "name" : "tag";
      return { ...summary, matched_by };
    }),
    total,
    page,
    has_more: page * search_page_size < total,
  };
}

async function search_cases_group(context: Firm_Context, query: string, page: number): Promise<Group<Case_Hit>> {
  if (!has_permission(context, "case.read")) return null;
  const fulltext_ids = await find_fulltext_case_ids(context.law_firm_id, to_fulltext_words(query));
  const where: Prisma.legal_caseWhereInput = {
    AND: [
      { law_firm_id: context.law_firm_id },
      {
        OR: [
          build_case_text_filter(query),
          ...(fulltext_ids.length ? [{ id: { in: fulltext_ids } }] : []),
          { tags: { some: { law_firm_id: context.law_firm_id, tag: { name: { contains: query } } } } },
        ],
      },
    ],
  };
  const [rows, total] = await Promise.all([
    tenant_db.legal_case.findMany({
      where,
      select: { id: true, case_number: true, subject: true, court: true, status: true, archived_at: true, description: true, context: true },
      orderBy: [{ archived_at: "asc" }, { updated_at: "desc" }],
      skip: (page - 1) * search_page_size,
      take: search_page_size,
    }),
    tenant_db.legal_case.count({ where }),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id,
      case_number: row.case_number,
      subject: row.subject,
      court: row.court,
      status: row.status,
      archived: row.archived_at !== null,
      snippet: build_snippet(row.context, query) ?? build_snippet(row.description, query),
    })),
    total,
    page,
    has_more: page * search_page_size < total,
  };
}

/** Grouped global search. Results never include full document numbers or protected fields. */
export async function global_search(context: Firm_Context, raw: Global_Search_Input) {
  const input = global_search_schema.parse(raw);
  consume_rate_limit(`search:${context.user_id}`, { max: 60, window_ms: 60_000 });
  const want = (group: "persons" | "cases") => !input.group || input.group === group;
  const [persons, cases] = await Promise.all([
    want("persons") ? search_persons_group(context, input.query, input.page) : Promise.resolve(null),
    want("cases") ? search_cases_group(context, input.query, input.page) : Promise.resolve(null),
  ]);
  return { persons, cases };
}
export type Global_Search_Result = Awaited<ReturnType<typeof global_search>>;
