import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { No_Permission } from "@/components/shared/no_permission";
import { Page_Header } from "@/components/shared/page_header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { Cases_Browser } from "@/modules/cases/components/cases_browser";
import { list_cases } from "@/modules/cases/services/case_service";
import { list_tags } from "@/modules/tags/services/tag_service";

export const metadata: Metadata = { title: "Expedientes" };

async function Cases_Content() {
  const context = await require_firm_context_or_redirect();
  if (!has_permission(context, "case.read")) return <No_Permission />;
  const [initial, tags] = await Promise.all([list_cases(context, {}), list_tags(context)]);
  return (
    <>
      <Page_Header
        title="Expedientes"
        description="Casos judiciales y fiscales del estudio."
        actions={has_permission(context, "case.create") ? <Button asChild><Link href="/cases/new">Nuevo expediente</Link></Button> : null}
      />
      <Cases_Browser initial={initial} tags={tags.map(({ id, name }) => ({ id, name }))} />
    </>
  );
}

export default function Cases_Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Cases_Content />
    </Suspense>
  );
}
