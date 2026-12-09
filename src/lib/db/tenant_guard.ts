/**
 * Defense-in-depth for multi-tenancy (MySQL has no row level security).
 *
 * `create_tenant_guard_extension` returns a Prisma client extension that
 * rejects any query on a tenant-owned model that is not scoped by
 * `law_firm_id`. Repositories must use the guarded client; the unguarded one
 * is reserved for authentication and membership resolution.
 */

export const tenant_models = new Set([
  "person",
  "legal_case",
  "case_participant",
  "document",
  "tag",
  "person_tag",
  "case_tag",
  "audit_log",
  "member_permission_override",
]);

const where_operations = new Set([
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "upsert",
  "delete",
  "deleteMany",
]);

const create_operations = new Set(["create", "createMany", "createManyAndReturn"]);

export class Tenant_Scope_Error extends Error {
  constructor(model: string, operation: string) {
    super(`Query ${model}.${operation} is not scoped by law_firm_id`);
    this.name = "Tenant_Scope_Error";
  }
}

type Record_Like = Record<string, unknown>;

function is_record(value: unknown): value is Record_Like {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True when the where clause pins `law_firm_id` to a concrete string at top level or inside a compound unique key. */
function where_is_scoped(where: unknown): boolean {
  if (!is_record(where)) return false;
  if (typeof where.law_firm_id === "string") return true;
  if (is_record(where.law_firm_id) && typeof where.law_firm_id.equals === "string") return true;
  // Compound unique inputs such as { id_law_firm_id: { id, law_firm_id } }.
  for (const value of Object.values(where)) {
    if (is_record(value) && typeof value.law_firm_id === "string") return true;
  }
  if (Array.isArray(where.AND)) return where.AND.some(where_is_scoped);
  return false;
}

function data_is_scoped(data: unknown): boolean {
  if (Array.isArray(data)) return data.length > 0 && data.every(data_is_scoped);
  if (!is_record(data)) return false;
  if (typeof data.law_firm_id === "string") return true;
  return is_record(data.law_firm) && is_record(data.law_firm.connect) && typeof data.law_firm.connect.id === "string";
}

export function assert_tenant_scoped(model: string, operation: string, args: unknown): void {
  if (!tenant_models.has(model)) return;
  const record_args = is_record(args) ? args : {};
  if (create_operations.has(operation)) {
    if (!data_is_scoped(record_args.data)) throw new Tenant_Scope_Error(model, operation);
    return;
  }
  if (operation === "upsert") {
    if (!where_is_scoped(record_args.where) || !data_is_scoped(record_args.create)) {
      throw new Tenant_Scope_Error(model, operation);
    }
    return;
  }
  if (where_operations.has(operation) && !where_is_scoped(record_args.where)) {
    throw new Tenant_Scope_Error(model, operation);
  }
}
