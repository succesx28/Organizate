"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Confirm_Action_Button } from "@/components/shared/confirm_action_button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { create_tag, delete_tag } from "@/modules/tags/actions/tag_actions";
import { Tag_Badge } from "@/modules/tags/components/tag_badge";
import { type Tag_Color, tag_color_labels, tag_colors } from "@/modules/tags/schemas/tag_schemas";

export function Tags_Manager({ tags }: { tags: { id: string; name: string; color: string; usage: number }[] }) {
  const router = useRouter();
  const [name, set_name] = useState("");
  const [color, set_color] = useState<Tag_Color>("gray");
  const [error, set_error] = useState<string | null>(null);
  const [pending, start_transition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    start_transition(async () => {
      const result = await create_tag({ name, color });
      if (!result.ok) {
        set_error(result.field_errors?.name?.[0] ?? result.error);
        return;
      }
      set_error(null);
      set_name("");
      toast.success("Etiqueta creada.");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="tag_name">Nueva etiqueta</Label>
          <Input id="tag_name" value={name} maxLength={60} onChange={(event) => set_name(event.target.value)} className="w-56" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="tag_color">Color</Label>
          <Select value={color} onValueChange={(value) => set_color(value as Tag_Color)}>
            <SelectTrigger id="tag_color" className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              {tag_colors.map((value) => <SelectItem key={value} value={value}>{tag_color_labels[value]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={pending || !name.trim()}>Crear</Button>
      </form>
      {error ? <p role="alert" className="text-destructive text-sm">{error}</p> : null}
      {tags.length === 0 ? (
        <p className="text-muted-foreground text-sm">No hay etiquetas todavía.</p>
      ) : (
        <ul className="grid gap-2">
          {tags.map((tag) => (
            <li key={tag.id} className="flex items-center justify-between gap-3 border-b pb-2 last:border-0">
              <span className="flex items-center gap-2">
                <Tag_Badge name={tag.name} color={tag.color} />
                <span className="text-muted-foreground text-xs">{tag.usage} {tag.usage === 1 ? "uso" : "usos"}</span>
              </span>
              <Confirm_Action_Button
                label="Eliminar"
                variant="ghost"
                title={`¿Eliminar la etiqueta “${tag.name}”?`}
                description="Se quitará de todas las personas y expedientes. Los registros no se modifican."
                confirm_label="Eliminar"
                success_message="Etiqueta eliminada."
                action={() => delete_tag({ tag_id: tag.id })}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
