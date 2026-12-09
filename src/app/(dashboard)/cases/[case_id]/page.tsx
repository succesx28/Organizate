import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { Page_Header, Section_Card } from "@/components/shared/page_header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { format_date, format_date_time } from "@/lib/utils/format";
import { load_or_not_found } from "@/lib/utils/load_or_not_found";
import { Activity_List } from "@/modules/audit/components/activity_list";
import { list_entity_activity } from "@/modules/audit/services/audit_query_service";
import { Case_Archive_Button } from "@/modules/cases/components/case_archive_button";
import { Case_Status_Badge } from "@/modules/cases/components/case_status_badge";
import { get_case_detail } from "@/modules/cases/services/case_service";
import { Participants_Panel } from "@/modules/participants/components/participants_panel";
import { Tag_Picker } from "@/modules/tags/components/tag_picker";
import { list_tags } from "@/modules/tags/services/tag_service";

export const metadata: Metadata = { title: "Expediente" };

function Detail_Item({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value || "—"}</dd>
    </div>
  );
}

async function Case_Content({ params }: { params: Promise<{ case_id: string }> }) {
  const { case_id } = await params;
  if (!z.uuid().safeParse(case_id).success) notFound();
  const context = await require_firm_context_or_redirect();
  const legal_case = await load_or_not_found(() => get_case_detail(context, case_id));
  const [activity, tags] = await Promise.all([
    list_entity_activity(context, { type: "legal_case", id: legal_case.id }),
    list_tags(context),
  ]);

  return (
    <>
      <Page_Header
        title={`Expediente ${legal_case.case_number}`}
        description={`Registrado el ${format_date_time(legal_case.created_at)} · actualizado el ${format_date_time(legal_case.updated_at)}`}
        actions={
          <>
            <span className="self-center"><Case_Status_Badge status={legal_case.status} /></span>
            {legal_case.archived ? <span className="text-muted-foreground self-center text-sm">(archivado)</span> : null}
            {has_permission(context, "case.update") ? (
              <Button asChild variant="outline"><Link href={`/cases/${legal_case.id}/edit`}>Editar</Link></Button>
            ) : null}
            {has_permission(context, "case.archive") ? <Case_Archive_Button case_id={legal_case.id} archived={legal_case.archived} /> : null}
          </>
        }
      />
      <div className="grid gap-6">
        <Section_Card title="Datos del expediente">
          <dl className="grid gap-x-6 gap-y-4 text-sm md:grid-cols-3">
            <Detail_Item label="Distrito judicial" value={legal_case.judicial_district} />
            <Detail_Item label="Juzgado o fiscalía" value={legal_case.court} />
            <Detail_Item label="Especialidad" value={legal_case.specialty} />
            <Detail_Item label="Materia" value={legal_case.subject} />
            <Detail_Item label="Fecha de inicio" value={legal_case.started_on ? format_date(legal_case.started_on) : null} />
            <Detail_Item label="Descripción" value={legal_case.description} />
          </dl>
          <div className="mt-4">
            <p className="text-muted-foreground mb-2 text-sm">Etiquetas</p>
            <Tag_Picker
              entity_type="legal_case"
              entity_id={legal_case.id}
              current={legal_case.tags}
              available={tags}
              can_edit={has_permission(context, "case.update")}
            />
          </div>
        </Section_Card>

        <Section_Card title="Participantes" description="Personas involucradas y su rol procesal.">
          <Participants_Panel
            case_id={legal_case.id}
            participants={legal_case.participants}
            can_manage={has_permission(context, "participant.manage")}
          />
        </Section_Card>

        <Section_Card title="Contexto del caso">
          {legal_case.context ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{legal_case.context}</p>
          ) : (
            <p className="text-muted-foreground text-sm">Sin contexto registrado.</p>
          )}
        </Section_Card>

        <Section_Card title="Historial de actividad">
          <Activity_List events={activity} />
        </Section_Card>
      </div>
    </>
  );
}

export default function Case_Page({ params }: PageProps<"/cases/[case_id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Case_Content params={params} />
    </Suspense>
  );
}
