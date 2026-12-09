"use client";

import { useEffect, useState, useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reveal_person_field } from "@/modules/persons/actions/person_actions";
import type { Revealable_Field } from "@/modules/persons/schemas/person_schemas";

const visible_ms = 30_000;

/**
 * Masked value with an explicit, audited "Mostrar" action. The plain value
 * stays on screen for 30 seconds and is never copied automatically.
 */
export function Protected_Value(props: {
  person_id: string;
  field: Revealable_Field;
  masked: string;
  stored: boolean;
  can_reveal: boolean;
  label: string;
}) {
  const [value, set_value] = useState<string | null>(null);
  const [pending, start_transition] = useTransition();

  useEffect(() => {
    if (value === null) return;
    const timer = setTimeout(() => set_value(null), visible_ms);
    return () => clearTimeout(timer);
  }, [value]);

  if (!props.stored) return <span className="text-muted-foreground">No registrado</span>;

  function reveal() {
    start_transition(async () => {
      const result = await reveal_person_field({ person_id: props.person_id, field: props.field });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      set_value(result.data.value ?? "");
    });
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="font-mono" aria-live="polite">{value ?? props.masked}</span>
      {props.can_reveal ? (
        value === null ? (
          <Button type="button" variant="ghost" size="sm" onClick={reveal} disabled={pending} aria-label={`Mostrar ${props.label}`}>
            <Eye className="size-4" aria-hidden="true" /> {pending ? "…" : "Mostrar"}
          </Button>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => set_value(null)} aria-label={`Ocultar ${props.label}`}>
            <EyeOff className="size-4" aria-hidden="true" /> Ocultar
          </Button>
        )
      ) : null}
    </span>
  );
}
