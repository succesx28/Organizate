import { test as setup } from "@playwright/test";
import { login, seed_users } from "./support";

/** Logs in once per role and stores the session cookies for the other specs. */
for (const [key, email] of Object.entries(seed_users)) {
  setup(`authenticate ${key}`, async ({ page }) => {
    await login(page, email);
    await page.context().storageState({ path: `tests/e2e/.auth/${key}.json` });
  });
}
