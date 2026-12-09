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
import { search_persons } from "@/modules/persons/actions/person_actions";
import { document_type_labels } from "@/modules/persons/schemas/person_schemas";
import type { Person_Summary } from "@/modules/persons/services/person_service";

type List_State = { persons: Person_Summary[]; total: number; page: number; page_count: number };
type Status = "active" | "archived" | "all";

export function Persons_Browser({ initial }: { initial: List_State }) {
  const [query, set_query] = useState("");
  const [status, set_status] = useState<Status>("active");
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
      const result = await search_persons({ query: debounced_query, status, page });
      if (result.ok) {
        set_data(result.data);
        set_error(null);
      } else set_error(result.error);
    });
  }, [debounced_query, status, page]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-64 flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Buscar por nombre, apellidos o número de documento"
            placeholder="Nombre, apellidos o número de documento"
            className="pl-9"
            value={query}
            maxLength={100}
            autoComplete="off"
            onChange={(event) => {
              set_query(event.target.value);
              set_page(1);
            }}
          />
        </div>
        <Select value={status} onValueChange={(value) => { set_status(value as Status); set_page(1); }}>
          <SelectTrigger className="w-44" aria-label="Estado"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Activas</SelectItem>
            <SelectItem value="archived">Archivadas</SelectItem>
            <SelectItem value="all">Todas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error ? <p role="alert" className="text-destructive text-sm">{error}</p> : null}

      <div className={pending ? "opacity-60 transition-opacity" : undefined} aria-busy={pending}>
        {data.persons.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <p className="font-medium">{query ? "Sin resultados" : "Aún no hay personas registradas"}</p>
            <p className="text-muted-foreground mt-1 text-sm">
              {query
                ? "Prueba con otro nombre o con el número de documento completo."
                : "Registra la primera persona con el botón “Nueva persona” o desde Registro rápido."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead className="text-right">Expedientes</TableHead>
                  <TableHead className="hidden md:table-cell">Actualizado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.persons.map((person) => (
                  <TableRow key={person.id}>
                    <TableCell>
                      <Link href={`/persons/${person.id}`} className="font-medium underline-offset-4 hover:underline">
                        {person.full_name}
                      </Link>
                      {person.archived ? <Badge variant="outline" className="ml-2">Archivada</Badge> : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="text-muted-foreground text-xs">{document_type_labels[person.document_type]}</span>{" "}
                      <span className="font-mono">{person.masked_document}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{person.case_count}</TableCell>
                    <TableCell className="text-muted-foreground hidden whitespace-nowrap md:table-cell">{format_date_time(person.updated_at)}</TableCell>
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
