import { execFileSync } from "node:child_process";

/**
 * Clears rate limits and previous E2E records in the DEVELOPMENT database so
 * repeated E2E runs do not lock themselves out (the script refuses outside development).
 */
export default function global_setup() {
  execFileSync("npx", ["tsx", "scripts/prepare_e2e_database.ts"], { stdio: "inherit" });
}
