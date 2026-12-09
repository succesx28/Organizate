"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { create_person } from "@/modules/persons/actions/person_actions";
import { Duplicate_Warning } from "@/modules/persons/components/duplicate_warning";
import { Person_Create_Fields } from "@/modules/persons/components/person_create_fields";
import { useDuplicate_Check } from "@/modules/persons/components/use_duplicate_check";
import { type Create_Person_Form, type Create_Person_Input, create_person_schema } from "@/modules/persons/schemas/person_schemas";

export const empty_person_form: Create_Person_Form = {
  first_name: "",
  last_name: "",
  second_last_name: "",
  document_type: "dni",
  document_number: "",
  birth_date: "",
  document_issue_date: "",
  address: "",
  phone: "",
  email: "",
  notes: "",
};

export function Person_Create_Form() {
  const router = useRouter();
  const [form_error, set_form_error] = useState<string | null>(null);
  const form = useForm<Create_Person_Form, unknown, Create_Person_Input>({ resolver: zodResolver(create_person_schema), defaultValues: empty_person_form });
  const { candidates, run_check } = useDuplicate_Check(form);
  const blocked = candidates.some((candidate) => candidate.reason === "same_document");

  async function on_submit() {
    set_form_error(null);
    // Raw values: the server validates and transforms them again.
    const result = await create_person(form.getValues());
    if (!result.ok) {
      set_form_error(result.error);
      for (const [field, messages] of Object.entries(result.field_errors ?? {})) {
        form.setError(field as keyof Create_Person_Form, { message: messages[0] });
      }
      return;
    }
    toast.success("Persona registrada.");
    router.push(`/persons/${result.data.person_id}`);
  }

  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="bg-card grid gap-6 rounded-xl border p-4 shadow-sm md:p-6">
      <Person_Create_Fields form={form} on_identity_blur={run_check} />
      <Duplicate_Warning candidates={candidates} />
      {form_error ? <p role="alert" className="text-destructive text-sm">{form_error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={form.formState.isSubmitting || blocked}>
          {form.formState.isSubmitting ? "Guardando…" : "Guardar persona"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancelar</Button>
      </div>
    </form>
  );
}
