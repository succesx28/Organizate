import { z } from "zod";

const base64_key_32_bytes = z
  .string()
  .refine((value) => Buffer.from(value, "base64").length === 32, {
    message: "must be a base64 encoded 32-byte key",
  });

/** JSON object `{ "<key_id>": "<base64 32-byte key>" }`. */
const encryption_key_ring = z
  .string()
  .transform((value, context) => {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      context.addIssue({ code: "custom", message: "must be valid JSON" });
      return z.NEVER;
    }
  })
  .pipe(z.record(z.string().regex(/^[a-z0-9_]+$/), base64_key_32_bytes))
  .refine((ring) => Object.keys(ring).length > 0, { message: "must contain at least one key" });

export const server_env_schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    /** Deployment environment. NODE_ENV is "production" for every `next build`, so it cannot tell them apart. */
    APP_ENV: z.enum(["development", "staging", "production"]).default("development"),
    DATABASE_URL: z.string().startsWith("mysql://"),
    APP_URL: z.url(),
    BETTER_AUTH_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    FIELD_ENCRYPTION_KEYS: encryption_key_ring,
    FIELD_ENCRYPTION_ACTIVE_KEY_ID: z.string().min(1),
    LOOKUP_HMAC_KEY: base64_key_32_bytes,
    /** Brevo transactional email API key. Required in production. */
    BREVO_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM_ADDRESS: z.email().optional(),
    EMAIL_FROM_NAME: z.string().default("Organízate"),
    /** "false" disables public self sign-up (members are then added by admins). */
    ALLOW_SIGN_UP: z.enum(["true", "false"]).default("true"),
    /** Sign-in attempts allowed per IP per minute (keep the default of 5 outside local development). */
    AUTH_SIGN_IN_MAX_PER_MINUTE: z.coerce.number().int().min(1).max(100).default(5),
    STORAGE_DRIVER: z.enum(["local_disk", "s3"]).default("local_disk"),
    STORAGE_LOCAL_PATH: z.string().default(".storage"),
    STORAGE_ENDPOINT: z.string().optional(),
    STORAGE_REGION: z.string().optional(),
    STORAGE_BUCKET: z.string().optional(),
    STORAGE_ACCESS_KEY_ID: z.string().optional(),
    STORAGE_SECRET_ACCESS_KEY: z.string().optional(),
  })
  .superRefine((env, context) => {
    if (!(env.FIELD_ENCRYPTION_ACTIVE_KEY_ID in env.FIELD_ENCRYPTION_KEYS)) {
      context.addIssue({
        code: "custom",
        path: ["FIELD_ENCRYPTION_ACTIVE_KEY_ID"],
        message: "must reference a key present in FIELD_ENCRYPTION_KEYS",
      });
    }
    const encryption_keys = Object.values(env.FIELD_ENCRYPTION_KEYS);
    if (encryption_keys.includes(env.LOOKUP_HMAC_KEY)) {
      context.addIssue({
        code: "custom",
        path: ["LOOKUP_HMAC_KEY"],
        message: "must be different from every field encryption key",
      });
    }
    if (env.APP_ENV !== "development" && (!env.BREVO_API_KEY || !env.EMAIL_FROM_ADDRESS)) {
      context.addIssue({
        code: "custom",
        path: ["BREVO_API_KEY"],
        message: "BREVO_API_KEY and EMAIL_FROM_ADDRESS are required outside development",
      });
    }
    if (env.STORAGE_DRIVER === "s3") {
      for (const name of ["STORAGE_BUCKET", "STORAGE_REGION", "STORAGE_ACCESS_KEY_ID", "STORAGE_SECRET_ACCESS_KEY"] as const) {
        if (!env[name]) {
          context.addIssue({ code: "custom", path: [name], message: "is required when STORAGE_DRIVER=s3" });
        }
      }
    }
  });

export type Server_Env = z.infer<typeof server_env_schema>;

/**
 * Parses and validates environment variables. Error messages include only
 * variable names, never their values, so secrets cannot leak into logs.
 */
export function parse_server_env(source: Record<string, string | undefined>): Server_Env {
  const result = server_env_schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${problems}`);
  }
  return result.data;
}
