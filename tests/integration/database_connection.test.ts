import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";

describe("database connection (organizate_test)", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("connects to the test database", async () => {
    const rows = await prisma.$queryRaw<{ name: string }[]>`SELECT DATABASE() AS name`;
    expect(rows[0]?.name).toMatch(/_test$/);
  });

  it("compares text case- and accent-insensitively", async () => {
    const rows = await prisma.$queryRaw<{ equal: bigint }[]>`
      SELECT (CONVERT('José Pérez' USING utf8mb4) COLLATE utf8mb4_unicode_ci = 'jose perez') AS equal`;
    expect(Number(rows[0]?.equal)).toBe(1);
  });
});
