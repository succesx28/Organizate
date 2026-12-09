import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { list_active_memberships } from "@/lib/auth/firm_context";
import { require_session } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { Onboarding_Form } from "@/modules/law_firms/components/onboarding_form";

export const metadata: Metadata = { title: "Crear estudio" };

async function Onboarding_Content() {
  const session = await require_session();
  const memberships = await list_active_memberships(prisma, session.user.id);
  if (memberships.length > 0) redirect("/dashboard");
  return <Onboarding_Form />;
}

export default function Onboarding_Page() {
  return (
    <main className="bg-muted/40 flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Suspense fallback={<p className="text-muted-foreground text-center text-sm">Cargando…</p>}>
          <Onboarding_Content />
        </Suspense>
      </div>
    </main>
  );
}
