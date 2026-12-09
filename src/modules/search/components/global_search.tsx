"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { useDebounced_Value } from "@/components/shared/use_debounced_value";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Case_Status_Badge } from "@/modules/cases/components/case_status_badge";
import { document_type_labels } from "@/modules/persons/schemas/person_schemas";
import { global_search } from "@/modules/search/actions/search_actions";
import { Highlight } from "@/modules/search/components/highlight";
import type { Search_Group } from "@/modules/search/schemas/search_schemas";
import type { Global_Search_Result } from "@/modules/search/services/search_service";

const matched_labels = { document: "Coincide el documento", name: "Coincide el nombre", tag: "Coincide una etiqueta" } as const;

export function Global_Search() {
  const [query, set_query] = useState("");
  const [result, set_result] = useState<Global_Search_Result | null>(null);
  const [searched_query, set_searched_query] = useState("");
  const [error, set_error] = useState<string | null>(null);
  const [pending, start_transition] = useTransition();
  const [loading_more, start_loading_more] = useTransition();
  const debounced = useDebounced_Value(query.trim(), 400);
  const active = debounced.length >= 2;

  useEffect(() => {
    if (debounced.length < 2) return;
    start_transition(async () => {
      const response = await global_search({ query: debounced });
      if (response.ok) {
        set_result(response.data);
        set_searched_query(debounced);
        set_error(null);
      } else set_error(response.error);
    });
  }, [debounced]);

  function load_more(group: Search_Group) {
    const current = result?.[group];
    if (!result || !current) return;
    start_loading_more(async () => {
      const response = await global_search({ query: searched_query, group, page: current.page + 1 });
      if (!response.ok) return set_error(response.error);
      const next = response.data[group];
      if (!next) return;
      set_result({
        ...result,
        [group]: { ...next, items: [...current.items, ...next.items] },
      } as Global_Search_Result);
    });
  }

  const visible = active ? result : null;
  const empty = visible && (visible.persons?.total ?? 0) === 0 && (visible.cases?.total ?? 0) === 0;

  return (
    <div className="grid gap-6">
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" aria-hidden="true" />
        <Input
          type="search"
          autoFocus
          aria-label="Búsqueda global"
          placeholder="DNI completo, nombre, apellido, número de expediente, materia, contexto o etiqueta"
          className="h-12 pl-10 text-base"
          value={query}
          maxLength={100}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => set_query(event.target.value)}
        />
      </div>
      <p className="text-muted-foreground -mt-4 text-xs">
        Los números de documento se buscan solo por coincidencia exacta. Los resultados nunca muestran el número completo.
      </p>

      {error ? <p role="alert" className="text-destructive text-sm">{error}</p> : null}
      <div aria-live="polite" className="sr-only">
        {visible ? `${visible.persons?.total ?? 0} personas y ${visible.cases?.total ?? 0} expedientes encontrados` : ""}
      </div>

      {!active ? (
        <p className="text-muted-foreground text-sm">Escribe al menos 2 caracteres para buscar.</p>
      ) : empty && !pending ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">Sin resultados para “{searched_query}”</p>
          <p className="text-muted-foreground mt-1 text-sm">Revisa la ortografía o prueba con el número de documento completo.</p>
        </div>
      ) : visible ? (
        <div className={`grid gap-6 lg:grid-cols-2 ${pending ? "opacity-60" : ""}`} aria-busy={pending}>
          {visible.persons ? (
            <section aria-labelledby="persons_results" className="grid content-start gap-3">
              <h2 id="persons_results" className="text-sm font-semibold">Personas <span className="text-muted-foreground font-normal">({visible.persons.total})</span></h2>
              {visible.persons.items.length === 0 ? <p className="text-muted-foreground text-sm">Ninguna persona coincide.</p> : null}
              <ul className="grid gap-2">
                {visible.persons.items.map((person) => (
                  <li key={person.id}>
                    <Link href={`/persons/${person.id}`} className="hover:bg-accent block rounded-lg border p-3 transition-colors">
                      <p className="font-medium"><Highlight text={person.full_name} query={searched_query} /></p>
                      <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span>{document_type_labels[person.document_type]} <span className="font-mono">{person.masked_document}</span></span>
                        <span>· {person.case_count} {person.case_count === 1 ? "expediente" : "expedientes"}</span>
                        <span>· {matched_labels[person.matched_by]}</span>
                        {person.archived ? <Badge variant="outline">Archivada</Badge> : null}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
              {visible.persons.has_more ? (
                <Button variant="outline" size="sm" disabled={loading_more} onClick={() => load_more("persons")}>Más personas</Button>
              ) : null}
            </section>
          ) : null}

          {visible.cases ? (
            <section aria-labelledby="cases_results" className="grid content-start gap-3">
              <h2 id="cases_results" className="text-sm font-semibold">Expedientes <span className="text-muted-foreground font-normal">({visible.cases.total})</span></h2>
              {visible.cases.items.length === 0 ? <p className="text-muted-foreground text-sm">Ningún expediente coincide.</p> : null}
              <ul className="grid gap-2">
                {visible.cases.items.map((legal_case) => (
                  <li key={legal_case.id}>
                    <Link href={`/cases/${legal_case.id}`} className="hover:bg-accent block rounded-lg border p-3 transition-colors">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-medium"><Highlight text={legal_case.case_number} query={searched_query} /></span>
                        <Case_Status_Badge status={legal_case.status} />
                        {legal_case.archived ? <Badge variant="outline">Archivado</Badge> : null}
                      </p>
                      {legal_case.subject || legal_case.court ? (
                        <p className="mt-1 text-sm">
                          <Highlight text={[legal_case.subject, legal_case.court].filter(Boolean).join(" · ")} query={searched_query} />
                        </p>
                      ) : null}
                      {legal_case.snippet ? (
                        <p className="text-muted-foreground mt-1 text-xs"><Highlight text={legal_case.snippet} query={searched_query} /></p>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
              {visible.cases.has_more ? (
                <Button variant="outline" size="sm" disabled={loading_more} onClick={() => load_more("cases")}>Más expedientes</Button>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
