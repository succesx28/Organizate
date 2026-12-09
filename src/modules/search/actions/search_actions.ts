"use server";

import { run_action } from "@/lib/actions/action_result";
import { get_firm_context } from "@/lib/auth/session";
import type { Global_Search_Input } from "@/modules/search/schemas/search_schemas";
import * as search_service from "@/modules/search/services/search_service";

/** POST-only search: queries (which may be document numbers) never reach URLs or access logs. */
export async function global_search(raw: Global_Search_Input) {
  return run_action(async () => search_service.global_search(await get_firm_context(), raw));
}
