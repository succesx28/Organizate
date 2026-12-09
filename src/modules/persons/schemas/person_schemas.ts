import { z } from "zod";
import { normalize_document_number } from "@/lib/encryption/lookup_hash";

export const document_types = ["dni", "ce", "passport", "other"] as const;
export type Document_Type = (typeof document_types)[number];

export const document_type_labels: Record<Document_Type, string> = {
  dni: "DNI",
  ce: "Carné de extranjería",
  passport: "Pasaporte",
  other: "Otro documento",
};

/** Format rules per document type, applied to the normalized number. */
const document_number_rules: Record<Document_Type, { pattern: RegExp; message: string }> = {
  dni: { pattern: /^\d{8}$/, message: "El DNI debe tener 8 dígitos." },
  ce: { pattern: /^[A-Z0-9]{9,12}$/, message: "El carné de extranjería debe tener entre 9 y 12 caracteres alfanuméricos." },
  passport: { pattern: /^[A-Z0-9]{4,20}$/, message: "El pasaporte debe tener entre 4 y 20 caracteres alfanuméricos." },
  other: { pattern: /^[A-Z0-9]{4,20}$/, message: "El documento debe tener entre 4 y 20 caracteres alfanuméricos." },
};

export function validate_document_number(document_type: Document_Type, value: string): string | null {
  const rule = document_number_rules[document_type];
  return rule.pattern.test(normalize_document_number(value)) ? null : rule.message;
}

const name_field = (label: string) =>
  z.string().trim().min(1, `${label} es obligatorio.`).max(120, `${label}: máximo 120 caracteres.`);

const optional_text = (max: number, label: string) =>
  z.string().trim().max(max, `${label}: máximo ${max} caracteres.`).optional().transform((value) => value || null);

const iso_date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Usa el formato AAAA-MM-DD.")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Fecha inválida.");

const past_date = (label: string) =>
  iso_date.refine((value) => value <= new Date().toISOString().slice(0, 10), `${label} no puede ser futura.`);

/** Optional protected fields: empty string → null. */
export const protected_optional_fields = {
  birth_date: past_date("La fecha de nacimiento").or(z.literal("")).optional().transform((value) => value || null),
  document_issue_date: past_date("La fecha de emisión").or(z.literal("")).optional().transform((value) => value || null),
  address: optional_text(300, "Dirección"),
  phone: z
    .string()
    .trim()
    .max(30, "Teléfono: máximo 30 caracteres.")
    .regex(/^[+\d\s()-]*$/, "El teléfono solo puede tener números, espacios, +, ( ) y -.")
    .optional()
    .transform((value) => value || null),
  email: z.email("Correo inválido.").max(254).or(z.literal("")).optional().transform((value) => value || null),
};

const person_base = z.object({
  first_name: name_field("Nombres"),
  last_name: name_field("Apellido paterno"),
  second_last_name: optional_text(120, "Apellido materno"),
  document_type: z.enum(document_types),
  document_number: z.string().trim().min(1, "El número de documento es obligatorio.").max(30),
  notes: optional_text(5000, "Observaciones"),
  ...protected_optional_fields,
});

function refine_document(value: { document_type: Document_Type; document_number: string }, context: z.RefinementCtx) {
  const problem = validate_document_number(value.document_type, value.document_number);
  if (problem) context.addIssue({ code: "custom", path: ["document_number"], message: problem });
}

export const create_person_schema = person_base.superRefine(refine_document);
export type Create_Person_Input = z.output<typeof create_person_schema>;
export type Create_Person_Form = z.input<typeof create_person_schema>;

export const protected_field_names = ["birth_date", "document_issue_date", "address", "phone", "email"] as const;
export type Protected_Optional_Field = (typeof protected_field_names)[number];

/**
 * Update payload. Protected fields are never pre-filled (they would have to
 * be decrypted): only fields listed in `protected_changes` are modified, and
 * `null` clears them. The document is changed only with explicit confirmation.
 */
export const update_person_schema = z
  .object({
    person_id: z.uuid(),
    first_name: name_field("Nombres"),
    last_name: name_field("Apellido paterno"),
    second_last_name: optional_text(120, "Apellido materno"),
    notes: optional_text(5000, "Observaciones"),
    new_document: z
      .object({ document_type: z.enum(document_types), document_number: z.string().trim().min(1).max(30) })
      .nullable()
      .optional(),
    confirm_identity_change: z.boolean().optional(),
    protected_changes: z
      .object({
        birth_date: protected_optional_fields.birth_date.nullable(),
        document_issue_date: protected_optional_fields.document_issue_date.nullable(),
        address: protected_optional_fields.address.nullable(),
        phone: protected_optional_fields.phone.nullable(),
        email: protected_optional_fields.email.nullable(),
      })
      .partial()
      .default({}),
  })
  .superRefine((value, context) => {
    if (value.new_document) {
      const problem = validate_document_number(value.new_document.document_type, value.new_document.document_number);
      if (problem) context.addIssue({ code: "custom", path: ["new_document", "document_number"], message: problem });
    }
  });
export type Update_Person_Input = z.output<typeof update_person_schema>;

export const person_list_schema = z.object({
  query: z.string().trim().max(100).default(""),
  status: z.enum(["active", "archived", "all"]).default("active"),
  tag_id: z.uuid().optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type Person_List_Input = z.input<typeof person_list_schema>;

export const duplicate_check_schema = z.object({
  document_type: z.enum(document_types),
  document_number: z.string().trim().max(30).default(""),
  first_name: z.string().trim().max(120).default(""),
  last_name: z.string().trim().max(120).default(""),
  second_last_name: z.string().trim().max(120).optional(),
  exclude_person_id: z.uuid().optional(),
});

export const revealable_fields = ["document_number", ...protected_field_names] as const;
export type Revealable_Field = (typeof revealable_fields)[number];

export const revealable_field_labels: Record<Revealable_Field, string> = {
  document_number: "Número de documento",
  birth_date: "Fecha de nacimiento",
  document_issue_date: "Fecha de emisión del documento",
  address: "Dirección",
  phone: "Teléfono",
  email: "Correo electrónico",
};

export const reveal_field_schema = z.object({ person_id: z.uuid(), field: z.enum(revealable_fields) });
export const person_id_schema = z.object({ person_id: z.uuid() });
