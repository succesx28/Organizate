"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Confirm_Action_Button } from "@/components/shared/confirm_action_button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { change_participant_role, remove_participant } from "@/modules/participants/actions/participant_actions";
import { Add_Participant_Dialog } from "@/modules/participants/components/add_participant_dialog";
import { type Participant_Role, participant_role_labels, participant_roles } from "@/modules/participants/schemas/participant_schemas";

export type Participant_Row = {
  id: string;
  role: Participant_Role;
  notes: string | null;
  person: { id: string; full_name: string; masked_document: string; archived: boolean };
};

export function Participants_Panel(props: { case_id: string; participants: Participant_Row[]; can_manage: boolean }) {
  const router = useRouter();
  const [pending, start_transition] = useTransition();

  function change_role(participant_id: string, role: Participant_Role) {
    start_transition(async () => {
      const result = await change_participant_role({ participant_id, role });
      if (!result.ok) {
        toast.error(result.field_errors?.role?.[0] ?? result.error);
        return;
      }
      toast.success("Rol actualizado.");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4">
      {props.can_manage ? <div><Add_Participant_Dialog case_id={props.case_id} /></div> : null}
      {props.participants.length === 0 ? (
        <p className="text-muted-foreground text-sm">Aún no hay participantes asociados.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Rol</TableHead>
                {props.can_manage ? <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {props.participants.map((participant) => (
                <TableRow key={participant.id}>
                  <TableCell>
                    <Link href={`/persons/${participant.person.id}`} className="font-medium underline-offset-4 hover:underline">
                      {participant.person.full_name}
                    </Link>
                    {participant.person.archived ? <Badge variant="outline" className="ml-2">Archivada</Badge> : null}
                    {participant.notes ? <p className="text-muted-foreground text-xs">{participant.notes}</p> : null}
                  </TableCell>
                  <TableCell className="font-mono">{participant.person.masked_document}</TableCell>
                  <TableCell>
                    {props.can_manage ? (
                      <Select value={participant.role} disabled={pending} onValueChange={(value) => change_role(participant.id, value as Participant_Role)}>
                        <SelectTrigger className="w-44" aria-label={`Rol de ${participant.person.full_name}`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {participant_roles.map((value) => <SelectItem key={value} value={value}>{participant_role_labels[value]}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    ) : (
                      participant_role_labels[participant.role]
                    )}
                  </TableCell>
                  {props.can_manage ? (
                    <TableCell className="text-right">
                      <Confirm_Action_Button
                        label="Retirar"
                        variant="ghost"
                        title="¿Retirar a esta persona del expediente?"
                        description="Solo se elimina la relación con el expediente; la ficha de la persona se conserva."
                        confirm_label="Retirar"
                        success_message="Participante retirado."
                        action={() => remove_participant({ participant_id: participant.id })}
                      />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
