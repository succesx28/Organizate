import "server-only";
import type { Firm_Context } from "@/lib/auth/firm_context";
import { require_permission } from "@/lib/auth/permissions";
import { tenant_db } from "@/lib/db/prisma";
import { Domain_Error, Not_Found_Error } from "@/lib/errors";
import { record_audit_event } from "@/modules/audit/services/audit_service";
import type { Participant_Role } from "@/modules/participants/schemas/participant_schemas";

function is_unique_violation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
}

const duplicate_role_error = () =>
  new Domain_Error("Esa persona ya tiene ese rol en el expediente.", { role: ["Rol ya asignado a esta persona."] });

export async function add_participant(
  context: Firm_Context,
  input: { case_id: string; person_id: string; role: Participant_Role; notes: string | null },
) {
  require_permission(context, "participant.manage");
  // Both must exist in the active firm (the composite FKs enforce it again in the DB).
  const [legal_case, person] = await Promise.all([
    tenant_db.legal_case.findFirst({ where: { id: input.case_id, law_firm_id: context.law_firm_id }, select: { id: true } }),
    tenant_db.person.findFirst({ where: { id: input.person_id, law_firm_id: context.law_firm_id }, select: { id: true } }),
  ]);
  if (!legal_case || !person) throw new Not_Found_Error();
  try {
    return await tenant_db.$transaction(async (tx) => {
      const participant = await tx.case_participant.create({
        data: { law_firm_id: context.law_firm_id, case_id: input.case_id, person_id: input.person_id, role: input.role, notes: input.notes },
        select: { id: true },
      });
      await record_audit_event(tx, context, {
        action: "participant.added",
        entity_type: "legal_case",
        entity_id: input.case_id,
        metadata: { participant_id: participant.id, role: input.role },
      });
      return participant;
    });
  } catch (error) {
    if (is_unique_violation(error)) throw duplicate_role_error();
    throw error;
  }
}

async function find_participant(context: Firm_Context, participant_id: string) {
  const participant = await tenant_db.case_participant.findFirst({
    where: { id: participant_id, law_firm_id: context.law_firm_id },
    select: { id: true, case_id: true, person_id: true, role: true },
  });
  if (!participant) throw new Not_Found_Error();
  return participant;
}

export async function change_participant_role(context: Firm_Context, input: { participant_id: string; role: Participant_Role }) {
  require_permission(context, "participant.manage");
  const participant = await find_participant(context, input.participant_id);
  if (participant.role === input.role) return participant;
  try {
    await tenant_db.$transaction(async (tx) => {
      await tx.case_participant.updateMany({
        where: { id: participant.id, law_firm_id: context.law_firm_id },
        data: { role: input.role },
      });
      await record_audit_event(tx, context, {
        action: "participant.role_changed",
        entity_type: "legal_case",
        entity_id: participant.case_id,
        metadata: { participant_id: participant.id, previous_role: participant.role, role: input.role },
      });
    });
  } catch (error) {
    if (is_unique_violation(error)) throw duplicate_role_error();
    throw error;
  }
  return participant;
}

export async function remove_participant(context: Firm_Context, input: { participant_id: string }) {
  require_permission(context, "participant.manage");
  const participant = await find_participant(context, input.participant_id);
  await tenant_db.$transaction(async (tx) => {
    await tx.case_participant.deleteMany({ where: { id: participant.id, law_firm_id: context.law_firm_id } });
    await record_audit_event(tx, context, {
      action: "participant.removed",
      entity_type: "legal_case",
      entity_id: participant.case_id,
      metadata: { participant_id: participant.id, role: participant.role },
    });
  });
  return participant;
}
