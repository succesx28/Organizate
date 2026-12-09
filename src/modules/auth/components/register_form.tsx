"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { register_account } from "@/modules/law_firms/actions/law_firm_actions";
import { register_account_schema } from "@/modules/law_firms/schemas/law_firm_schemas";

type Register_Values = z.input<typeof register_account_schema>;

export function Register_Form() {
  const router = useRouter();
  const [form_error, set_form_error] = useState<string | null>(null);
  const [verification_sent, set_verification_sent] = useState(false);
  const form = useForm<Register_Values>({
    resolver: zodResolver(register_account_schema),
    defaultValues: { name: "", email: "", password: "", law_firm_name: "" },
  });

  async function on_submit(values: Register_Values) {
    set_form_error(null);
    const result = await register_account(values);
    if (!result.ok) {
      set_form_error(result.error);
      for (const [field, messages] of Object.entries(result.field_errors ?? {})) {
        form.setError(field as keyof Register_Values, { message: messages[0] });
      }
      return;
    }
    if (result.data.needs_verification) {
      set_verification_sent(true);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  if (verification_sent) {
    return (
      <div className="bg-card grid gap-3 rounded-xl border p-6 shadow-sm" role="status">
        <h1 className="text-lg font-semibold">Revisa tu correo</h1>
        <p className="text-muted-foreground text-sm">Te enviamos un enlace para verificar tu dirección. Después podrás iniciar sesión.</p>
        <Link href="/login" className="text-sm underline-offset-4 hover:underline">Ir a iniciar sesión</Link>
      </div>
    );
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="bg-card grid gap-4 rounded-xl border p-6 shadow-sm">
      <h1 className="text-lg font-semibold">Crear cuenta</h1>
      <Form_Field id="name" label="Tu nombre" error={errors.name?.message} required>
        <Input id="name" autoComplete="name" {...form.register("name")} />
      </Form_Field>
      <Form_Field id="email" label="Correo electrónico" error={errors.email?.message} required>
        <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
      </Form_Field>
      <Form_Field id="password" label="Contraseña" error={errors.password?.message} help="Mínimo 10 caracteres." required>
        <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} />
      </Form_Field>
      <Form_Field id="law_firm_name" label="Nombre del estudio jurídico" error={errors.law_firm_name?.message} required>
        <Input id="law_firm_name" autoComplete="organization" {...form.register("law_firm_name")} />
      </Form_Field>
      {form_error ? <p role="alert" className="text-destructive text-sm">{form_error}</p> : null}
      <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creando…" : "Crear cuenta"}</Button>
      <p className="text-muted-foreground text-sm">
        ¿Ya tienes cuenta? <Link href="/login" className="text-foreground underline-offset-4 hover:underline">Inicia sesión</Link>
      </p>
    </form>
  );
}
