import type { Metadata } from "next";
import { Suspense } from "react";
import { No_Permission } from "@/components/shared/no_permission";
import { Page_Header } from "@/components/shared/page_header";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { Person_Create_Form } from "@/modules/persons/components/person_create_form";

export const metadata: Metadata = { title: "Nueva persona" };

async function New_Person_Content() {
  const context = await require_firm_context_or_redirect();
  if (!has_permission(context, "person.create")) return <No_Permission message="Tu rol no permite registrar personas." />;
  return <Person_Create_Form />;
}

export default function New_Person_Page() {
  return (
    <>
      <Page_Header title="Nueva persona" description="Solo los campos marcados con * son obligatorios." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <New_Person_Content />
      </Suspense>
    </>
  );
}
