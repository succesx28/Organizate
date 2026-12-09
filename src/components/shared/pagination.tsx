"use client";

import { Button } from "@/components/ui/button";

export function Pagination(props: { page: number; page_count: number; total: number; on_change: (page: number) => void; disabled?: boolean }) {
  if (props.total === 0) return null;
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm">
      <span className="text-muted-foreground">
        Página {props.page} de {props.page_count} · {props.total} {props.total === 1 ? "resultado" : "resultados"}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={props.disabled || props.page <= 1} onClick={() => props.on_change(props.page - 1)}>
          Anterior
        </Button>
        <Button variant="outline" size="sm" disabled={props.disabled || props.page >= props.page_count} onClick={() => props.on_change(props.page + 1)}>
          Siguiente
        </Button>
      </div>
    </nav>
  );
}
