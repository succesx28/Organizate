import type { ReactNode } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { App_Nav } from "@/components/layout/app_nav";
import { Account_Menu_Loader } from "@/components/layout/account_menu_loader";
import { Mobile_Nav } from "@/components/layout/mobile_nav";

/**
 * Authenticated shell. The session is read inside Suspense boundaries (Cache
 * Components): the static frame renders immediately and every page enforces
 * its own authorization on the server.
 */
export default function Dashboard_Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1">
      <aside className="bg-muted/30 hidden w-60 shrink-0 border-r p-4 md:block">
        <Link href="/dashboard" className="mb-6 block px-3 text-lg font-semibold tracking-tight">Organízate</Link>
        <App_Nav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/95 sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-4 backdrop-blur">
          <Mobile_Nav />
          <div className="min-w-0 flex-1">
            <Button asChild variant="outline" size="sm" className="text-muted-foreground w-full max-w-sm justify-start font-normal">
              <Link href="/search"><Search className="size-4" aria-hidden="true" /> Buscar personas o expedientes…</Link>
            </Button>
          </div>
          <Suspense fallback={<Skeleton className="h-10 w-48" />}>
            <Account_Menu_Loader />
          </Suspense>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
