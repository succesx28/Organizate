"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { auth_client } from "@/lib/auth/auth_client";
import { password_schema } from "@/modules/law_firms/schemas/law_firm_schemas";

const change_password_schema = z
  .object({ current_password: z.string().min(1, "Ingresa tu contraseña actual."), new_password: password_schema, confirm_password: z.string() })
  .refine((values) => values.new_password === values.confirm_password, { path: ["confirm_password"], message: "Las contraseñas no coinciden." });

type Values = z.infer<typeof change_password_schema>;

export function Account_Security() {
  const [revoking, set_revoking] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(change_password_schema),
    defaultValues: { current_password: "", new_password: "", confirm_password: "" },
  });

  async function on_change_password(values: Values) {
    const { error } = await auth_client.changePassword({
      currentPassword: values.current_password,
      newPassword: values.new_password,
      revokeOtherSessions: true,
    });
    if (error) {
      toast.error(error.status === 429 ? "Demasiados intentos. Espera unos minutos." : "No se pudo cambiar la contraseña. Verifica la contraseña actual.");
      return;
    }
    form.reset();
    toast.success("Contraseña actualizada. Se cerraron tus otras sesiones.");
  }

  async function on_revoke_other_sessions() {
    set_revoking(true);
    const { error } = await auth_client.revokeOtherSessions();
    set_revoking(false);
    if (error) toast.error("No se pudieron cerrar las sesiones.");
    else toast.success("Se cerraron tus sesiones en otros dispositivos.");
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={form.handleSubmit(on_change_password)} noValidate className="grid gap-3">
        <h3 className="text-sm font-semibold">Cambiar contraseña</h3>
        <Form_Field id="current_password" label="Contraseña actual" error={errors.current_password?.message} required>
          <Input id="current_password" type="password" autoComplete="current-password" {...form.register("current_password")} />
        </Form_Field>
        <Form_Field id="new_password" label="Nueva contraseña" error={errors.new_password?.message} help="Mínimo 10 caracteres." required>
          <Input id="new_password" type="password" autoComplete="new-password" {...form.register("new_password")} />
        </Form_Field>
        <Form_Field id="confirm_password" label="Repite la nueva contraseña" error={errors.confirm_password?.message} required>
          <Input id="confirm_password" type="password" autoComplete="new-password" {...form.register("confirm_password")} />
        </Form_Field>
        <Button type="submit" disabled={isSubmitting} className="justify-self-start">{isSubmitting ? "Guardando…" : "Cambiar contraseña"}</Button>
      </form>
      <div className="grid content-start gap-3">
        <h3 className="text-sm font-semibold">Sesiones</h3>
        <p className="text-muted-foreground text-sm">Cierra la sesión en todos los demás navegadores y dispositivos. Esta sesión seguirá activa.</p>
        <Button type="button" variant="outline" onClick={on_revoke_other_sessions} disabled={revoking} className="justify-self-start">
          {revoking ? "Cerrando…" : "Cerrar mis otras sesiones"}
        </Button>
      </div>
    </div>
  );
}
