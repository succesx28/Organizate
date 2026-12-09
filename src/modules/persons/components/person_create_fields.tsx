"use client";

import { Controller, type UseFormReturn } from "react-hook-form";
import { Form_Field } from "@/components/shared/form_field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { type Create_Person_Form,
  type Create_Person_Input, document_type_labels, document_types } from "@/modules/persons/schemas/person_schemas";

/** Shared fields of "Nueva persona" and "Registro rápido". */
export function Person_Create_Fields(props: {
  form: UseFormReturn<Create_Person_Form, unknown, Create_Person_Input>;
  on_identity_blur: () => void;
  compact?: boolean;
}) {
  const { form } = props;
  const { errors } = form.formState;
  return (
    <div className="grid gap-6">
      <fieldset className="grid gap-4">
        <legend className="mb-2 text-sm font-semibold">Identificación</legend>
        <div className="grid gap-4 md:grid-cols-3">
          <Form_Field id="first_name" label="Nombres" error={errors.first_name?.message} required>
            <Input id="first_name" autoComplete="off" {...form.register("first_name", { onBlur: props.on_identity_blur })} />
          </Form_Field>
          <Form_Field id="last_name" label="Apellido paterno" error={errors.last_name?.message} required>
            <Input id="last_name" autoComplete="off" {...form.register("last_name", { onBlur: props.on_identity_blur })} />
          </Form_Field>
          <Form_Field id="second_last_name" label="Apellido materno" error={errors.second_last_name?.message}>
            <Input id="second_last_name" autoComplete="off" {...form.register("second_last_name", { onBlur: props.on_identity_blur })} />
          </Form_Field>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Form_Field id="document_type" label="Tipo de documento" error={errors.document_type?.message} required>
            <Controller
              control={form.control}
              name="document_type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={(value) => { field.onChange(value); props.on_identity_blur(); }}>
                  <SelectTrigger id="document_type" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {document_types.map((type) => <SelectItem key={type} value={type}>{document_type_labels[type]}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            />
          </Form_Field>
          <Form_Field id="document_number" label="Número de documento" error={errors.document_number?.message} help="Se guarda cifrado." required>
            <Input id="document_number" autoComplete="off" inputMode="text" spellCheck={false} {...form.register("document_number", { onBlur: props.on_identity_blur })} />
          </Form_Field>
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-2 text-sm font-semibold">Datos opcionales (protegidos)</legend>
        <p className="text-muted-foreground -mt-2 text-sm">Completa solo lo necesario. Estos datos se guardan cifrados y no aparecen en listados.</p>
        <div className="grid gap-4 md:grid-cols-3">
          <Form_Field id="birth_date" label="Fecha de nacimiento" error={errors.birth_date?.message}>
            <Input id="birth_date" type="date" {...form.register("birth_date")} />
          </Form_Field>
          <Form_Field id="document_issue_date" label="Fecha de emisión del documento" error={errors.document_issue_date?.message}>
            <Input id="document_issue_date" type="date" {...form.register("document_issue_date")} />
          </Form_Field>
          <Form_Field id="phone" label="Teléfono" error={errors.phone?.message}>
            <Input id="phone" type="tel" autoComplete="off" {...form.register("phone")} />
          </Form_Field>
        </div>
        {props.compact ? null : (
          <div className="grid gap-4 md:grid-cols-2">
            <Form_Field id="email" label="Correo electrónico" error={errors.email?.message}>
              <Input id="email" type="email" autoComplete="off" {...form.register("email")} />
            </Form_Field>
            <Form_Field id="address" label="Dirección" error={errors.address?.message}>
              <Input id="address" autoComplete="off" {...form.register("address")} />
            </Form_Field>
          </div>
        )}
      </fieldset>

      {props.compact ? null : (
        <Form_Field id="notes" label="Observaciones" error={errors.notes?.message} help="No incluyas información innecesaria.">
          <Textarea id="notes" rows={3} maxLength={5000} {...form.register("notes")} />
        </Form_Field>
      )}
    </div>
  );
}
