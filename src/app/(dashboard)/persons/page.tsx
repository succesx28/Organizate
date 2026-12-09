import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { No_Permission } from "@/components/shared/no_permission";
import { Page_Header } from "@/components/shared/page_header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { Persons_Browser } from "@/modules/persons/components/persons_browser";
import { list_persons } from "@/modules/persons/services/person_service";

export const metadata: Metadata = { title: "Personas" };

async function Persons_Content() {
  const context = await require_firm_context_or_redirect();
  if (!has_permission(context, "person.read")) return <No_Permission />;
  const initial = await list_persons(context, {});
  return (
    <>
      <Page_Header
        title="Personas"
        description="Fichas únicas por estudio. Los documentos se muestran enmascarados."
        actions={
          has_permission(context, "person.create") ? (
            <Button asChild><Link href="/persons/new">Nueva persona</Link></Button>
          ) : null
        }
      />
      <Persons_Browser initial={initial} />
    </>
  );
}

export default function Persons_Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Persons_Content />
    </Suspense>
  );
}
