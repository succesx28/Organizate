"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { role_labels } from "@/lib/auth/labels";
import { member_roles } from "@/lib/auth/permissions";
import { add_member } from "@/modules/law_firms/actions/law_firm_actions";
import { add_member_schema } from "@/modules/law_firms/schemas/law_firm_schemas";

type Values = z.input<typeof add_member_schema>;

export function Add_Member_Form() {
  const router = useRouter();
  const form = useForm<Values>({ resolver: zodResolver(add_member_schema), defaultValues: { name: "", email: "", role: "assistant" } });

  async function on_submit(values: Values) {
    const result = await add_member(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      result.data.needs_password
        ? "Miembro agregado. Se envió un correo para que defina su contraseña."
        : "Miembro agregado. Ya puede ingresar con su cuenta existente.",
    );
    form.reset();
    router.refresh();
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="grid gap-3 md:grid-cols-[1fr_1fr_12rem_auto] md:items-end">
      <Form_Field id="member_name" label="Nombre" error={errors.name?.message} required>
        <Input id="member_name" {...form.register("name")} />
      </Form_Field>
      <Form_Field id="member_email" label="Correo" error={errors.email?.message} required>
        <Input id="member_email" type="email" {...form.register("email")} />
      </Form_Field>
      <Form_Field id="member_role" label="Rol" error={errors.role?.message} required>
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="member_role" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {member_roles.map((role) => <SelectItem key={role} value={role}>{role_labels[role]}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        />
      </Form_Field>
      <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Agregando…" : "Agregar miembro"}</Button>
    </form>
  );
}
