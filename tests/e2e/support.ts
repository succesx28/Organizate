import { type Page, expect } from "@playwright/test";

/** Fictitious seed users (prisma/seed.ts). */
export const seed_password = "Ficticio-2026!";
export const seed_users = {
  admin_alfa: "admin.alfa@example.test",
  lawyer_alfa: "abogado.alfa@example.test",
  assistant_alfa: "asistente.alfa@example.test",
  read_only_alfa: "lectura.alfa@example.test",
  admin_beta: "admin.beta@example.test",
} as const;

export async function login(page: Page, email: string, password = seed_password) {
  await page.goto("/login");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}
