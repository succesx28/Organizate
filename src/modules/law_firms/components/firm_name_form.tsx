"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { update_law_firm } from "@/modules/law_firms/actions/law_firm_actions";
import { update_law_firm_schema } from "@/modules/law_firms/schemas/law_firm_schemas";

type Values = z.input<typeof update_law_firm_schema>;

export function Firm_Name_Form({ name }: { name: string }) {
  const router = useRouter();
  const form = useForm<Values>({ resolver: zodResolver(update_law_firm_schema), defaultValues: { name } });

  async function on_submit(values: Values) {
    const result = await update_law_firm(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Datos del estudio actualizados.");
    router.refresh();
  }

  const { errors, isSubmitting, isDirty } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="flex flex-wrap items-end gap-3">
      <div className="min-w-64 flex-1">
        <Form_Field id="firm_name" label="Nombre del estudio" error={errors.name?.message} required>
          <Input id="firm_name" {...form.register("name")} />
        </Form_Field>
      </div>
      <Button type="submit" disabled={isSubmitting || !isDirty}>{isSubmitting ? "Guardando…" : "Guardar"}</Button>
    </form>
  );
}
