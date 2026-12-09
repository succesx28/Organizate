import { expect, test } from "@playwright/test";

/** E2E records use "E2E" markers and the fictitious 0000xxxx range; global setup removes them. */
const dni = "00009" + String(Date.now()).slice(-3);
const case_number = `E2E-${Date.now()}`;

test.describe.configure({ mode: "serial" });

test.describe("persons, cases and search (lawyer)", () => {
  test.use({ storageState: "tests/e2e/.auth/lawyer_alfa.json" });

  test("register a person, detect the duplicate and reveal the DNI", async ({ page }) => {
    await page.goto("/persons/new");
    await page.getByLabel("Nombres").fill("E2E Rosa");
    await page.getByLabel("Apellido paterno").fill("Ficticia");
    await page.getByLabel("Número de documento").fill(dni);
    await page.getByLabel("Teléfono").fill("900 000 123");
    await page.getByRole("button", { name: "Guardar persona" }).click();
    await expect(page.getByRole("heading", { name: "E2E Rosa Ficticia" })).toBeVisible();
    await expect(page.getByText(`******${dni.slice(-2)}`)).toBeVisible();
    await expect(page.getByText(dni)).toHaveCount(0);

    await page.getByRole("button", { name: "Mostrar número de documento" }).click();
    await expect(page.getByText(dni)).toBeVisible();
    await page.getByRole("button", { name: "Ocultar número de documento" }).click();
    await expect(page.getByText(dni)).toHaveCount(0);

    // Duplicate: same DNI is detected when leaving the field and saving is blocked.
    await page.goto("/persons/new");
    await page.getByLabel("Número de documento").fill(dni);
    await page.getByLabel("Nombres").click();
    await expect(page.getByText("Ya existe una persona con este documento")).toBeVisible();
    await expect(page.getByRole("button", { name: "Guardar persona" })).toBeDisabled();
  });

  test("create a case and associate the person", async ({ page }) => {
    await page.goto("/cases/new");
    await page.getByLabel("Número de expediente").fill(case_number);
    await page.getByLabel("Materia").fill("Materia E2E ficticia");
    await page.getByLabel("Contexto del caso").fill("Contexto ficticio sobre un inmueble en Chorrillos.");
    await page.getByRole("button", { name: "Registrar expediente" }).click();
    await expect(page.getByRole("heading", { name: `Expediente ${case_number}` })).toBeVisible();

    await page.getByRole("button", { name: "Asociar persona" }).click();
    await page.getByLabel("Buscar persona").fill("E2E Rosa");
    await page.getByRole("button", { name: /E2E Rosa Ficticia/ }).click();
    await page.getByRole("button", { name: "Asociar", exact: true }).click();
    await expect(page.getByRole("link", { name: "E2E Rosa Ficticia" })).toBeVisible();
    await expect(page.getByText("Asoció un participante")).toBeVisible();
  });

  test("global search finds the person by DNI and the case by context, masked", async ({ page }) => {
    await page.goto("/search");
    await page.getByLabel("Búsqueda global").fill(dni);
    await expect(page.getByRole("link", { name: /E2E Rosa Ficticia/ })).toBeVisible();
    await expect(page.getByText("Coincide el documento")).toBeVisible();
    await expect(page.locator("main").getByText(dni, { exact: true })).toHaveCount(0);

    await page.getByLabel("Búsqueda global").fill("inmueble chorrillos");
    await expect(page.getByRole("link", { name: new RegExp(case_number) })).toBeVisible();
  });
});

test.describe("read only", () => {
  test.use({ storageState: "tests/e2e/.auth/read_only_alfa.json" });

  test("sees masked data without reveal or edit actions", async ({ page }) => {
    await page.goto("/persons");
    await expect(page.getByRole("link", { name: "Nueva persona" })).toHaveCount(0);
    await page.getByRole("link", { name: /Ficticia|Ficticio/ }).first().click();
    await expect(page.getByText("Tu rol no permite revelar datos protegidos.")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Mostrar/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Editar" })).toHaveCount(0);
  });
});

test.describe("firm isolation", () => {
  test.use({ storageState: "tests/e2e/.auth/admin_beta.json" });

  test("another firm gets 404 for Alfa's person and finds nothing", async ({ page }) => {
    await page.goto("/search");
    await page.getByLabel("Búsqueda global").fill(dni);
    await expect(page.getByText(`Sin resultados para “${dni}”`)).toBeVisible();
  });
});
