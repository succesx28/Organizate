import "server-only";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { server_env } from "@/lib/env";
import { assert_tenant_scoped } from "@/lib/db/tenant_guard";

/**
 * Single Prisma client per server process. In development the instance is
 * cached on `globalThis` so hot reloads do not open new connection pools.
 *
 * Do not import this module from components: database access belongs to
 * module repositories (see docs/ARCHITECTURE.md).
 */
function create_prisma_client(): PrismaClient {
  const adapter = new PrismaMariaDb(server_env.DATABASE_URL);
  return new PrismaClient({
    adapter,
    log: server_env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

const global_for_prisma = globalThis as unknown as { prisma_client?: PrismaClient };

export const prisma = global_for_prisma.prisma_client ?? create_prisma_client();

if (server_env.NODE_ENV !== "production") {
  global_for_prisma.prisma_client = prisma;
}

/**
 * Tenant-guarded client: every query on a tenant model must be scoped by
 * `law_firm_id` (see tenant_guard.ts). Use this in module repositories.
 */
export const tenant_db = prisma.$extends({
  name: "tenant_guard",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        assert_tenant_scoped(model, operation, args);
        return query(args);
      },
    },
  },
});

export type Tenant_Db = typeof tenant_db;
