import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { No_Permission } from "@/components/shared/no_permission";
import { Page_Header } from "@/components/shared/page_header";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { load_or_not_found } from "@/lib/utils/load_or_not_found";
import { Person_Edit_Form } from "@/modules/persons/components/person_edit_form";
import { get_person_detail } from "@/modules/persons/services/person_service";
import { z } from "zod";

export const metadata: Metadata = { title: "Editar persona" };

async function Edit_Person_Content({ params }: { params: Promise<{ person_id: string }> }) {
  const { person_id } = await params;
  if (!z.uuid().safeParse(person_id).success) notFound();
  const context = await require_firm_context_or_redirect();
  if (!has_permission(context, "person.update")) return <No_Permission message="Tu rol no permite editar personas." />;
  const person = await load_or_not_found(() => get_person_detail(context, person_id));
  return (
    <>
      <Page_Header title={`Editar: ${person.full_name}`} />
      <Person_Edit_Form
        person_id={person.id}
        first_name={person.first_name}
        last_name={person.last_name}
        second_last_name={person.second_last_name}
        notes={person.notes}
        document_type={person.document_type}
        masked_document={person.masked_document}
        stored_fields={person.stored_fields}
      />
    </>
  );
}

export default function Edit_Person_Page({ params }: PageProps<"/persons/[person_id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Edit_Person_Content params={params} />
    </Suspense>
  );
}
