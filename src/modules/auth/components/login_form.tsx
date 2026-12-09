"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { auth_client } from "@/lib/auth/auth_client";
import { safe_next_path } from "@/lib/utils/safe_redirect";

const login_schema = z.object({
  email: z.email("Ingresa un correo válido."),
  password: z.string().min(1, "Ingresa tu contraseña."),
});

type Login_Values = z.infer<typeof login_schema>;

export function Login_Form({ allow_sign_up }: { allow_sign_up: boolean }) {
  const router = useRouter();
  const search_params = useSearchParams();
  const [form_error, set_form_error] = useState<string | null>(null);
  const form = useForm<Login_Values>({ resolver: zodResolver(login_schema), defaultValues: { email: "", password: "" } });

  async function on_submit(values: Login_Values) {
    set_form_error(null);
    const { error } = await auth_client.signIn.email({ email: values.email, password: values.password });
    if (error) {
      if (error.status === 429) set_form_error("Demasiados intentos. Espera un minuto e inténtalo de nuevo.");
      else if (error.code === "EMAIL_NOT_VERIFIED") set_form_error("Debes verificar tu correo antes de ingresar. Revisa tu bandeja.");
      else set_form_error("Correo o contraseña incorrectos.");
      return;
    }
    router.replace(safe_next_path(search_params.get("next")));
    router.refresh();
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="bg-card grid gap-4 rounded-xl border p-6 shadow-sm">
      <h1 className="text-lg font-semibold">Iniciar sesión</h1>
      <Form_Field id="email" label="Correo electrónico" error={errors.email?.message} required>
        <Input id="email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} {...form.register("email")} />
      </Form_Field>
      <Form_Field id="password" label="Contraseña" error={errors.password?.message} required>
        <Input id="password" type="password" autoComplete="current-password" aria-invalid={Boolean(errors.password)} {...form.register("password")} />
      </Form_Field>
      {form_error ? <p role="alert" className="text-destructive text-sm">{form_error}</p> : null}
      <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Ingresando…" : "Ingresar"}</Button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link href="/forgot_password" className="text-muted-foreground underline-offset-4 hover:underline">¿Olvidaste tu contraseña?</Link>
        {allow_sign_up ? <Link href="/register" className="underline-offset-4 hover:underline">Crear cuenta</Link> : null}
      </div>
    </form>
  );
}
