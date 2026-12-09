/**
 * Factories for integration tests. All data is fictitious and clearly marked
 * ("Ficticio"); document numbers use the 0000xxxx range.
 */
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { compute_document_lookup_hash, field_cipher } from "@/lib/encryption";
import { generate_uuid_v7 } from "@/lib/utils/uuid_v7";
import { build_person_search_name, normalize_case_number } from "@/lib/utils/text_normalization";
import { build_protected_person_columns } from "@/modules/persons/services/person_protected_fields";
import type { Member_Role } from "@/lib/auth/permissions";

export async function reset_database(): Promise<void> {
  // Children first (composite FKs use RESTRICT).
  await prisma.audit_log.deleteMany();
  await prisma.person_tag.deleteMany();
  await prisma.case_tag.deleteMany();
  await prisma.document.deleteMany();
  await prisma.case_participant.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.person.deleteMany();
  await prisma.legal_case.deleteMany();
  await prisma.member_permission_override.deleteMany();
  await prisma.law_firm_member.deleteMany();
  await prisma.law_firm.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
}

export async function create_test_firm(name: string) {
  return prisma.law_firm.create({ data: { name } });
}

export async function create_test_user(label: string) {
  return prisma.user.create({
    data: { id: randomUUID(), name: `Usuario Ficticio ${label}`, email: `${label}.${randomUUID()}@example.test` },
  });
}

export async function create_test_member(
  law_firm_id: string,
  user_id: string,
  role: Member_Role,
  status: "active" | "disabled" | "invited" = "active",
) {
  return prisma.law_firm_member.create({ data: { law_firm_id, user_id, role, status } });
}

export async function create_test_person(law_firm_id: string, created_by_user_id: string, document_number: string) {
  const person_id = generate_uuid_v7();
  const protected_columns = build_protected_person_columns(
    { cipher: field_cipher, hash_document: compute_document_lookup_hash },
    { law_firm_id, person_id },
    { document_type: "dni", document_number, phone: "900000000" },
  );
  const names = { first_name: "Persona", last_name: "Ficticia", second_last_name: document_number.slice(-2) };
  return prisma.person.create({
    data: {
      id: person_id,
      law_firm_id,
      ...names,
      search_name: build_person_search_name(names),
      document_type: "dni",
      ...protected_columns,
      created_by_user_id,
    },
  });
}

export async function create_test_case(law_firm_id: string, created_by_user_id: string, case_number: string) {
  return prisma.legal_case.create({
    data: {
      law_firm_id,
      case_number,
      case_number_normalized: normalize_case_number(case_number),
      subject: "Materia ficticia",
      context: "Contexto ficticio de prueba",
      created_by_user_id,
    },
  });
}
