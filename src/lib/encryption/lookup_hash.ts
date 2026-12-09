import { createHmac } from "node:crypto";

/**
 * Deterministic, keyed lookup hash for identity document numbers.
 *
 * A plain hash would be trivially reversible for low-entropy values such as an
 * 8-digit DNI, so HMAC-SHA256 with a dedicated secret (LOOKUP_HMAC_KEY,
 * different from the encryption keys) is used. The law firm id and document
 * type are part of the message: the same number yields different hashes in
 * different law firms, so hashes cannot be correlated across tenants.
 */

/** Uppercase and remove spaces, dots, hyphens and slashes. */
export function normalize_document_number(value: string): string {
  return value.normalize("NFKC").toUpperCase().replace(/[\s.\-/]/g, "");
}

export function create_lookup_hasher(base64_key: string) {
  const key = Buffer.from(base64_key, "base64");
  if (key.length !== 32) throw new Error("Lookup key must be 32 bytes");

  return function compute_document_lookup_hash(input: {
    law_firm_id: string;
    document_type: string;
    document_number: string;
  }): string {
    const message = `${input.law_firm_id}|${input.document_type}|${normalize_document_number(input.document_number)}`;
    return createHmac("sha256", key).update(message, "utf8").digest("hex");
  };
}

export type Document_Lookup_Hasher = ReturnType<typeof create_lookup_hasher>;
