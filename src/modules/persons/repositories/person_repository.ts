import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { tenant_db } from "@/lib/db/prisma";

/**
 * Only place where person rows are queried. Every function receives the
 * law_firm_id explicitly; list/search selections NEVER include ciphertexts.
 */

export const person_list_select = {
  id: true,
  first_name: true,
  last_name: true,
  second_last_name: true,
  document_type: true,
  document_number_suffix: true,
  archived_at: true,
  updated_at: true,
  _count: { select: { participations: true } },
} satisfies Prisma.personSelect;

export type Person_List_Row = Prisma.personGetPayload<{ select: typeof person_list_select }>;

export async function find_person_page(input: {
  law_firm_id: string;
  where: Prisma.personWhereInput;
  page: number;
  page_size: number;
}): Promise<{ rows: Person_List_Row[]; total: number }> {
  const where: Prisma.personWhereInput = { AND: [{ law_firm_id: input.law_firm_id }, input.where] };
  const [rows, total] = await Promise.all([
    tenant_db.person.findMany({
      where,
      select: person_list_select,
      orderBy: [{ last_name: "asc" }, { first_name: "asc" }, { id: "asc" }],
      skip: (input.page - 1) * input.page_size,
      take: input.page_size,
    }),
    tenant_db.person.count({ where }),
  ]);
  return { rows, total };
}

export async function find_person_by_lookup_hashes(law_firm_id: string, hashes: string[]) {
  return tenant_db.person.findMany({
    where: { law_firm_id, document_number_lookup_hash: { in: hashes } },
    select: person_list_select,
    take: 10,
  });
}

export async function find_persons_by_search_name(law_firm_id: string, search_name: string, exclude_id?: string) {
  return tenant_db.person.findMany({
    where: { law_firm_id, search_name, ...(exclude_id ? { id: { not: exclude_id } } : {}) },
    select: person_list_select,
    take: 10,
  });
}

export async function find_person_detail(law_firm_id: string, person_id: string) {
  return tenant_db.person.findFirst({
    where: { id: person_id, law_firm_id },
    select: {
      ...person_list_select,
      notes: true,
      created_at: true,
      birth_date_ciphertext: true,
      document_issue_date_ciphertext: true,
      address_ciphertext: true,
      phone_ciphertext: true,
      email_ciphertext: true,
      tags: { select: { tag: { select: { id: true, name: true, color: true } } } },
    },
  });
}

/** Ciphertexts of one person, for decryption in `reveal` and updates. */
export async function find_person_secrets(law_firm_id: string, person_id: string) {
  return tenant_db.person.findFirst({
    where: { id: person_id, law_firm_id },
    select: {
      id: true,
      document_type: true,
      document_number_ciphertext: true,
      birth_date_ciphertext: true,
      document_issue_date_ciphertext: true,
      address_ciphertext: true,
      phone_ciphertext: true,
      email_ciphertext: true,
    },
  });
}
