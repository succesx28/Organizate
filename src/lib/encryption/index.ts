import "server-only";
import { server_env } from "@/lib/env";
import { create_field_cipher } from "@/lib/encryption/field_cipher";
import { create_lookup_hasher } from "@/lib/encryption/lookup_hash";

/** Application-wide cipher and lookup hasher built from validated env keys. */
export const field_cipher = create_field_cipher({
  key_ring: server_env.FIELD_ENCRYPTION_KEYS,
  active_key_id: server_env.FIELD_ENCRYPTION_ACTIVE_KEY_ID,
});

export const compute_document_lookup_hash = create_lookup_hasher(server_env.LOOKUP_HMAC_KEY);
