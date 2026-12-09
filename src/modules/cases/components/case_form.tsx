"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { check_case_number, create_case, update_case } from "@/modules/cases/actions/case_actions";
import {
  type Case_Fields_Form,
  type Case_Fields_Input,
  case_context_max_length,
  case_fields_schema,
  case_status_labels,
  case_statuses,
} from "@/modules/cases/schemas/case_schemas";
import type { Case_Summary } from "@/modules/cases/services/case_service";

export const empty_case_form: Case_Fields_Form = {
  case_number: "",
  judicial_district: "",
  court: "",
  specialty: "",
  subject: "",
  status: "active",
  description: "",
  context: "",
  started_on: "",
};

export function Case_Form(props: { case_id?: string; defaults?: Case_Fields_Form }) {
  const router = useRouter();
  const editing = Boolean(props.case_id);
  const [form_error, set_form_error] = useState<string | null>(null);
  const [same_number, set_same_number] = useState<Case_Summary[]>([]);
  const form = useForm<Case_Fields_Form, unknown, Case_Fields_Input>({
    resolver: zodResolver(case_fields_schema),
    defaultValues: props.defaults ?? empty_case_form,
  });
  const { errors, isSubmitting } = form.formState;
  const context_length = (useWatch({ control: form.control, name: "context" }) ?? "").length;

  async function check_number() {
    const case_number = form.getValues("case_number");
    if (!case_number || case_number.trim().length < 3) return set_same_number([]);
    const result = await check_case_number({ case_number, exclude_case_id: props.case_id });
    if (result.ok) set_same_number(result.data);
  }

  async function on_submit() {
    set_form_error(null);
    const values = form.getValues();
    const result = props.case_id ? await update_case({ ...values, case_id: props.case_id }) : await create_case(values);
    if (!result.ok) {
      set_form_error(result.error);
      for (const [field, messages] of Object.entries(result.field_errors ?? {})) {
        form.setError(field as keyof Case_Fields_Form, { message: messages[0] });
      }
      return;
    }
    toast.success(editing ? "Expediente actualizado." : "Expediente registrado.");
    const target = props.case_id ?? (result.data as { case_id: string }).case_id;
    router.push(`/cases/${target}`);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="bg-card grid gap-6 rounded-xl border p-4 shadow-sm md:p-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Form_Field id="case_number" label="Número de expediente" error={errors.case_number?.message} required>
          <Input id="case_number" autoComplete="off" spellCheck={false} className="font-mono" {...form.register("case_number", { onBlur: check_number })} />
        </Form_Field>
        <Form_Field id="status" label="Estado" error={errors.status?.message} required>
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="status" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {case_statuses.map((value) => <SelectItem key={value} value={value}>{case_status_labels[value]}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          />
        </Form_Field>
        <Form_Field id="started_on" label="Fecha de inicio" error={errors.started_on?.message}>
          <Input id="started_on" type="date" {...form.register("started_on")} />
        </Form_Field>
      </div>

      {same_number.length ? (
        <div role="status" className="rounded-lg border border-amber-500/50 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
          <p className="flex items-center gap-2 font-medium"><TriangleAlert className="size-4" aria-hidden="true" /> Ya hay un expediente con este número</p>
          <p className="mt-1">Puede ser correcto (otro juzgado), pero revisa que no sea un duplicado:</p>
          <ul className="mt-2 grid gap-1">
            {same_number.map((item) => (
              <li key={item.id}>
                <Link href={`/cases/${item.id}`} target="_blank" className="font-mono underline underline-offset-4">{item.case_number}</Link>
                {item.court ? ` · ${item.court}` : ""}{item.subject ? ` · ${item.subject}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Form_Field id="judicial_district" label="Distrito judicial" error={errors.judicial_district?.message}>
          <Input id="judicial_district" {...form.register("judicial_district")} />
        </Form_Field>
        <Form_Field id="court" label="Juzgado o fiscalía" error={errors.court?.message}>
          <Input id="court" {...form.register("court")} />
        </Form_Field>
        <Form_Field id="specialty" label="Especialidad" error={errors.specialty?.message}>
          <Input id="specialty" placeholder="Civil, penal, laboral…" {...form.register("specialty")} />
        </Form_Field>
        <Form_Field id="subject" label="Materia" error={errors.subject?.message}>
          <Input id="subject" {...form.register("subject")} />
        </Form_Field>
      </div>

      <Form_Field id="description" label="Descripción breve" error={errors.description?.message}>
        <Input id="description" maxLength={500} {...form.register("description")} />
      </Form_Field>

      <Form_Field
        id="context"
        label="Contexto del caso"
        error={errors.context?.message}
        help={`Resumen de los hechos y la estrategia. ${context_length.toLocaleString("es-PE")}/${case_context_max_length.toLocaleString("es-PE")} caracteres.`}
      >
        <Textarea id="context" rows={8} maxLength={case_context_max_length} {...form.register("context")} />
      </Form_Field>

      {form_error ? <p role="alert" className="text-destructive text-sm">{form_error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Guardando…" : editing ? "Guardar cambios" : "Registrar expediente"}</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancelar</Button>
      </div>
    </form>
  );
}
