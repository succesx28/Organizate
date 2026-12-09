import { cn } from "@/lib/utils";
import { tag_color_classes, to_tag_color } from "@/modules/tags/schemas/tag_schemas";

export function Tag_Badge({ name, color }: { name: string; color: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", tag_color_classes[to_tag_color(color)])}>
      {name}
    </span>
  );
}
