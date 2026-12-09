"use server";

import { revalidatePath } from "next/cache";
import { type Action_Result, run_action } from "@/lib/actions/action_result";
import { get_firm_context } from "@/lib/auth/session";
import { create_tag_schema, delete_tag_schema, set_entity_tags_schema } from "@/modules/tags/schemas/tag_schemas";
import * as tag_service from "@/modules/tags/services/tag_service";

export async function create_tag(raw: unknown): Promise<Action_Result<{ tag_id: string }>> {
  return run_action(async () => {
    const tag = await tag_service.create_tag(await get_firm_context(), create_tag_schema.parse(raw));
    revalidatePath("/settings");
    return { tag_id: tag.id };
  });
}

export async function delete_tag(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    await tag_service.delete_tag(await get_firm_context(), delete_tag_schema.parse(raw));
    revalidatePath("/", "layout");
    return undefined;
  });
}

export async function set_entity_tags(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const input = set_entity_tags_schema.parse(raw);
    await tag_service.set_entity_tags(await get_firm_context(), input);
    revalidatePath(input.entity_type === "person" ? `/persons/${input.entity_id}` : `/cases/${input.entity_id}`);
    return undefined;
  });
}
