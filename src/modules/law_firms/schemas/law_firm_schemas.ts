import { z } from "zod";
import { member_roles } from "@/lib/auth/permissions";

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label}: mínimo ${min} caracteres.`)
    .max(max, `${label}: máximo ${max} caracteres.`);

export const law_firm_name_schema = trimmed(2, 160, "Nombre del estudio");

export const password_schema = z
  .string()
  .min(10, "La contraseña debe tener al menos 10 caracteres.")
  .max(128, "La contraseña no puede superar 128 caracteres.");

export const register_account_schema = z.object({
  name: trimmed(2, 120, "Nombre"),
  email: z.email("Correo electrónico inválido.").max(254).transform((value) => value.toLowerCase()),
  password: password_schema,
  law_firm_name: law_firm_name_schema,
});

export const create_law_firm_schema = z.object({ law_firm_name: law_firm_name_schema });

export const switch_law_firm_schema = z.object({ law_firm_id: z.uuid() });

export const member_role_schema = z.enum(member_roles);

export const add_member_schema = z.object({
  name: trimmed(2, 120, "Nombre"),
  email: z.email("Correo electrónico inválido.").max(254).transform((value) => value.toLowerCase()),
  role: member_role_schema,
});

export const change_member_role_schema = z.object({ member_id: z.uuid(), role: member_role_schema });

export const set_member_status_schema = z.object({ member_id: z.uuid(), status: z.enum(["active", "disabled"]) });

export const set_member_override_schema = z.object({
  member_id: z.uuid(),
  permission: z.string().max(64),
  state: z.enum(["grant", "revoke", "default"]),
});

export const update_law_firm_schema = z.object({ name: law_firm_name_schema });

export type Register_Account_Input = z.input<typeof register_account_schema>;
export type Add_Member_Input = z.input<typeof add_member_schema>;
