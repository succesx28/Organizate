"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { create_first_law_firm } from "@/modules/law_firms/actions/law_firm_actions";
import { create_law_firm_schema } from "@/modules/law_firms/schemas/law_firm_schemas";

type Values = z.input<typeof create_law_firm_schema>;

export function Onboarding_Form() {
  const router = useRouter();
  const [form_error, set_form_error] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(create_law_firm_schema), defaultValues: { law_firm_name: "" } });

  async function on_submit(values: Values) {
    const result = await create_first_law_firm(values);
    if (!result.ok) {
      set_form_error(result.error);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="bg-card grid gap-4 rounded-xl border p-6 shadow-sm">
      <h1 className="text-lg font-semibold">Crea tu estudio jurídico</h1>
      <p className="text-muted-foreground text-sm">
        Tu cuenta no pertenece a ningún estudio activo. Crea uno o pide a un administrador que te agregue.
      </p>
      <Form_Field id="law_firm_name" label="Nombre del estudio" error={errors.law_firm_name?.message} required>
        <Input id="law_firm_name" {...form.register("law_firm_name")} />
      </Form_Field>
      {form_error ? <p role="alert" className="text-destructive text-sm">{form_error}</p> : null}
      <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creando…" : "Crear estudio"}</Button>
    </form>
  );
}
