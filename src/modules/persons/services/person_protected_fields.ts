import type { Field_Cipher } from "@/lib/encryption/field_cipher";
import { type Document_Lookup_Hasher, normalize_document_number } from "@/lib/encryption/lookup_hash";
import { get_document_number_suffix } from "@/lib/security/masking";

/**
 * Builds the stored representation of a person's protected fields.
 * Plaintext values exist only in memory during the request.
 */

export const protected_person_fields = [
  "document_number",
  "birth_date",
  "document_issue_date",
  "address",
  "phone",
  "email",
] as const;

export type Protected_Person_Field = (typeof protected_person_fields)[number];

export type Protected_Person_Input = {
  document_type: "dni" | "ce" | "passport" | "other";
  document_number: string;
  birth_date?: string | null;
  document_issue_date?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
};

export type Protected_Person_Columns = {
  document_number_ciphertext: string;
  document_number_lookup_hash: string;
  document_number_suffix: string;
  birth_date_ciphertext: string | null;
  document_issue_date_ciphertext: string | null;
  address_ciphertext: string | null;
  phone_ciphertext: string | null;
  email_ciphertext: string | null;
};

export function build_protected_person_columns(
  dependencies: { cipher: Field_Cipher; hash_document: Document_Lookup_Hasher },
  ids: { law_firm_id: string; person_id: string },
  input: Protected_Person_Input,
): Protected_Person_Columns {
  const normalized_number = normalize_document_number(input.document_number);
  const encrypt_optional = (field_name: Protected_Person_Field, value: string | null | undefined) =>
    value ? dependencies.cipher.encrypt(value, { ...ids, record_id: ids.person_id, field_name }) : null;

  return {
    document_number_ciphertext: dependencies.cipher.encrypt(normalized_number, {
      law_firm_id: ids.law_firm_id,
      record_id: ids.person_id,
      field_name: "document_number",
    }),
    document_number_lookup_hash: dependencies.hash_document({
      law_firm_id: ids.law_firm_id,
      document_type: input.document_type,
      document_number: normalized_number,
    }),
    document_number_suffix: get_document_number_suffix(normalized_number),
    birth_date_ciphertext: encrypt_optional("birth_date", input.birth_date),
    document_issue_date_ciphertext: encrypt_optional("document_issue_date", input.document_issue_date),
    address_ciphertext: encrypt_optional("address", input.address),
    phone_ciphertext: encrypt_optional("phone", input.phone),
    email_ciphertext: encrypt_optional("email", input.email),
  };
}

export function decrypt_person_field(
  cipher: Field_Cipher,
  ids: { law_firm_id: string; person_id: string },
  field_name: Protected_Person_Field,
  ciphertext: string,
): string {
  return cipher.decrypt(ciphertext, { law_firm_id: ids.law_firm_id, record_id: ids.person_id, field_name });
}
