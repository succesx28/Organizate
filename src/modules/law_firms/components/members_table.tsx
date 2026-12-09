"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { permission_labels, role_labels } from "@/lib/auth/labels";
import { type Member_Role, type Permission, member_roles } from "@/lib/auth/permissions";
import type { Action_Result } from "@/lib/actions/action_result";
import { change_member_role, set_member_override, set_member_status } from "@/modules/law_firms/actions/law_firm_actions";

export type Member_Row = {
  id: string;
  name: string;
  email: string;
  role: Member_Role;
  status: "invited" | "active" | "disabled";
  is_current_user: boolean;
  overridable: Permission[];
  granted_overrides: string[];
};

export function Members_Table({ members }: { members: Member_Row[] }) {
  const router = useRouter();
  const [pending, start_transition] = useTransition();

  function run(action: () => Promise<Action_Result>, success: string) {
    start_transition(async () => {
      const result = await action();
      if (!result.ok) toast.error(result.error);
      else {
        toast.success(success);
        router.refresh();
      }
    });
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Miembro</TableHead>
            <TableHead className="w-48">Rol</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => (
            <TableRow key={member.id}>
              <TableCell>
                <div className="font-medium">{member.name}{member.is_current_user ? " (tú)" : ""}</div>
                <div className="text-muted-foreground text-xs">{member.email}</div>
              </TableCell>
              <TableCell>
                <Select
                  value={member.role}
                  disabled={pending || member.is_current_user}
                  onValueChange={(role) => run(() => change_member_role({ member_id: member.id, role }), "Rol actualizado.")}
                >
                  <SelectTrigger aria-label={`Rol de ${member.name}`} className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {member_roles.map((role) => <SelectItem key={role} value={role}>{role_labels[role]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell>
                <Badge variant={member.status === "active" ? "secondary" : "outline"}>
                  {member.status === "active" ? "Activo" : member.status === "disabled" ? "Desactivado" : "Invitado"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  {member.overridable.length > 0 ? <Overrides_Dialog member={member} disabled={pending} on_change={run} /> : null}
                  {!member.is_current_user ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pending}
                      onClick={() =>
                        run(
                          () => set_member_status({ member_id: member.id, status: member.status === "active" ? "disabled" : "active" }),
                          member.status === "active" ? "Miembro desactivado." : "Miembro reactivado.",
                        )
                      }
                    >
                      {member.status === "active" ? "Desactivar" : "Reactivar"}
                    </Button>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Overrides_Dialog(props: {
  member: Member_Row;
  disabled: boolean;
  on_change: (action: () => Promise<Action_Result>, success: string) => void;
}) {
  const [open, set_open] = useState(false);
  return (
    <Dialog open={open} onOpenChange={set_open}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" disabled={props.disabled}>Permisos</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Permisos adicionales</DialogTitle>
          <DialogDescription>
            Excepciones permitidas para el rol {role_labels[props.member.role].toLowerCase()} de {props.member.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {props.member.overridable.map((permission) => {
            const checked = props.member.granted_overrides.includes(permission);
            const id = `override-${props.member.id}-${permission}`;
            return (
              <div key={permission} className="flex items-center gap-3">
                <Checkbox
                  id={id}
                  checked={checked}
                  disabled={props.disabled}
                  onCheckedChange={(value) =>
                    props.on_change(
                      () => set_member_override({ member_id: props.member.id, permission, state: value === true ? "grant" : "default" }),
                      "Permiso actualizado.",
                    )
                  }
                />
                <Label htmlFor={id}>{permission_labels[permission]}</Label>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
