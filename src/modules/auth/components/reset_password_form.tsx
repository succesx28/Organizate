"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { auth_client } from "@/lib/auth/auth_client";
import { password_schema } from "@/modules/law_firms/schemas/law_firm_schemas";

const schema = z
  .object({ password: password_schema, confirm_password: z.string() })
  .refine((values) => values.password === values.confirm_password, {
    path: ["confirm_password"],
    message: "Las contraseñas no coinciden.",
  });

export function Reset_Password_Form() {
  const search_params = useSearchParams();
  const token = search_params.get("token");
  const invalid_link = !token || search_params.get("error") !== null;
  const [done, set_done] = useState(false);
  const [form_error, set_form_error] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { password: "", confirm_password: "" } });

  async function on_submit(values: z.infer<typeof schema>) {
    set_form_error(null);
    const { error } = await auth_client.resetPassword({ newPassword: values.password, token: token ?? "" });
    if (error) {
      set_form_error(error.status === 429 ? "Demasiados intentos. Espera unos minutos." : "El enlace no es válido o ya venció. Solicita uno nuevo.");
      return;
    }
    set_done(true);
  }

  if (invalid_link) {
    return (
      <div className="bg-card grid gap-3 rounded-xl border p-6 shadow-sm" role="alert">
        <h1 className="text-lg font-semibold">Enlace no válido</h1>
        <p className="text-muted-foreground text-sm">El enlace está incompleto, ya se usó o venció.</p>
        <Link href="/forgot_password" className="text-sm underline-offset-4 hover:underline">Solicitar un enlace nuevo</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="bg-card grid gap-3 rounded-xl border p-6 shadow-sm" role="status">
        <h1 className="text-lg font-semibold">Contraseña actualizada</h1>
        <p className="text-muted-foreground text-sm">Por seguridad se cerraron tus sesiones anteriores.</p>
        <Link href="/login" className="text-sm underline-offset-4 hover:underline">Iniciar sesión</Link>
      </div>
    );
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(on_submit)} noValidate className="bg-card grid gap-4 rounded-xl border p-6 shadow-sm">
      <h1 className="text-lg font-semibold">Definir contraseña</h1>
      <Form_Field id="password" label="Nueva contraseña" error={errors.password?.message} help="Mínimo 10 caracteres." required>
        <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} />
      </Form_Field>
      <Form_Field id="confirm_password" label="Repite la contraseña" error={errors.confirm_password?.message} required>
        <Input id="confirm_password" type="password" autoComplete="new-password" {...form.register("confirm_password")} />
      </Form_Field>
      {form_error ? <p role="alert" className="text-destructive text-sm">{form_error}</p> : null}
      <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Guardando…" : "Guardar contraseña"}</Button>
    </form>
  );
}
