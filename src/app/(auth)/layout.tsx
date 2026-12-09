import type { ReactNode } from "react";

export default function Auth_Layout({ children }: { children: ReactNode }) {
  return (
    <main className="bg-muted/40 flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <p className="text-xl font-semibold tracking-tight">Organízate</p>
          <p className="text-muted-foreground text-sm">Gestión privada de información jurídica</p>
        </div>
        {children}
      </div>
    </main>
  );
}
