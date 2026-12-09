import { z } from "zod";

export const tag_colors = ["gray", "red", "amber", "green", "blue", "violet"] as const;
export type Tag_Color = (typeof tag_colors)[number];

export const tag_color_labels: Record<Tag_Color, string> = {
  gray: "Gris",
  red: "Rojo",
  amber: "Ámbar",
  green: "Verde",
  blue: "Azul",
  violet: "Violeta",
};

/** Tailwind classes per color (static strings so Tailwind can detect them). */
export const tag_color_classes: Record<Tag_Color, string> = {
  gray: "bg-muted text-foreground border-border",
  red: "bg-red-100 text-red-900 border-red-200 dark:bg-red-950 dark:text-red-100 dark:border-red-900",
  amber: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-900",
  green: "bg-green-100 text-green-900 border-green-200 dark:bg-green-950 dark:text-green-100 dark:border-green-900",
  blue: "bg-blue-100 text-blue-900 border-blue-200 dark:bg-blue-950 dark:text-blue-100 dark:border-blue-900",
  violet: "bg-violet-100 text-violet-900 border-violet-200 dark:bg-violet-950 dark:text-violet-100 dark:border-violet-900",
};

export function to_tag_color(value: string): Tag_Color {
  return (tag_colors as readonly string[]).includes(value) ? (value as Tag_Color) : "gray";
}

export const create_tag_schema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(60, "Máximo 60 caracteres."),
  color: z.enum(tag_colors).default("gray"),
});

export const delete_tag_schema = z.object({ tag_id: z.uuid() });

export const set_entity_tags_schema = z.object({
  entity_type: z.enum(["person", "legal_case"]),
  entity_id: z.uuid(),
  tag_ids: z.array(z.uuid()).max(20),
});
