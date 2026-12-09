import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Firm_Context } from "@/lib/auth/firm_context";
import { require_permission } from "@/lib/auth/permissions";
import { tenant_db } from "@/lib/db/prisma";
import { compute_document_lookup_hash, field_cipher } from "@/lib/encryption";
import { normalize_document_number } from "@/lib/encryption/lookup_hash";
import { Domain_Error, Not_Found_Error } from "@/lib/errors";
import { mask_document_number } from "@/lib/security/masking";
import { consume_rate_limit } from "@/lib/security/rate_limit";
import { generate_uuid_v7 } from "@/lib/utils/uuid_v7";
import { build_person_search_name, normalize_search_text } from "@/lib/utils/text_normalization";
import { record_audit_event } from "@/modules/audit/services/audit_service";
import type { Participant_Role } from "@/modules/participants/schemas/participant_schemas";
import * as person_repository from "@/modules/persons/repositories/person_repository";
import {
  type Create_Person_Input,
  type Document_Type,
  type Person_List_Input,
  type Revealable_Field,
  type Update_Person_Input,
  document_types,
  duplicate_check_schema,
  person_list_schema,
  protected_field_names,
} from "@/modules/persons/schemas/person_schemas";
import { build_protected_person_columns, decrypt_person_field } from "@/modules/persons/services/person_protected_fields";

export const persons_page_size = 20;

/** Safe projection for lists, search results and widgets. */
export type Person_Summary = {
  id: string;
  full_name: string;
  document_type: Document_Type;
  masked_document: string;
  case_count: number;
  archived: boolean;
  updated_at: Date;
};

export function to_person_summary(row: person_repository.Person_List_Row): Person_Summary {
  return {
    id: row.id,
    full_name: [row.first_name, row.last_name, row.second_last_name].filter(Boolean).join(" "),
    document_type: row.document_type,
    masked_document: mask_document_number(row.document_number_suffix),
    case_count: row._count.participations,
    archived: row.archived_at !== null,
    updated_at: row.updated_at,
  };
}

const crypto_dependencies = { cipher: field_cipher, hash_document: compute_document_lookup_hash };

/** True when the query looks like a document number rather than a name. */
export function looks_like_document_number(query: string): boolean {
  return /^[A-Za-z]{0,3}[\d.\-\s]{6,}[A-Za-z0-9]*$/.test(query.trim()) && /\d{6,}/.test(query.replace(/[\s.-]/g, ""));
}

/** Lookup hashes of `query` for every document type (exact match, no decryption). */
export function lookup_hashes_for_any_type(law_firm_id: string, query: string): string[] {
  return document_types.map((document_type) =>
    compute_document_lookup_hash({ law_firm_id, document_type, document_number: query }),
  );
}

/** Name filter: every word must appear in the normalized full name. */
export function build_name_filter(query: string): Prisma.personWhereInput {
  const words = normalize_search_text(query).split(" ").filter(Boolean).slice(0, 6);
  return { AND: words.map((word) => ({ search_name: { contains: word } })) };
}

export async function list_persons(context: Firm_Context, raw: Person_List_Input) {
  require_permission(context, "person.read");
  const input = person_list_schema.parse(raw);
  if (input.query) consume_rate_limit(`search:${context.user_id}`, { max: 60, window_ms: 60_000 });

  const filters: Prisma.personWhereInput[] = [];
  if (input.status === "active") filters.push({ archived_at: null });
  if (input.status === "archived") filters.push({ archived_at: { not: null } });
  if (input.tag_id) filters.push({ tags: { some: { tag_id: input.tag_id, law_firm_id: context.law_firm_id } } });
  if (input.query) {
    filters.push(
      looks_like_document_number(input.query)
        ? { document_number_lookup_hash: { in: lookup_hashes_for_any_type(context.law_firm_id, input.query) } }
        : build_name_filter(input.query),
    );
  }

  const { rows, total } = await person_repository.find_person_page({
    law_firm_id: context.law_firm_id,
    where: { AND: filters },
    page: input.page,
    page_size: persons_page_size,
  });
  return {
    persons: rows.map(to_person_summary),
    total,
    page: input.page,
    page_count: Math.max(1, Math.ceil(total / persons_page_size)),
  };
}

export type Duplicate_Candidate = Person_Summary & { reason: "same_document" | "same_name" };

/** Possible duplicates: same document (certain) or same full name (to review). Never merges automatically. */
export async function find_duplicate_candidates(context: Firm_Context, raw: unknown): Promise<Duplicate_Candidate[]> {
  require_permission(context, "person.read");
  const input = duplicate_check_schema.parse(raw);
  consume_rate_limit(`duplicates:${context.user_id}`, { max: 60, window_ms: 60_000 });
  const candidates = new Map<string, Duplicate_Candidate>();

  if (normalize_document_number(input.document_number).length >= 4) {
    const hash = compute_document_lookup_hash({
      law_firm_id: context.law_firm_id,
      document_type: input.document_type,
      document_number: input.document_number,
    });
    for (const row of await person_repository.find_person_by_lookup_hashes(context.law_firm_id, [hash])) {
      if (row.id !== input.exclude_person_id) candidates.set(row.id, { ...to_person_summary(row), reason: "same_document" });
    }
  }
  if (input.first_name && input.last_name) {
    const search_name = build_person_search_name(input);
    for (const row of await person_repository.find_persons_by_search_name(context.law_firm_id, search_name, input.exclude_person_id)) {
      if (!candidates.has(row.id)) candidates.set(row.id, { ...to_person_summary(row), reason: "same_name" });
    }
  }
  return [...candidates.values()];
}

function is_unique_violation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "P2002";
}

const duplicate_document_error = () =>
  new Domain_Error("Ya existe una persona con ese documento en el estudio. Revisa la ficha existente.", {
    document_number: ["Documento ya registrado."],
  });

export type Person_Case_Link = { case_id: string; role: Participant_Role };

/**
 * Creates a person and, optionally (quick register), links it to a case in the
 * same transaction so a failure never leaves half-registered data.
 */
export async function create_person(context: Firm_Context, input: Create_Person_Input, link?: Person_Case_Link) {
  require_permission(context, "person.create");
  if (link) {
    require_permission(context, "participant.manage");
    const legal_case = await tenant_db.legal_case.findFirst({
      where: { id: link.case_id, law_firm_id: context.law_firm_id },
      select: { id: true },
    });
    if (!legal_case) throw new Not_Found_Error();
  }
  const person_id = generate_uuid_v7();
  const protected_columns = build_protected_person_columns(crypto_dependencies, { law_firm_id: context.law_firm_id, person_id }, input);
  try {
    return await tenant_db.$transaction(async (tx) => {
      const person = await tx.person.create({
        data: {
          id: person_id,
          law_firm_id: context.law_firm_id,
          first_name: input.first_name,
          last_name: input.last_name,
          second_last_name: input.second_last_name,
          search_name: build_person_search_name(input),
          document_type: input.document_type,
          notes: input.notes,
          created_by_user_id: context.user_id,
          ...protected_columns,
        },
        select: { id: true },
      });
      await record_audit_event(tx, context, { action: "person.created", entity_type: "person", entity_id: person.id });
      if (link) {
        const participant = await tx.case_participant.create({
          data: { law_firm_id: context.law_firm_id, case_id: link.case_id, person_id: person.id, role: link.role },
          select: { id: true },
        });
        await record_audit_event(tx, context, {
          action: "participant.added",
          entity_type: "legal_case",
          entity_id: link.case_id,
          metadata: { participant_id: participant.id, role: link.role },
        });
      }
      return person;
    });
  } catch (error) {
    if (is_unique_violation(error)) throw duplicate_document_error();
    throw error;
  }
}

export async function get_person_detail(context: Firm_Context, person_id: string) {
  require_permission(context, "person.read");
  const row = await person_repository.find_person_detail(context.law_firm_id, person_id);
  if (!row) throw new Not_Found_Error();
  return {
    ...to_person_summary(row),
    first_name: row.first_name,
    last_name: row.last_name,
    second_last_name: row.second_last_name,
    notes: row.notes,
    created_at: row.created_at,
    tags: row.tags.map((item) => item.tag),
    /** Which protected optional fields hold a value (without revealing it). */
    stored_fields: {
      birth_date: row.birth_date_ciphertext !== null,
      document_issue_date: row.document_issue_date_ciphertext !== null,
      address: row.address_ciphertext !== null,
      phone: row.phone_ciphertext !== null,
      email: row.email_ciphertext !== null,
    },
  };
}

/** Decrypts ONE protected field after an explicit, permitted and audited request. */
export async function reveal_person_field(context: Firm_Context, input: { person_id: string; field: Revealable_Field }): Promise<string | null> {
  require_permission(context, "person.reveal_protected");
  consume_rate_limit(`reveal:${context.user_id}`, { max: 30, window_ms: 60_000 });
  const secrets = await person_repository.find_person_secrets(context.law_firm_id, input.person_id);
  if (!secrets) throw new Not_Found_Error();
  const ciphertext = secrets[`${input.field}_ciphertext`];
  const ids = { law_firm_id: context.law_firm_id, person_id: secrets.id };
  const value = ciphertext ? decrypt_person_field(field_cipher, ids, input.field, ciphertext) : null;
  await record_audit_event(tenant_db, context, {
    action: "person.field_revealed",
    entity_type: "person",
    entity_id: secrets.id,
    metadata: { field_name: input.field },
  });
  return value;
}

export async function update_person(context: Firm_Context, input: Update_Person_Input) {
  require_permission(context, "person.update");
  const secrets = await person_repository.find_person_secrets(context.law_firm_id, input.person_id);
  if (!secrets) throw new Not_Found_Error();
  const ids = { law_firm_id: context.law_firm_id, person_id: secrets.id };

  const data: Prisma.personUpdateManyMutationInput = {
    first_name: input.first_name,
    last_name: input.last_name,
    second_last_name: input.second_last_name,
    search_name: build_person_search_name(input),
    notes: input.notes,
  };

  let identity_changed = false;
  if (input.new_document) {
    if (!input.confirm_identity_change) {
      throw new Domain_Error("Confirma el cambio del documento de identidad antes de guardar.", {
        confirm_identity_change: ["Confirmación requerida."],
      });
    }
    const normalized = normalize_document_number(input.new_document.document_number);
    data.document_type = input.new_document.document_type;
    data.document_number_ciphertext = field_cipher.encrypt(normalized, { ...ids, record_id: ids.person_id, field_name: "document_number" });
    data.document_number_lookup_hash = compute_document_lookup_hash({
      law_firm_id: context.law_firm_id,
      document_type: input.new_document.document_type,
      document_number: normalized,
    });
    data.document_number_suffix = normalized.slice(-2);
    identity_changed = true;
  }

  const changed_protected: string[] = [];
  for (const field of protected_field_names) {
    if (!(field in input.protected_changes)) continue;
    const value = input.protected_changes[field];
    data[`${field}_ciphertext`] = value ? field_cipher.encrypt(value, { ...ids, record_id: ids.person_id, field_name: field }) : null;
    changed_protected.push(field);
  }
  if (changed_protected.includes("birth_date")) identity_changed = true;

  try {
    await tenant_db.$transaction(async (tx) => {
      const result = await tx.person.updateMany({ where: { id: ids.person_id, law_firm_id: context.law_firm_id }, data });
      if (result.count !== 1) throw new Not_Found_Error();
      await record_audit_event(tx, context, {
        action: identity_changed ? "person.identity_changed" : "person.updated",
        entity_type: "person",
        entity_id: ids.person_id,
        metadata: changed_protected.length ? { changed_fields: changed_protected.join(",") } : undefined,
      });
    });
  } catch (error) {
    if (is_unique_violation(error)) throw duplicate_document_error();
    throw error;
  }
}

export async function set_person_archived(context: Firm_Context, input: { person_id: string; archived: boolean }) {
  require_permission(context, "person.archive");
  await tenant_db.$transaction(async (tx) => {
    const result = await tx.person.updateMany({
      where: { id: input.person_id, law_firm_id: context.law_firm_id },
      data: { archived_at: input.archived ? new Date() : null },
    });
    if (result.count !== 1) throw new Not_Found_Error();
    await record_audit_event(tx, context, {
      action: input.archived ? "person.archived" : "person.restored",
      entity_type: "person",
      entity_id: input.person_id,
    });
  });
}
