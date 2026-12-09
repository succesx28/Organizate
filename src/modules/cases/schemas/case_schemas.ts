import { z } from "zod";

export const case_statuses = ["active", "monitoring", "suspended", "concluded", "archived"] as const;
export type Case_Status = (typeof case_statuses)[number];

export const case_status_labels: Record<Case_Status, string> = {
  active: "Activo",
  monitoring: "En seguimiento",
  suspended: "Suspendido",
  concluded: "Concluido",
  archived: "Archivado",
};

export const case_context_max_length = 10_000;

const optional_text = (max: number, label: string) =>
  z.string().trim().max(max, `${label}: máximo ${max} caracteres.`).optional().transform((value) => value || null);

export const case_fields_schema = z.object({
  case_number: z
    .string()
    .trim()
    .min(3, "El número de expediente es obligatorio.")
    .max(80, "Número de expediente: máximo 80 caracteres."),
  judicial_district: optional_text(120, "Distrito judicial"),
  court: optional_text(200, "Juzgado o fiscalía"),
  specialty: optional_text(120, "Especialidad"),
  subject: optional_text(200, "Materia"),
  status: z.enum(case_statuses).default("active"),
  description: optional_text(500, "Descripción breve"),
  context: optional_text(case_context_max_length, "Contexto"),
  started_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Usa el formato AAAA-MM-DD.")
    .or(z.literal(""))
    .optional()
    .transform((value) => value || null),
});
export type Case_Fields_Form = z.input<typeof case_fields_schema>;
export type Case_Fields_Input = z.output<typeof case_fields_schema>;

export const update_case_schema = case_fields_schema.extend({ case_id: z.uuid() });

export const case_list_schema = z.object({
  query: z.string().trim().max(100).default(""),
  status: z.enum([...case_statuses, "open", "all"]).default("open"),
  tag_id: z.uuid().optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type Case_List_Input = z.input<typeof case_list_schema>;

export const case_number_check_schema = z.object({
  case_number: z.string().trim().max(80),
  exclude_case_id: z.uuid().optional(),
});

export const case_id_schema = z.object({ case_id: z.uuid() });
