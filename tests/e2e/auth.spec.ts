import { expect, test } from "@playwright/test";
import { login, seed_users } from "./support";

test.describe("authentication", () => {
  test("anonymous visitors are sent to /login keeping the destination", async ({ page }) => {
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login\?next=%2Fsettings$/);
  });

  test("wrong password shows a generic error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill(seed_users.admin_alfa);
    await page.getByLabel("Contraseña").fill("incorrecta-123");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByText("Correo o contraseña incorrectos.")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("login, see the active law firm, and logout", async ({ page }) => {
    await login(page, seed_users.lawyer_alfa);
    await expect(page.getByText("Estudio Ficticio Alfa · Abogado")).toBeVisible();
    await page.getByRole("button", { name: /Estudio Ficticio Alfa/ }).click();
    await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("password recovery does not reveal whether an account exists", async ({ page }) => {
    await page.goto("/forgot_password");
    await page.getByLabel("Correo electrónico").fill("no-existe@example.test");
    await page.getByRole("button", { name: "Enviar enlace" }).click();
    await expect(page.getByText("Si existe una cuenta con ese correo")).toBeVisible();
  });

  test("an invalid reset link is rejected", async ({ page }) => {
    await page.goto("/reset_password?token=fake-token");
    await page.getByLabel("Nueva contraseña").fill("OtraClave-2026!");
    await page.getByLabel("Repite la contraseña").fill("OtraClave-2026!");
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page.getByText("El enlace no es válido o ya venció.")).toBeVisible();
  });
});

test.describe("authorization in settings", () => {
  test.describe("admin", () => {
    test.use({ storageState: "tests/e2e/.auth/admin_alfa.json" });
    test("sees members and audit", async ({ page }) => {
      await page.goto("/settings");
      await expect(page.getByRole("heading", { name: "Miembros" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Auditoría" })).toBeVisible();
      await expect(page.getByText("lectura.alfa@example.test")).toBeVisible();
      // Firm isolation: Beta's members never appear.
      await expect(page.getByText("admin.beta@example.test")).toHaveCount(0);
    });
  });

  test.describe("read only", () => {
    test.use({ storageState: "tests/e2e/.auth/read_only_alfa.json" });
    test("only sees their own account", async ({ page }) => {
      await page.goto("/settings");
      await expect(page.getByRole("heading", { name: "Mi cuenta" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Miembros" })).toHaveCount(0);
      await expect(page.getByRole("heading", { name: "Auditoría" })).toHaveCount(0);
    });
  });
});
