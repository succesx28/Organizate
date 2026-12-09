"use server";

import { revalidatePath } from "next/cache";
import { type Action_Result, run_action } from "@/lib/actions/action_result";
import { get_firm_context } from "@/lib/auth/session";
import {
  type Person_List_Input,
  create_person_schema,
  person_id_schema,
  reveal_field_schema,
  update_person_schema,
} from "@/modules/persons/schemas/person_schemas";
import * as person_service from "@/modules/persons/services/person_service";
import { z } from "zod";
import { participant_roles } from "@/modules/participants/schemas/participant_schemas";

/** Search runs through an action (POST) so document numbers never appear in URLs or access logs. */
export async function search_persons(raw: Person_List_Input) {
  return run_action(async () => person_service.list_persons(await get_firm_context(), raw));
}

export async function check_person_duplicates(raw: unknown) {
  return run_action(async () => person_service.find_duplicate_candidates(await get_firm_context(), raw));
}

export async function create_person(raw: unknown): Promise<Action_Result<{ person_id: string }>> {
  return run_action(async () => {
    const context = await get_firm_context();
    const person = await person_service.create_person(context, create_person_schema.parse(raw));
    revalidatePath("/persons");
    return { person_id: person.id };
  });
}

const quick_register_schema = z.object({
  person: create_person_schema,
  link: z.object({ case_id: z.uuid(), role: z.enum(participant_roles) }).nullable().optional(),
});

/** Quick register: person + optional case link in one transaction. */
export async function quick_register_person(raw: unknown): Promise<Action_Result<{ person_id: string }>> {
  return run_action(async () => {
    const input = quick_register_schema.parse(raw);
    const person = await person_service.create_person(await get_firm_context(), input.person, input.link ?? undefined);
    revalidatePath("/persons");
    if (input.link) revalidatePath(`/cases/${input.link.case_id}`);
    return { person_id: person.id };
  });
}

export async function update_person(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const context = await get_firm_context();
    const input = update_person_schema.parse(raw);
    await person_service.update_person(context, input);
    revalidatePath(`/persons/${input.person_id}`);
    return undefined;
  });
}

export async function reveal_person_field(raw: unknown): Promise<Action_Result<{ value: string | null }>> {
  return run_action(async () => {
    const value = await person_service.reveal_person_field(await get_firm_context(), reveal_field_schema.parse(raw));
    return { value };
  });
}

export async function set_person_archived(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const input = person_id_schema.extend({ archived: z.boolean() }).parse(raw);
    await person_service.set_person_archived(await get_firm_context(), input);
    revalidatePath(`/persons/${input.person_id}`);
    revalidatePath("/persons");
    return undefined;
  });
}
