import { z } from "zod";

export const search_groups = ["persons", "cases"] as const;
export type Search_Group = (typeof search_groups)[number];

export const global_search_schema = z.object({
  query: z.string().trim().min(2, "Escribe al menos 2 caracteres.").max(100, "Máximo 100 caracteres."),
  group: z.enum(search_groups).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});
export type Global_Search_Input = z.input<typeof global_search_schema>;
