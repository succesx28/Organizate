import { describe, expect, it } from "vitest";
import { create_person_schema, validate_document_number } from "@/modules/persons/schemas/person_schemas";

describe("document number validation", () => {
  it("validates DNI as 8 digits after normalization", () => {
    expect(validate_document_number("dni", "0000 1234")).toBeNull();
    expect(validate_document_number("dni", "0000-123")).not.toBeNull();
    expect(validate_document_number("dni", "0000123A")).not.toBeNull();
  });
  it("validates CE and passport", () => {
    expect(validate_document_number("ce", "000123456")).toBeNull();
    expect(validate_document_number("ce", "1234")).not.toBeNull();
    expect(validate_document_number("passport", "ab1234")).toBeNull();
  });
});

describe("create_person_schema", () => {
  const valid = { first_name: "Ana", last_name: "Ficticia", document_type: "dni", document_number: "00001234" };
  it("turns empty optional fields into null", () => {
    const parsed = create_person_schema.parse({ ...valid, email: "", phone: "", birth_date: "" });
    expect(parsed).toMatchObject({ email: null, phone: null, birth_date: null, second_last_name: null });
  });
  it("rejects future birth dates and bad phones", () => {
    expect(create_person_schema.safeParse({ ...valid, birth_date: "2999-01-01" }).success).toBe(false);
    expect(create_person_schema.safeParse({ ...valid, phone: "abc" }).success).toBe(false);
  });
});
