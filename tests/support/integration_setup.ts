/**
 * Integration tests run against TEST_DATABASE_URL only. The application code
 * reads DATABASE_URL, so it is overridden here before any module loads.
 */
import "dotenv/config";

const test_database_url = process.env.TEST_DATABASE_URL;
if (!test_database_url) throw new Error("TEST_DATABASE_URL is required for integration tests");
if (!new URL(test_database_url).pathname.endsWith("_test")) {
  throw new Error("Integration tests may only run against a database whose name ends in _test");
}
process.env.DATABASE_URL = test_database_url;
