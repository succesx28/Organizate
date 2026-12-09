import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { No_Permission } from "@/components/shared/no_permission";
import { Page_Header } from "@/components/shared/page_header";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { load_or_not_found } from "@/lib/utils/load_or_not_found";
import { Case_Form } from "@/modules/cases/components/case_form";
import { get_case_detail } from "@/modules/cases/services/case_service";

export const metadata: Metadata = { title: "Editar expediente" };

async function Edit_Case_Content({ params }: { params: Promise<{ case_id: string }> }) {
  const { case_id } = await params;
  if (!z.uuid().safeParse(case_id).success) notFound();
  const context = await require_firm_context_or_redirect();
  if (!has_permission(context, "case.update")) return <No_Permission message="Tu rol no permite editar expedientes." />;
  const legal_case = await load_or_not_found(() => get_case_detail(context, case_id));
  return (
    <>
      <Page_Header title={`Editar expediente ${legal_case.case_number}`} />
      <Case_Form
        case_id={legal_case.id}
        defaults={{
          case_number: legal_case.case_number,
          judicial_district: legal_case.judicial_district ?? "",
          court: legal_case.court ?? "",
          specialty: legal_case.specialty ?? "",
          subject: legal_case.subject ?? "",
          status: legal_case.status,
          description: legal_case.description ?? "",
          context: legal_case.context ?? "",
          started_on: legal_case.started_on ?? "",
        }}
      />
    </>
  );
}

export default function Edit_Case_Page({ params }: PageProps<"/cases/[case_id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Edit_Case_Content params={params} />
    </Suspense>
  );
}
