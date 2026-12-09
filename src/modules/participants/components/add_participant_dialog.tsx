"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useDebounced_Value } from "@/components/shared/use_debounced_value";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { add_participant } from "@/modules/participants/actions/participant_actions";
import { type Participant_Role, participant_role_labels, participant_roles } from "@/modules/participants/schemas/participant_schemas";
import { search_persons } from "@/modules/persons/actions/person_actions";
import type { Person_Summary } from "@/modules/persons/services/person_service";

export function Add_Participant_Dialog({ case_id }: { case_id: string }) {
  const router = useRouter();
  const [open, set_open] = useState(false);
  const [query, set_query] = useState("");
  const [results, set_results] = useState<Person_Summary[]>([]);
  const [selected, set_selected] = useState<Person_Summary | null>(null);
  const [role, set_role] = useState<Participant_Role>("plaintiff");
  const [notes, set_notes] = useState("");
  const [error, set_error] = useState<string | null>(null);
  const [searching, start_search] = useTransition();
  const [saving, start_save] = useTransition();
  const debounced = useDebounced_Value(query, 350);
  const visible_results = debounced.trim().length >= 2 ? results : [];

  useEffect(() => {
    if (debounced.trim().length < 2) return;
    start_search(async () => {
      const result = await search_persons({ query: debounced, status: "active", page: 1 });
      if (result.ok) set_results(result.data.persons.slice(0, 8));
      else set_error(result.error);
    });
  }, [debounced]);

  function reset() {
    set_query("");
    set_results([]);
    set_selected(null);
    set_role("plaintiff");
    set_notes("");
    set_error(null);
  }

  function save() {
    if (!selected) return;
    start_save(async () => {
      const result = await add_participant({ case_id, person_id: selected.id, role, notes });
      if (!result.ok) {
        set_error(result.field_errors?.role?.[0] ?? result.error);
        return;
      }
      toast.success("Participante asociado.");
      set_open(false);
      reset();
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(value) => { set_open(value); if (!value) reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm"><UserPlus className="size-4" aria-hidden="true" /> Asociar persona</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Asociar persona al expediente</DialogTitle>
          <DialogDescription>Busca por nombre o por número de documento completo.</DialogDescription>
        </DialogHeader>

        {selected ? (
          <div className="grid gap-4">
            <div className="flex items-center justify-between rounded-lg border p-3 text-sm">
              <span><span className="font-medium">{selected.full_name}</span> <span className="font-mono">{selected.masked_document}</span></span>
              <Button variant="ghost" size="sm" onClick={() => set_selected(null)}>Cambiar</Button>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="participant_role">Rol procesal</Label>
              <Select value={role} onValueChange={(value) => set_role(value as Participant_Role)}>
                <SelectTrigger id="participant_role" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {participant_roles.map((value) => <SelectItem key={value} value={value}>{participant_role_labels[value]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="participant_notes">Notas (opcional)</Label>
              <Input id="participant_notes" maxLength={1000} value={notes} onChange={(event) => set_notes(event.target.value)} />
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <Input
              type="search"
              aria-label="Buscar persona"
              placeholder="Nombre o número de documento"
              value={query}
              autoComplete="off"
              autoFocus
              onChange={(event) => set_query(event.target.value)}
            />
            <ul className="grid max-h-64 gap-1 overflow-y-auto" aria-busy={searching}>
              {visible_results.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    className="hover:bg-accent focus-visible:ring-ring w-full rounded-md px-3 py-2 text-left text-sm focus-visible:ring-2 focus-visible:outline-none"
                    onClick={() => set_selected(person)}
                  >
                    <span className="font-medium">{person.full_name}</span> <span className="text-muted-foreground font-mono">{person.masked_document}</span>
                  </button>
                </li>
              ))}
            </ul>
            {debounced.trim().length >= 2 && !searching && visible_results.length === 0 ? (
              <p className="text-muted-foreground text-sm">No se encontró ninguna persona.</p>
            ) : null}
            <p className="text-sm">
              ¿No está registrada?{" "}
              <Link href={`/quick_register?case_id=${case_id}`} className="font-medium underline underline-offset-4">Regístrala y asóciala</Link>
            </p>
          </div>
        )}

        {error ? <p role="alert" className="text-destructive text-sm">{error}</p> : null}
        <DialogFooter>
          <Button onClick={save} disabled={!selected || saving}>{saving ? "Guardando…" : "Asociar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
