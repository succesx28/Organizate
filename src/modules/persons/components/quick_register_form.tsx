"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useDebounced_Value } from "@/components/shared/use_debounced_value";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { search_cases } from "@/modules/cases/actions/case_actions";
import { type Participant_Role, participant_role_labels, participant_roles } from "@/modules/participants/schemas/participant_schemas";
import { quick_register_person } from "@/modules/persons/actions/person_actions";
import { Duplicate_Warning } from "@/modules/persons/components/duplicate_warning";
import { Person_Create_Fields } from "@/modules/persons/components/person_create_fields";
import { empty_person_form } from "@/modules/persons/components/person_create_form";
import { useDuplicate_Check } from "@/modules/persons/components/use_duplicate_check";
import { type Create_Person_Form, type Create_Person_Input, create_person_schema } from "@/modules/persons/schemas/person_schemas";

type Case_Option = { id: string; case_number: string; subject: string | null };

function Case_Picker(props: { value: Case_Option | null; on_change: (value: Case_Option | null) => void }) {
  const [query, set_query] = useState("");
  const [results, set_results] = useState<Case_Option[]>([]);
  const [pending, start_transition] = useTransition();
  const debounced = useDebounced_Value(query, 350);
  const visible_results = debounced.trim().length >= 2 ? results : [];

  useEffect(() => {
    if (debounced.trim().length < 2) return;
    start_transition(async () => {
      const result = await search_cases({ query: debounced, status: "open", page: 1 });
      if (result.ok) set_results(result.data.cases.slice(0, 6));
    });
  }, [debounced]);

  if (props.value) {
    return (
      <div className="flex items-center justify-between rounded-lg border p-3 text-sm">
        <span><span className="font-mono font-medium">{props.value.case_number}</span>{props.value.subject ? ` · ${props.value.subject}` : ""}</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => props.on_change(null)}>Quitar</Button>
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      <Input
        type="search"
        aria-label="Buscar expediente"
        placeholder="Número de expediente o materia (opcional)"
        value={query}
        autoComplete="off"
        onChange={(event) => set_query(event.target.value)}
      />
      {visible_results.length ? (
        <ul className="grid gap-1 rounded-lg border p-1" aria-busy={pending}>
          {visible_results.map((item) => (
            <li key={item.id}>
              <button type="button" className="hover:bg-accent w-full rounded-md px-3 py-2 text-left text-sm" onClick={() => props.on_change(item)}>
                <span className="font-mono">{item.case_number}</span>{item.subject ? ` · ${item.subject}` : ""}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Quick_Register_Form(props: { initial_case: Case_Option | null; can_link: boolean }) {
  const router = useRouter();
  const [linked_case, set_linked_case] = useState<Case_Option | null>(props.initial_case);
  const [role, set_role] = useState<Participant_Role>("plaintiff");
  const [form_error, set_form_error] = useState<string | null>(null);
  const form = useForm<Create_Person_Form, unknown, Create_Person_Input>({ resolver: zodResolver(create_person_schema), defaultValues: empty_person_form });
  const { candidates, run_check } = useDuplicate_Check(form);
  const blocked = candidates.some((candidate) => candidate.reason === "same_document");

  async function on_submit() {
    set_form_error(null);
    const result = await quick_register_person({
      person: form.getValues(),
      link: linked_case ? { case_id: linked_case.id, role } : null,
    });
    if (!result.ok) {
      set_form_error(result.error);
      for (const [field, messages] of Object.entries(result.field_errors ?? {})) {
        form.setError(field.replace(/^person\./, "") as keyof Create_Person_Form, { message: messages[0] });
      }
      return;
    }
    toast.success(linked_case ? "Persona registrada y asociada al expediente." : "Persona registrada.");
    router.push(linked_case ? `/cases/${linked_case.id}` : `/persons/${result.data.person_id}`);
  }

  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="bg-card grid gap-6 rounded-xl border p-4 shadow-sm md:p-6">
      <Person_Create_Fields form={form} on_identity_blur={run_check} compact />
      <Duplicate_Warning candidates={candidates} />

      {props.can_link ? (
        <fieldset className="grid gap-3">
          <legend className="mb-2 text-sm font-semibold">Asociar a un expediente (opcional)</legend>
          <Case_Picker value={linked_case} on_change={set_linked_case} />
          {linked_case ? (
            <div className="grid max-w-xs gap-1.5">
              <Label htmlFor="quick_role">Rol procesal</Label>
              <Select value={role} onValueChange={(value) => set_role(value as Participant_Role)}>
                <SelectTrigger id="quick_role" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {participant_roles.map((value) => <SelectItem key={value} value={value}>{participant_role_labels[value]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </fieldset>
      ) : null}

      {form_error ? <p role="alert" className="text-destructive text-sm">{form_error}</p> : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={form.formState.isSubmitting || blocked}>
          {form.formState.isSubmitting ? "Guardando…" : "Guardar"}
        </Button>
        <Button asChild variant="ghost"><Link href="/persons/new">Usar formulario completo</Link></Button>
      </div>
    </form>
  );
}
