"use server";

import { revalidatePath } from "next/cache";
import { type Action_Result, run_action } from "@/lib/actions/action_result";
import { get_firm_context } from "@/lib/auth/session";
import {
  add_participant_schema,
  change_participant_role_schema,
  remove_participant_schema,
} from "@/modules/participants/schemas/participant_schemas";
import * as participant_service from "@/modules/participants/services/participant_service";

function revalidate_links(case_id: string, person_id: string) {
  revalidatePath(`/cases/${case_id}`);
  revalidatePath(`/persons/${person_id}`);
}

export async function add_participant(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const input = add_participant_schema.parse(raw);
    await participant_service.add_participant(await get_firm_context(), input);
    revalidate_links(input.case_id, input.person_id);
    return undefined;
  });
}

export async function change_participant_role(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const participant = await participant_service.change_participant_role(await get_firm_context(), change_participant_role_schema.parse(raw));
    revalidate_links(participant.case_id, participant.person_id);
    return undefined;
  });
}

export async function remove_participant(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const participant = await participant_service.remove_participant(await get_firm_context(), remove_participant_schema.parse(raw));
    revalidate_links(participant.case_id, participant.person_id);
    return undefined;
  });
}
