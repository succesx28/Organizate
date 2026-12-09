"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Pagination } from "@/components/shared/pagination";
import { useDebounced_Value } from "@/components/shared/use_debounced_value";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format_date_time } from "@/lib/utils/format";
import { search_cases } from "@/modules/cases/actions/case_actions";
import { Case_Status_Badge } from "@/modules/cases/components/case_status_badge";
import { case_status_labels, case_statuses } from "@/modules/cases/schemas/case_schemas";
import type { Case_Summary } from "@/modules/cases/services/case_service";

type List_State = { cases: Case_Summary[]; total: number; page: number; page_count: number };
type Status_Filter = (typeof case_statuses)[number] | "open" | "all";
const all_tags = "__all__";

export function Cases_Browser({ initial, tags }: { initial: List_State; tags: { id: string; name: string }[] }) {
  const [query, set_query] = useState("");
  const [status, set_status] = useState<Status_Filter>("open");
  const [tag_id, set_tag_id] = useState(all_tags);
  const [page, set_page] = useState(1);
  const [data, set_data] = useState<List_State>(initial);
  const [error, set_error] = useState<string | null>(null);
  const [pending, start_transition] = useTransition();
  const debounced_query = useDebounced_Value(query, 350);
  const first_render = useRef(true);

  useEffect(() => {
    if (first_render.current) {
      first_render.current = false;
      return;
    }
    start_transition(async () => {
      const result = await search_cases({ query: debounced_query, status, page, tag_id: tag_id === all_tags ? undefined : tag_id });
      if (result.ok) {
        set_data(result.data);
        set_error(null);
      } else set_error(result.error);
    });
  }, [debounced_query, status, page, tag_id]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-64 flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Buscar por número, materia, juzgado o descripción"
            placeholder="Número, materia, juzgado o descripción"
            className="pl-9"
            value={query}
            maxLength={100}
            autoComplete="off"
            onChange={(event) => { set_query(event.target.value); set_page(1); }}
          />
        </div>
        <Select value={status} onValueChange={(value) => { set_status(value as Status_Filter); set_page(1); }}>
          <SelectTrigger className="w-48" aria-label="Estado"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="open">No archivados</SelectItem>
            {case_statuses.map((value) => <SelectItem key={value} value={value}>{case_status_labels[value]}</SelectItem>)}
            <SelectItem value="all">Todos</SelectItem>
          </SelectContent>
        </Select>
        {tags.length ? (
          <Select value={tag_id} onValueChange={(value) => { set_tag_id(value); set_page(1); }}>
            <SelectTrigger className="w-44" aria-label="Etiqueta"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={all_tags}>Todas las etiquetas</SelectItem>
              {tags.map((tag) => <SelectItem key={tag.id} value={tag.id}>{tag.name}</SelectItem>)}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      {error ? <p role="alert" className="text-destructive text-sm">{error}</p> : null}

      <div className={pending ? "opacity-60 transition-opacity" : undefined} aria-busy={pending}>
        {data.cases.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <p className="font-medium">{query ? "Sin resultados" : "No hay expedientes con estos filtros"}</p>
            <p className="text-muted-foreground mt-1 text-sm">
              {query ? "Prueba con otro término o cambia el filtro de estado." : "Registra un expediente con el botón “Nuevo expediente”."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Expediente</TableHead>
                  <TableHead>Materia</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Participantes</TableHead>
                  <TableHead className="hidden md:table-cell">Actualizado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.cases.map((legal_case) => (
                  <TableRow key={legal_case.id}>
                    <TableCell>
                      <Link href={`/cases/${legal_case.id}`} className="font-mono font-medium underline-offset-4 hover:underline">
                        {legal_case.case_number}
                      </Link>
                      {legal_case.archived ? <Badge variant="outline" className="ml-2">Archivado</Badge> : null}
                      {legal_case.court ? <p className="text-muted-foreground text-xs">{legal_case.court}</p> : null}
                    </TableCell>
                    <TableCell className="max-w-64 truncate">{legal_case.subject ?? "—"}</TableCell>
                    <TableCell><Case_Status_Badge status={legal_case.status} /></TableCell>
                    <TableCell className="text-right tabular-nums">{legal_case.participant_count}</TableCell>
                    <TableCell className="text-muted-foreground hidden whitespace-nowrap md:table-cell">{format_date_time(legal_case.updated_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <Pagination page={data.page} page_count={data.page_count} total={data.total} on_change={set_page} disabled={pending} />
      </div>
    </div>
  );
}
