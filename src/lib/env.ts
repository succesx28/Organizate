import "server-only";
import { parse_server_env } from "@/lib/env_schema";

/**
 * Validated server environment. Importing this module fails fast at startup
 * when a required variable is missing or malformed. Never import it from a
 * Client Component (`server-only` enforces this).
 */
export const server_env = parse_server_env(process.env);
