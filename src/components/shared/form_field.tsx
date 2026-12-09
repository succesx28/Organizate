import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

/** Label + control + accessible error/help text. */
export function Form_Field(props: {
  id: string;
  label: string;
  error?: string;
  help?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const described_by = props.error ? `${props.id}-error` : props.help ? `${props.id}-help` : undefined;
  return (
    <div className="grid gap-1.5" aria-describedby={described_by}>
      <Label htmlFor={props.id}>
        {props.label}
        {props.required ? <span className="text-destructive" aria-hidden="true">&nbsp;*</span> : null}
      </Label>
      {props.children}
      {props.error ? (
        <p id={`${props.id}-error`} role="alert" className="text-destructive text-sm">
          {props.error}
        </p>
      ) : props.help ? (
        <p id={`${props.id}-help`} className="text-muted-foreground text-sm">
          {props.help}
        </p>
      ) : null}
    </div>
  );
}
