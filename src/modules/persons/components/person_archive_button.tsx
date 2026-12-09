"use client";

import { Confirm_Action_Button } from "@/components/shared/confirm_action_button";
import { set_person_archived } from "@/modules/persons/actions/person_actions";

export function Person_Archive_Button({ person_id, archived }: { person_id: string; archived: boolean }) {
  return archived ? (
    <Confirm_Action_Button
      label="Restaurar"
      title="¿Restaurar esta persona?"
      description="Volverá a aparecer en los listados activos."
      confirm_label="Restaurar"
      success_message="Persona restaurada."
      action={() => set_person_archived({ person_id, archived: false })}
    />
  ) : (
    <Confirm_Action_Button
      label="Archivar"
      title="¿Archivar esta persona?"
      description="No se elimina: dejará de aparecer en los listados activos y conservará su historial y sus expedientes."
      confirm_label="Archivar"
      success_message="Persona archivada."
      action={() => set_person_archived({ person_id, archived: true })}
    />
  );
}
