/**
 * Applies all migrations to the integration-test database (TEST_DATABASE_URL).
 * Refuses to run against a database whose name does not end in `_test`.
 */
import "dotenv/config";
import { execFileSync } from "node:child_process";

const test_database_url = process.env.TEST_DATABASE_URL;
if (!test_database_url) {
  console.error("[test-db] TEST_DATABASE_URL is not defined");
  process.exit(1);
}
const database_name = new URL(test_database_url).pathname.replace(/^\//, "");
if (!database_name.endsWith("_test")) {
  console.error("[test-db] refusing to migrate a database whose name does not end in _test");
  process.exit(1);
}
execFileSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: test_database_url },
});
