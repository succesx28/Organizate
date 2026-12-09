"use client";

import { Confirm_Action_Button } from "@/components/shared/confirm_action_button";
import { set_case_archived } from "@/modules/cases/actions/case_actions";

export function Case_Archive_Button({ case_id, archived }: { case_id: string; archived: boolean }) {
  return archived ? (
    <Confirm_Action_Button
      label="Restaurar"
      title="¿Restaurar este expediente?"
      description="Volverá a aparecer en los listados."
      confirm_label="Restaurar"
      success_message="Expediente restaurado."
      action={() => set_case_archived({ case_id, archived: false })}
    />
  ) : (
    <Confirm_Action_Button
      label="Archivar"
      title="¿Archivar este expediente?"
      description="No se elimina: conservará participantes, documentos e historial, pero dejará de aparecer en los listados abiertos."
      confirm_label="Archivar"
      success_message="Expediente archivado."
      action={() => set_case_archived({ case_id, archived: true })}
    />
  );
}
