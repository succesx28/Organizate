import type { Metadata } from "next";
import { Suspense } from "react";
import { Page_Header } from "@/components/shared/page_header";
import { Skeleton } from "@/components/ui/skeleton";
import { require_firm_context_or_redirect } from "@/lib/auth/session";
import { Global_Search } from "@/modules/search/components/global_search";

export const metadata: Metadata = { title: "Buscar" };

async function Search_Content() {
  await require_firm_context_or_redirect();
  // Each query is authorized again (and rate limited) in the server action.
  return <Global_Search />;
}

export default function Search_Page() {
  return (
    <>
      <Page_Header title="Buscar" description="Personas y expedientes del estudio activo." />
      <Suspense fallback={<Skeleton className="h-12 w-full" />}>
        <Search_Content />
      </Suspense>
    </>
  );
}
