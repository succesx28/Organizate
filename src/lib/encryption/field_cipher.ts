import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Field level encryption (AES-256-GCM).
 *
 * Envelope format: `v1:<key_id>:<iv>:<auth_tag>:<ciphertext>` (base64url parts).
 * The additional authenticated data (AAD) binds a ciphertext to the record and
 * field it belongs to (`law_firm_id|record_id|field_name`), so a value copied
 * to another row, field or law firm fails to decrypt.
 *
 * Old keys stay in the key ring for decryption only; new data always uses the
 * active key. See docs/SECURITY.md for the rotation procedure.
 */

const envelope_version = "v1";
const iv_length_bytes = 12;
const key_length_bytes = 32;

export type Field_Key_Ring = Readonly<Record<string, string>>;

export type Field_Aad = {
  law_firm_id: string;
  record_id: string;
  field_name: string;
};

export class Field_Decryption_Error extends Error {
  constructor() {
    // Deliberately generic: never include ciphertext, key ids or plaintext.
    super("Unable to decrypt protected field");
    this.name = "Field_Decryption_Error";
  }
}

export type Field_Cipher = {
  encrypt: (plaintext: string, aad: Field_Aad) => string;
  decrypt: (envelope: string, aad: Field_Aad) => string;
  /** Key id used to encrypt an envelope (for rotation scripts). */
  get_key_id: (envelope: string) => string;
  active_key_id: string;
};

function serialize_aad(aad: Field_Aad): Buffer {
  return Buffer.from(`${aad.law_firm_id}|${aad.record_id}|${aad.field_name}`, "utf8");
}

function decode_key(key_id: string, base64_key: string): Buffer {
  const key = Buffer.from(base64_key, "base64");
  if (key.length !== key_length_bytes) {
    throw new Error(`Encryption key "${key_id}" must be ${key_length_bytes} bytes`);
  }
  return key;
}

export function create_field_cipher(options: { key_ring: Field_Key_Ring; active_key_id: string }): Field_Cipher {
  const keys = new Map<string, Buffer>();
  for (const [key_id, base64_key] of Object.entries(options.key_ring)) {
    if (key_id.includes(":")) throw new Error("Key ids cannot contain ':'");
    keys.set(key_id, decode_key(key_id, base64_key));
  }
  const active_key = keys.get(options.active_key_id);
  if (!active_key) throw new Error("Active encryption key is not present in the key ring");

  function parse_envelope(envelope: string) {
    const parts = envelope.split(":");
    if (parts.length !== 5 || parts[0] !== envelope_version) throw new Field_Decryption_Error();
    const [, key_id, iv, auth_tag, ciphertext] = parts as [string, string, string, string, string];
    return { key_id, iv, auth_tag, ciphertext };
  }

  return {
    active_key_id: options.active_key_id,

    encrypt(plaintext, aad) {
      const iv = randomBytes(iv_length_bytes);
      const cipher = createCipheriv("aes-256-gcm", active_key, iv);
      cipher.setAAD(serialize_aad(aad));
      const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
      const auth_tag = cipher.getAuthTag();
      return [
        envelope_version,
        options.active_key_id,
        iv.toString("base64url"),
        auth_tag.toString("base64url"),
        ciphertext.toString("base64url"),
      ].join(":");
    },

    decrypt(envelope, aad) {
      const parsed = parse_envelope(envelope);
      const key = keys.get(parsed.key_id);
      if (!key) throw new Field_Decryption_Error();
      try {
        const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(parsed.iv, "base64url"));
        decipher.setAAD(serialize_aad(aad));
        decipher.setAuthTag(Buffer.from(parsed.auth_tag, "base64url"));
        return Buffer.concat([
          decipher.update(Buffer.from(parsed.ciphertext, "base64url")),
          decipher.final(),
        ]).toString("utf8");
      } catch {
        throw new Field_Decryption_Error();
      }
    },

    get_key_id(envelope) {
      return parse_envelope(envelope).key_id;
    },
  };
}
