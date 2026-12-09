"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { auth_client } from "@/lib/auth/auth_client";

const schema = z.object({ email: z.email("Ingresa un correo válido.") });

export function Forgot_Password_Form() {
  const [sent, set_sent] = useState(false);
  const [rate_limited, set_rate_limited] = useState(false);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  async function on_submit(values: z.infer<typeof schema>) {
    const { error } = await auth_client.requestPasswordReset({ email: values.email, redirectTo: "/reset_password" });
    if (error?.status === 429) {
      set_rate_limited(true);
      return;
    }
    // Same answer whether or not the account exists.
    set_sent(true);
  }

  if (sent) {
    return (
      <div className="bg-card grid gap-3 rounded-xl border p-6 shadow-sm" role="status">
        <h1 className="text-lg font-semibold">Revisa tu correo</h1>
        <p className="text-muted-foreground text-sm">
          Si existe una cuenta con ese correo, recibirás un enlace para restablecer la contraseña. El enlace vence en 1 hora.
        </p>
        <Link href="/login" className="text-sm underline-offset-4 hover:underline">Volver a iniciar sesión</Link>
      </div>
    );
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="bg-card grid gap-4 rounded-xl border p-6 shadow-sm">
      <h1 className="text-lg font-semibold">Recuperar contraseña</h1>
      <Form_Field id="email" label="Correo electrónico" error={errors.email?.message} required>
        <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
      </Form_Field>
      {rate_limited ? <p role="alert" className="text-destructive text-sm">Demasiadas solicitudes. Espera unos minutos.</p> : null}
      <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Enviando…" : "Enviar enlace"}</Button>
      <Link href="/login" className="text-muted-foreground text-sm underline-offset-4 hover:underline">Volver a iniciar sesión</Link>
    </form>
  );
}
