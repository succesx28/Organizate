import type { ReactNode } from "react";

export function Page_Header(props: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{props.title}</h1>
        {props.description ? <p className="text-muted-foreground mt-1 text-sm">{props.description}</p> : null}
      </div>
      {props.actions ? <div className="flex flex-wrap gap-2">{props.actions}</div> : null}
    </div>
  );
}

export function Section_Card(props: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="bg-card rounded-xl border p-4 shadow-sm md:p-6">
      <h2 className="text-base font-semibold">{props.title}</h2>
      {props.description ? <p className="text-muted-foreground mt-1 mb-4 text-sm">{props.description}</p> : <div className="mb-4" />}
      {props.children}
    </section>
  );
}
