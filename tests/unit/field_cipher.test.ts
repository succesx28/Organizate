import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { create_field_cipher, Field_Decryption_Error } from "@/lib/encryption/field_cipher";

const key = () => randomBytes(32).toString("base64");
const aad = { law_firm_id: "firm-a", record_id: "person-1", field_name: "document_number" };

describe("field_cipher", () => {
  const cipher = create_field_cipher({ key_ring: { k1: key() }, active_key_id: "k1" });

  it("round-trips a value", () => {
    const envelope = cipher.encrypt("12345678", aad);
    expect(cipher.decrypt(envelope, aad)).toBe("12345678");
  });

  it("does not contain the plaintext and uses a random IV", () => {
    const first = cipher.encrypt("12345678", aad);
    const second = cipher.encrypt("12345678", aad);
    expect(first).not.toContain("12345678");
    expect(first).not.toBe(second);
    expect(first.startsWith("v1:k1:")).toBe(true);
  });

  it("fails when the ciphertext is moved to another law firm, record or field", () => {
    const envelope = cipher.encrypt("12345678", aad);
    expect(() => cipher.decrypt(envelope, { ...aad, law_firm_id: "firm-b" })).toThrow(Field_Decryption_Error);
    expect(() => cipher.decrypt(envelope, { ...aad, record_id: "person-2" })).toThrow(Field_Decryption_Error);
    expect(() => cipher.decrypt(envelope, { ...aad, field_name: "phone" })).toThrow(Field_Decryption_Error);
  });

  it("fails on tampered or malformed envelopes without leaking details", () => {
    const envelope = cipher.encrypt("12345678", aad);
    const parts = envelope.split(":");
    parts[4] = Buffer.from("tampered").toString("base64url");
    expect(() => cipher.decrypt(parts.join(":"), aad)).toThrow("Unable to decrypt protected field");
    expect(() => cipher.decrypt("garbage", aad)).toThrow(Field_Decryption_Error);
  });

  it("supports key rotation: old keys decrypt, new data uses the active key", () => {
    const k1 = key();
    const old_cipher = create_field_cipher({ key_ring: { k1 }, active_key_id: "k1" });
    const old_envelope = old_cipher.encrypt("CE-998877", aad);

    const rotated = create_field_cipher({ key_ring: { k1, k2: key() }, active_key_id: "k2" });
    expect(rotated.decrypt(old_envelope, aad)).toBe("CE-998877");
    expect(rotated.get_key_id(rotated.encrypt("x", aad))).toBe("k2");
  });

  it("rejects an unknown key id and invalid configuration", () => {
    const other = create_field_cipher({ key_ring: { k9: key() }, active_key_id: "k9" });
    expect(() => cipher.decrypt(other.encrypt("x", aad), aad)).toThrow(Field_Decryption_Error);
    expect(() => create_field_cipher({ key_ring: { k1: key() }, active_key_id: "k2" })).toThrow();
    expect(() => create_field_cipher({ key_ring: { k1: "c2hvcnQ=" }, active_key_id: "k1" })).toThrow();
  });
});
