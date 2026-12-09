"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type Action_Result, run_action } from "@/lib/actions/action_result";
import { get_firm_context } from "@/lib/auth/session";
import { type Case_List_Input, case_fields_schema, case_id_schema, update_case_schema } from "@/modules/cases/schemas/case_schemas";
import * as case_service from "@/modules/cases/services/case_service";

export async function search_cases(raw: Case_List_Input) {
  return run_action(async () => case_service.list_cases(await get_firm_context(), raw));
}

export async function check_case_number(raw: unknown) {
  return run_action(async () => case_service.find_cases_with_same_number(await get_firm_context(), raw));
}

export async function create_case(raw: unknown): Promise<Action_Result<{ case_id: string }>> {
  return run_action(async () => {
    const legal_case = await case_service.create_case(await get_firm_context(), case_fields_schema.parse(raw));
    revalidatePath("/cases");
    return { case_id: legal_case.id };
  });
}

export async function update_case(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const input = update_case_schema.parse(raw);
    await case_service.update_case(await get_firm_context(), input);
    revalidatePath(`/cases/${input.case_id}`);
    return undefined;
  });
}

export async function set_case_archived(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const input = case_id_schema.extend({ archived: z.boolean() }).parse(raw);
    await case_service.set_case_archived(await get_firm_context(), input);
    revalidatePath(`/cases/${input.case_id}`);
    revalidatePath("/cases");
    return undefined;
  });
}
