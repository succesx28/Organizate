import type { Metadata } from "next";
import { Suspense } from "react";
import { No_Permission } from "@/components/shared/no_permission";
import { Page_Header } from "@/components/shared/page_header";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { Case_Form } from "@/modules/cases/components/case_form";

export const metadata: Metadata = { title: "Nuevo expediente" };

async function New_Case_Content() {
  const context = await require_firm_context_or_redirect();
  if (!has_permission(context, "case.create")) return <No_Permission message="Tu rol no permite registrar expedientes." />;
  return <Case_Form />;
}

export default function New_Case_Page() {
  return (
    <>
      <Page_Header title="Nuevo expediente" description="Después de guardarlo podrás asociar a las personas involucradas." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <New_Case_Content />
      </Suspense>
    </>
  );
}
