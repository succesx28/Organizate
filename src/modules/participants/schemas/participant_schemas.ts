import { z } from "zod";

export const participant_roles = [
  "plaintiff",
  "defendant",
  "complainant",
  "reported_party",
  "aggrieved",
  "investigated",
  "charged",
  "accused",
  "third_party",
  "representative",
  "other",
] as const;
export type Participant_Role = (typeof participant_roles)[number];

export const participant_role_labels: Record<Participant_Role, string> = {
  plaintiff: "Demandante",
  defendant: "Demandado",
  complainant: "Denunciante",
  reported_party: "Denunciado",
  aggrieved: "Agraviado",
  investigated: "Investigado",
  charged: "Imputado",
  accused: "Acusado",
  third_party: "Tercero",
  representative: "Representante",
  other: "Otro",
};

const notes = z.string().trim().max(1000, "Notas: máximo 1000 caracteres.").optional().transform((value) => value || null);

export const add_participant_schema = z.object({
  case_id: z.uuid(),
  person_id: z.uuid(),
  role: z.enum(participant_roles),
  notes,
});

export const change_participant_role_schema = z.object({
  participant_id: z.uuid(),
  role: z.enum(participant_roles),
});

export const remove_participant_schema = z.object({ participant_id: z.uuid() });
