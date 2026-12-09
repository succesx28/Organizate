import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Page_Header, Section_Card } from "@/components/shared/page_header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { format_date_time } from "@/lib/utils/format";
import { load_or_not_found } from "@/lib/utils/load_or_not_found";
import { Activity_List } from "@/modules/audit/components/activity_list";
import { list_entity_activity } from "@/modules/audit/services/audit_query_service";
import { Person_Archive_Button } from "@/modules/persons/components/person_archive_button";
import { Protected_Value } from "@/modules/persons/components/protected_value";
import { document_type_labels, protected_field_names, revealable_field_labels } from "@/modules/persons/schemas/person_schemas";
import { get_person_detail } from "@/modules/persons/services/person_service";
import { Case_Status_Badge } from "@/modules/cases/components/case_status_badge";
import { list_person_cases } from "@/modules/cases/services/case_service";
import { participant_role_labels } from "@/modules/participants/schemas/participant_schemas";
import { Tag_Picker } from "@/modules/tags/components/tag_picker";
import { list_tags } from "@/modules/tags/services/tag_service";
import { z } from "zod";

export const metadata: Metadata = { title: "Ficha de persona" };

async function Person_Content({ params }: { params: Promise<{ person_id: string }> }) {
  const { person_id } = await params;
  if (!z.uuid().safeParse(person_id).success) notFound();
  const context = await require_firm_context_or_redirect();
  const person = await load_or_not_found(() => get_person_detail(context, person_id));
  const [activity, tags, related_cases] = await Promise.all([
    list_entity_activity(context, { type: "person", id: person.id }),
    list_tags(context),
    has_permission(context, "case.read") ? list_person_cases(context, person.id) : Promise.resolve(null),
  ]);
  const can_reveal = has_permission(context, "person.reveal_protected");

  return (
    <>
      <Page_Header
        title={person.full_name}
        description={`Registrada el ${format_date_time(person.created_at)} · actualizada el ${format_date_time(person.updated_at)}`}
        actions={
          <>
            {person.archived ? <Badge variant="outline" className="self-center">Archivada</Badge> : null}
            {has_permission(context, "person.update") ? (
              <Button asChild variant="outline"><Link href={`/persons/${person.id}/edit`}>Editar</Link></Button>
            ) : null}
            {has_permission(context, "person.archive") ? <Person_Archive_Button person_id={person.id} archived={person.archived} /> : null}
          </>
        }
      />
      <div className="grid gap-6">
        <Section_Card title="Datos de identificación" description={can_reveal ? "Cada revelación de un dato protegido queda registrada en la auditoría." : "Tu rol no permite revelar datos protegidos."}>
          <dl className="grid gap-x-6 gap-y-4 text-sm md:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Nombres</dt>
              <dd className="font-medium">{person.first_name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Apellidos</dt>
              <dd className="font-medium">{[person.last_name, person.second_last_name].filter(Boolean).join(" ")}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{document_type_labels[person.document_type]}</dt>
              <dd>
                <Protected_Value person_id={person.id} field="document_number" masked={person.masked_document} stored can_reveal={can_reveal} label="número de documento" />
              </dd>
            </div>
            {protected_field_names.map((field) => (
              <div key={field}>
                <dt className="text-muted-foreground">{revealable_field_labels[field]}</dt>
                <dd>
                  <Protected_Value
                    person_id={person.id}
                    field={field}
                    masked="••••••"
                    stored={person.stored_fields[field]}
                    can_reveal={can_reveal}
                    label={revealable_field_labels[field].toLowerCase()}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </Section_Card>

        <Section_Card title="Expedientes relacionados" description="Casos en los que participa y con qué rol.">
          {related_cases === null ? (
            <p className="text-muted-foreground text-sm">Tu rol no permite ver expedientes.</p>
          ) : related_cases.length === 0 ? (
            <p className="text-muted-foreground text-sm">No participa en ningún expediente.</p>
          ) : (
            <ul className="grid gap-2">
              {related_cases.map((item) => (
                <li key={item.participant_id} className="flex flex-wrap items-center gap-2 border-b pb-2 text-sm last:border-0">
                  <Link href={`/cases/${item.case_id}`} className="font-mono font-medium underline-offset-4 hover:underline">{item.case_number}</Link>
                  <span className="text-muted-foreground">{participant_role_labels[item.role]}</span>
                  {item.subject ? <span>· {item.subject}</span> : null}
                  <Case_Status_Badge status={item.status} />
                  {item.archived ? <span className="text-muted-foreground text-xs">(archivado)</span> : null}
                </li>
              ))}
            </ul>
          )}
        </Section_Card>

        <Section_Card title="Etiquetas">
          <Tag_Picker entity_type="person" entity_id={person.id} current={person.tags} available={tags} can_edit={has_permission(context, "person.update")} />
        </Section_Card>

        <Section_Card title="Observaciones">
          {person.notes ? <p className="text-sm whitespace-pre-wrap">{person.notes}</p> : <p className="text-muted-foreground text-sm">Sin observaciones.</p>}
        </Section_Card>

        <Section_Card title="Historial de actividad" description="Quién hizo qué y cuándo, sin valores personales.">
          <Activity_List events={activity} />
        </Section_Card>
      </div>
    </>
  );
}

export default function Person_Page({ params }: PageProps<"/persons/[person_id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Person_Content params={params} />
    </Suspense>
  );
}
