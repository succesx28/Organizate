import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { create_lookup_hasher, normalize_document_number } from "@/lib/encryption/lookup_hash";
import { get_document_number_suffix, mask_document_number } from "@/lib/security/masking";
import {
  build_person_search_name,
  normalize_case_number,
  normalize_search_text,
} from "@/lib/utils/text_normalization";

describe("normalize_document_number", () => {
  it("removes separators and uppercases", () => {
    expect(normalize_document_number(" 12.345-678 ")).toBe("12345678");
    expect(normalize_document_number("ab 12/34")).toBe("AB1234");
  });
});

describe("compute_document_lookup_hash", () => {
  const hash = create_lookup_hasher(randomBytes(32).toString("base64"));
  const base = { law_firm_id: "firm-a", document_type: "dni", document_number: "12345678" };

  it("is deterministic and insensitive to formatting", () => {
    expect(hash(base)).toBe(hash({ ...base, document_number: "12 345 678" }));
    expect(hash(base)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("differs by law firm, document type and key", () => {
    expect(hash(base)).not.toBe(hash({ ...base, law_firm_id: "firm-b" }));
    expect(hash(base)).not.toBe(hash({ ...base, document_type: "ce" }));
    const other_key = create_lookup_hasher(randomBytes(32).toString("base64"));
    expect(hash(base)).not.toBe(other_key(base));
  });

  it("rejects short keys", () => {
    expect(() => create_lookup_hasher(Buffer.from("short").toString("base64"))).toThrow();
  });
});

describe("masking", () => {
  it("masks with a fixed width", () => {
    expect(mask_document_number("34")).toBe("******34");
    expect(get_document_number_suffix("12345678")).toBe("78");
  });
});

describe("text normalization", () => {
  it("normalizes accents, case and spaces", () => {
    expect(normalize_search_text("  José   PÉREZ  ")).toBe("jose perez");
    expect(build_person_search_name({ first_name: "María", last_name: "Núñez", second_last_name: null })).toBe(
      "maria nunez",
    );
    expect(normalize_case_number("00123-2026-0-1801-jr-fc-01 ")).toBe("00123-2026-0-1801-JR-FC-01");
  });
});
