/**
 * Development helper used by Playwright's global setup:
 * - clears Better Auth rate-limit counters, and
 * - removes records created by previous E2E runs (marked "E2E").
 * Refuses to run outside APP_ENV=development.
 */
import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";

if ((process.env.APP_ENV ?? "development") !== "development") {
  console.error("[e2e] refusing outside APP_ENV=development");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL ?? "") });

async function main() {
  await prisma.rate_limit.deleteMany();
  const persons = await prisma.person.findMany({ where: { first_name: { startsWith: "E2E" } }, select: { id: true } });
  const cases = await prisma.legal_case.findMany({ where: { case_number: { startsWith: "E2E-" } }, select: { id: true } });
  const person_ids = persons.map((row) => row.id);
  const case_ids = cases.map((row) => row.id);
  await prisma.case_participant.deleteMany({ where: { OR: [{ person_id: { in: person_ids } }, { case_id: { in: case_ids } }] } });
  await prisma.audit_log.deleteMany({ where: { entity_id: { in: [...person_ids, ...case_ids] } } });
  await prisma.person.deleteMany({ where: { id: { in: person_ids } } });
  await prisma.legal_case.deleteMany({ where: { id: { in: case_ids } } });
  await prisma.tag.deleteMany({ where: { name: { startsWith: "E2E" } } });
}

main()
  .catch(() => {
    console.error("[e2e] could not prepare the database");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
