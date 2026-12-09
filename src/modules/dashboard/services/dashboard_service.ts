import "server-only";
import type { Firm_Context } from "@/lib/auth/firm_context";
import { has_permission } from "@/lib/auth/permissions";
import { tenant_db } from "@/lib/db/prisma";
import type { Case_Status } from "@/modules/cases/schemas/case_schemas";
import { person_list_select } from "@/modules/persons/repositories/person_repository";
import { to_person_summary } from "@/modules/persons/services/person_service";

/** Aggregates for the dashboard. Only counts and names: no protected data. */
export async function get_dashboard_data(context: Firm_Context) {
  const law_firm_id = context.law_firm_id;
  const can_read_persons = has_permission(context, "person.read");
  const can_read_cases = has_permission(context, "case.read");

  const [person_count, cases_by_status, recent_cases, recent_persons] = await Promise.all([
    can_read_persons ? tenant_db.person.count({ where: { law_firm_id, archived_at: null } }) : Promise.resolve(null),
    can_read_cases
      ? tenant_db.legal_case.groupBy({ by: ["status"], where: { law_firm_id, archived_at: null }, _count: { _all: true } })
      : Promise.resolve(null),
    can_read_cases
      ? tenant_db.legal_case.findMany({
          where: { law_firm_id, archived_at: null },
          orderBy: { updated_at: "desc" },
          take: 5,
          select: { id: true, case_number: true, subject: true, status: true, updated_at: true },
        })
      : Promise.resolve([]),
    can_read_persons
      ? tenant_db.person.findMany({ where: { law_firm_id, archived_at: null }, orderBy: { updated_at: "desc" }, take: 5, select: person_list_select })
      : Promise.resolve([]),
  ]);

  const status_counts: Partial<Record<Case_Status, number>> = {};
  for (const row of cases_by_status ?? []) status_counts[row.status] = row._count._all;
  const open_cases = cases_by_status ? Object.values(status_counts).reduce((total, value) => total + (value ?? 0), 0) : null;

  return {
    person_count,
    open_cases,
    status_counts,
    recent_cases,
    recent_persons: recent_persons.map(to_person_summary),
  };
}
