import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Briefcase, FilePlus2, Search, UserPlus, Users } from "lucide-react";
import { Page_Header, Section_Card } from "@/components/shared/page_header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { role_labels } from "@/lib/auth/labels";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { format_count, format_date_time } from "@/lib/utils/format";
import { Activity_List } from "@/modules/audit/components/activity_list";
import { list_audit_events, list_own_activity } from "@/modules/audit/services/audit_query_service";
import { Case_Status_Badge } from "@/modules/cases/components/case_status_badge";
import { case_status_labels, case_statuses } from "@/modules/cases/schemas/case_schemas";
import { get_dashboard_data } from "@/modules/dashboard/services/dashboard_service";
import { get_law_firm } from "@/modules/law_firms/services/law_firm_service";

export const metadata: Metadata = { title: "Dashboard" };

function Stat_Card({ label, value, href, icon: Icon }: { label: string; value: number; href: string; icon: typeof Users }) {
  return (
    <Link href={href} className="bg-card hover:bg-accent rounded-xl border p-4 shadow-sm transition-colors">
      <p className="text-muted-foreground flex items-center gap-2 text-sm"><Icon className="size-4" aria-hidden="true" /> {label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{format_count(value)}</p>
    </Link>
  );
}

async function Dashboard_Content() {
  const context = await require_firm_context_or_redirect();
  const can_audit = has_permission(context, "audit.read");
  const [law_firm, data, activity] = await Promise.all([
    get_law_firm(context),
    get_dashboard_data(context),
    can_audit ? list_audit_events(context, { limit: 10 }) : list_own_activity(context, 10),
  ]);

  return (
    <>
      <Page_Header
        title="Dashboard"
        description={`${law_firm.name} · ${role_labels[context.role]}`}
        actions={
          <>
            <Button asChild variant="outline"><Link href="/search"><Search className="size-4" aria-hidden="true" /> Buscar</Link></Button>
            {has_permission(context, "person.create") ? (
              <Button asChild variant="outline"><Link href="/quick_register"><UserPlus className="size-4" aria-hidden="true" /> Registro rápido</Link></Button>
            ) : null}
            {has_permission(context, "case.create") ? (
              <Button asChild><Link href="/cases/new"><FilePlus2 className="size-4" aria-hidden="true" /> Nuevo expediente</Link></Button>
            ) : null}
          </>
        }
      />
      <div className="grid gap-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.person_count !== null ? <Stat_Card label="Personas activas" value={data.person_count} href="/persons" icon={Users} /> : null}
          {data.open_cases !== null ? <Stat_Card label="Expedientes abiertos" value={data.open_cases} href="/cases" icon={Briefcase} /> : null}
          {data.open_cases !== null ? (
            <div className="bg-card rounded-xl border p-4 shadow-sm sm:col-span-2">
              <p className="text-muted-foreground text-sm">Expedientes por estado</p>
              <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {case_statuses.filter((status) => status !== "archived").map((status) => (
                  <li key={status}>
                    <span className="text-muted-foreground">{case_status_labels[status]}:</span>{" "}
                    <span className="font-semibold tabular-nums">{format_count(data.status_counts[status] ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {data.open_cases !== null ? (
            <Section_Card title="Expedientes recientes" description="Últimos actualizados.">
              {data.recent_cases.length === 0 ? (
                <p className="text-muted-foreground text-sm">Aún no hay expedientes.</p>
              ) : (
                <ul className="grid gap-2">
                  {data.recent_cases.map((legal_case) => (
                    <li key={legal_case.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 text-sm last:border-0">
                      <span className="min-w-0">
                        <Link href={`/cases/${legal_case.id}`} className="font-mono font-medium underline-offset-4 hover:underline">{legal_case.case_number}</Link>
                        {legal_case.subject ? <span className="text-muted-foreground"> · {legal_case.subject}</span> : null}
                      </span>
                      <Case_Status_Badge status={legal_case.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Section_Card>
          ) : null}

          {data.person_count !== null ? (
            <Section_Card title="Personas recientes" description="Últimas actualizadas.">
              {data.recent_persons.length === 0 ? (
                <p className="text-muted-foreground text-sm">Aún no hay personas.</p>
              ) : (
                <ul className="grid gap-2">
                  {data.recent_persons.map((person) => (
                    <li key={person.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 text-sm last:border-0">
                      <Link href={`/persons/${person.id}`} className="font-medium underline-offset-4 hover:underline">{person.full_name}</Link>
                      <span className="text-muted-foreground text-xs">{format_date_time(person.updated_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section_Card>
          ) : null}
        </div>

        <Section_Card
          title={can_audit ? "Actividad reciente del estudio" : "Tu actividad reciente"}
          description="Solo acciones; nunca se muestran datos personales."
        >
          <Activity_List events={activity} show_entity />
        </Section_Card>
      </div>
    </>
  );
}

export default function Dashboard_Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Dashboard_Content />
    </Suspense>
  );
}
