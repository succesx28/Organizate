"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Form_Field } from "@/components/shared/form_field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { update_person } from "@/modules/persons/actions/person_actions";
import {
  type Document_Type,
  type Protected_Optional_Field,
  document_type_labels,
  document_types,
  protected_field_names,
  revealable_field_labels,
} from "@/modules/persons/schemas/person_schemas";

type Field_Mode = "keep" | "replace" | "clear";

const input_types: Record<Protected_Optional_Field, string> = {
  birth_date: "date",
  document_issue_date: "date",
  address: "text",
  phone: "tel",
  email: "email",
};

export type Person_Edit_Props = {
  person_id: string;
  first_name: string;
  last_name: string;
  second_last_name: string | null;
  notes: string | null;
  document_type: Document_Type;
  masked_document: string;
  stored_fields: Record<Protected_Optional_Field, boolean>;
};

export function Person_Edit_Form(props: Person_Edit_Props) {
  const router = useRouter();
  const [names, set_names] = useState({
    first_name: props.first_name,
    last_name: props.last_name,
    second_last_name: props.second_last_name ?? "",
    notes: props.notes ?? "",
  });
  const [change_document, set_change_document] = useState(false);
  const [new_document, set_new_document] = useState<{ document_type: Document_Type; document_number: string }>({
    document_type: props.document_type,
    document_number: "",
  });
  const [confirm_identity_change, set_confirm_identity_change] = useState(false);
  const [modes, set_modes] = useState<Record<Protected_Optional_Field, Field_Mode>>({
    birth_date: "keep",
    document_issue_date: "keep",
    address: "keep",
    phone: "keep",
    email: "keep",
  });
  const [values, set_values] = useState<Record<Protected_Optional_Field, string>>({
    birth_date: "",
    document_issue_date: "",
    address: "",
    phone: "",
    email: "",
  });
  const [errors, set_errors] = useState<Record<string, string[]>>({});
  const [form_error, set_form_error] = useState<string | null>(null);
  const [saving, set_saving] = useState(false);

  async function on_submit(event: React.FormEvent) {
    event.preventDefault();
    set_saving(true);
    set_form_error(null);
    const protected_changes: Partial<Record<Protected_Optional_Field, string | null>> = {};
    for (const field of protected_field_names) {
      if (modes[field] === "replace") protected_changes[field] = values[field];
      if (modes[field] === "clear") protected_changes[field] = null;
    }
    const result = await update_person({
      person_id: props.person_id,
      ...names,
      new_document: change_document ? new_document : null,
      confirm_identity_change,
      protected_changes,
    });
    set_saving(false);
    if (!result.ok) {
      set_form_error(result.error);
      set_errors(result.field_errors ?? {});
      return;
    }
    toast.success("Cambios guardados.");
    router.push(`/persons/${props.person_id}`);
    router.refresh();
  }

  const error_of = (key: string) => errors[key]?.[0];

  return (
    <form onSubmit={on_submit} noValidate className="bg-card grid gap-6 rounded-xl border p-4 shadow-sm md:p-6">
      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold">Nombres</legend>
        <Form_Field id="first_name" label="Nombres" error={error_of("first_name")} required>
          <Input id="first_name" value={names.first_name} onChange={(e) => set_names({ ...names, first_name: e.target.value })} />
        </Form_Field>
        <Form_Field id="last_name" label="Apellido paterno" error={error_of("last_name")} required>
          <Input id="last_name" value={names.last_name} onChange={(e) => set_names({ ...names, last_name: e.target.value })} />
        </Form_Field>
        <Form_Field id="second_last_name" label="Apellido materno" error={error_of("second_last_name")}>
          <Input id="second_last_name" value={names.second_last_name} onChange={(e) => set_names({ ...names, second_last_name: e.target.value })} />
        </Form_Field>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-semibold">Documento de identidad</legend>
        <p className="text-sm">
          Actual: {document_type_labels[props.document_type]} <span className="font-mono">{props.masked_document}</span>
        </p>
        <div className="flex items-center gap-2">
          <Checkbox id="change_document" checked={change_document} onCheckedChange={(value) => set_change_document(value === true)} />
          <Label htmlFor="change_document">Corregir el documento de identidad</Label>
        </div>
        {change_document ? (
          <div className="grid gap-4 rounded-lg border border-amber-500/50 p-4 md:grid-cols-2">
            <Form_Field id="new_document_type" label="Tipo de documento" required>
              <Select value={new_document.document_type} onValueChange={(value) => set_new_document({ ...new_document, document_type: value as Document_Type })}>
                <SelectTrigger id="new_document_type" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {document_types.map((type) => <SelectItem key={type} value={type}>{document_type_labels[type]}</SelectItem>)}
                </SelectContent>
              </Select>
            </Form_Field>
            <Form_Field id="new_document_number" label="Nuevo número" error={error_of("new_document.document_number")} required>
              <Input
                id="new_document_number"
                autoComplete="off"
                value={new_document.document_number}
                onChange={(e) => set_new_document({ ...new_document, document_number: e.target.value })}
              />
            </Form_Field>
            <div className="flex items-start gap-2 md:col-span-2">
              <Checkbox id="confirm_identity_change" checked={confirm_identity_change} onCheckedChange={(value) => set_confirm_identity_change(value === true)} />
              <Label htmlFor="confirm_identity_change" className="leading-snug">
                Confirmo que el documento registrado es incorrecto y debe reemplazarse. El cambio quedará en la auditoría.
              </Label>
            </div>
            {error_of("confirm_identity_change") ? <p role="alert" className="text-destructive text-sm md:col-span-2">Debes confirmar el cambio.</p> : null}
          </div>
        ) : null}
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-semibold">Datos protegidos</legend>
        <p className="text-muted-foreground text-sm">Por seguridad no se muestran aquí. Elige qué hacer con cada uno.</p>
        {protected_field_names.map((field) => (
          <div key={field} className="grid gap-2 border-b pb-3 last:border-0 md:grid-cols-[14rem_11rem_1fr] md:items-center">
            <div>
              <p className="text-sm font-medium">{revealable_field_labels[field]}</p>
              <p className="text-muted-foreground text-xs">{props.stored_fields[field] ? "Registrado" : "No registrado"}</p>
            </div>
            <Select value={modes[field]} onValueChange={(value) => set_modes({ ...modes, [field]: value as Field_Mode })}>
              <SelectTrigger aria-label={`Acción para ${revealable_field_labels[field]}`} className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="keep">Mantener</SelectItem>
                <SelectItem value="replace">{props.stored_fields[field] ? "Reemplazar" : "Agregar"}</SelectItem>
                {props.stored_fields[field] ? <SelectItem value="clear">Quitar</SelectItem> : null}
              </SelectContent>
            </Select>
            {modes[field] === "replace" ? (
              <div>
                <Input
                  type={input_types[field]}
                  aria-label={`Nuevo valor: ${revealable_field_labels[field]}`}
                  autoComplete="off"
                  value={values[field]}
                  onChange={(e) => set_values({ ...values, [field]: e.target.value })}
                />
                {error_of(`protected_changes.${field}`) ? <p role="alert" className="text-destructive mt-1 text-sm">{error_of(`protected_changes.${field}`)}</p> : null}
              </div>
            ) : <span />}
          </div>
        ))}
      </fieldset>

      <Form_Field id="notes" label="Observaciones" error={error_of("notes")}>
        <Textarea id="notes" rows={3} maxLength={5000} value={names.notes} onChange={(e) => set_names({ ...names, notes: e.target.value })} />
      </Form_Field>

      {form_error ? <p role="alert" className="text-destructive text-sm">{form_error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancelar</Button>
      </div>
    </form>
  );
}
