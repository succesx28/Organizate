"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { set_entity_tags } from "@/modules/tags/actions/tag_actions";
import { Tag_Badge } from "@/modules/tags/components/tag_badge";

type Tag_Option = { id: string; name: string; color: string };

/** Current tags + (if allowed) a dialog to choose them. */
export function Tag_Picker(props: {
  entity_type: "person" | "legal_case";
  entity_id: string;
  current: Tag_Option[];
  available: Tag_Option[];
  can_edit: boolean;
}) {
  const router = useRouter();
  const [open, set_open] = useState(false);
  const [selected, set_selected] = useState<Set<string>>(new Set(props.current.map((tag) => tag.id)));
  const [pending, start_transition] = useTransition();

  function save() {
    start_transition(async () => {
      const result = await set_entity_tags({ entity_type: props.entity_type, entity_id: props.entity_id, tag_ids: [...selected] });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Etiquetas actualizadas.");
      set_open(false);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {props.current.length === 0 ? <span className="text-muted-foreground text-sm">Sin etiquetas.</span> : null}
      {props.current.map((tag) => <Tag_Badge key={tag.id} name={tag.name} color={tag.color} />)}
      {props.can_edit ? (
        <Dialog open={open} onOpenChange={(value) => { set_open(value); if (value) set_selected(new Set(props.current.map((tag) => tag.id))); }}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm">Editar etiquetas</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Etiquetas</DialogTitle>
              <DialogDescription>
                {props.available.length === 0 ? "Aún no hay etiquetas. Un administrador o abogado puede crearlas en Configuración." : "Marca las etiquetas que aplican."}
              </DialogDescription>
            </DialogHeader>
            <div className="grid max-h-80 gap-3 overflow-y-auto">
              {props.available.map((tag) => (
                <div key={tag.id} className="flex items-center gap-2">
                  <Checkbox
                    id={`tag-${tag.id}`}
                    checked={selected.has(tag.id)}
                    onCheckedChange={(checked) => {
                      const next = new Set(selected);
                      if (checked === true) next.add(tag.id);
                      else next.delete(tag.id);
                      set_selected(next);
                    }}
                  />
                  <Label htmlFor={`tag-${tag.id}`}><Tag_Badge name={tag.name} color={tag.color} /></Label>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button onClick={save} disabled={pending || props.available.length === 0}>{pending ? "Guardando…" : "Guardar"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
