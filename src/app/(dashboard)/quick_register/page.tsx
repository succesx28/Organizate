import type { Metadata } from "next";
import { Suspense } from "react";
import { No_Permission } from "@/components/shared/no_permission";
import { Page_Header } from "@/components/shared/page_header";
import { Skeleton } from "@/components/ui/skeleton";
import { has_permission } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { find_case_option } from "@/modules/cases/services/case_service";
import { Quick_Register_Form } from "@/modules/persons/components/quick_register_form";
import { z } from "zod";

export const metadata: Metadata = { title: "Registro rápido" };

async function Quick_Register_Content({ search_params }: { search_params: Promise<Record<string, string | string[] | undefined>> }) {
  const context = await require_firm_context_or_redirect();
  if (!has_permission(context, "person.create")) return <No_Permission message="Tu rol no permite registrar personas." />;
  const can_link = has_permission(context, "participant.manage");
  const raw_case_id = (await search_params).case_id;
  const case_id = z.uuid().safeParse(raw_case_id).success ? (raw_case_id as string) : null;
  const initial_case = case_id && can_link ? await find_case_option(context, case_id) : null;
  return <Quick_Register_Form initial_case={initial_case} can_link={can_link} />;
}

export default function Quick_Register_Page({ searchParams }: PageProps<"/quick_register">) {
  return (
    <>
      <Page_Header title="Registro rápido" description="Lo mínimo para registrar a una persona y, si quieres, asociarla a un expediente." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Quick_Register_Content search_params={searchParams} />
      </Suspense>
    </>
  );
}
