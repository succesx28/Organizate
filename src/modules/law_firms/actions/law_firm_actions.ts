"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { APIError } from "better-auth/api";
import { type Action_Result, run_action } from "@/lib/actions/action_result";
import { auth } from "@/lib/auth/auth";
import { get_firm_context, get_session } from "@/lib/auth/session";
import { Authorization_Error } from "@/lib/auth/permissions";
import { server_env } from "@/lib/env";
import { Domain_Error } from "@/lib/errors";
import {
  add_member_schema,
  change_member_role_schema,
  create_law_firm_schema,
  register_account_schema,
  set_member_override_schema,
  set_member_status_schema,
  switch_law_firm_schema,
  update_law_firm_schema,
} from "@/modules/law_firms/schemas/law_firm_schemas";
import * as law_firm_service from "@/modules/law_firms/services/law_firm_service";

/** Public sign-up: creates the user, signs them in and creates their law firm. */
export async function register_account(raw: unknown): Promise<Action_Result<{ needs_verification: boolean }>> {
  return run_action(async () => {
    if (server_env.ALLOW_SIGN_UP === "false") throw new Domain_Error("El registro público está desactivado.");
    const input = register_account_schema.parse(raw);
    let user_id: string;
    let has_session: boolean;
    try {
      const result = await auth.api.signUpEmail({
        body: { name: input.name, email: input.email, password: input.password },
        headers: await headers(),
      });
      user_id = result.user.id;
      has_session = Boolean(result.token);
    } catch (error) {
      if (error instanceof APIError) {
        // Generic on purpose: do not confirm whether the email is registered.
        throw new Domain_Error("No se pudo crear la cuenta con esos datos. Si ya tienes cuenta, inicia sesión.");
      }
      throw error;
    }
    await law_firm_service.create_law_firm_for_user(user_id, input.law_firm_name);
    return { needs_verification: !has_session };
  });
}

/** For signed-in users without any active membership. */
export async function create_first_law_firm(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const session = await get_session();
    if (!session) throw new Authorization_Error("unauthenticated");
    const input = create_law_firm_schema.parse(raw);
    const law_firm = await law_firm_service.create_law_firm_for_user(session.user.id, input.law_firm_name);
    await law_firm_service.switch_active_law_firm({
      session_id: session.session.id,
      user_id: session.user.id,
      law_firm_id: law_firm.id,
    });
    return undefined;
  });
}

export async function switch_law_firm(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const session = await get_session();
    if (!session) throw new Authorization_Error("unauthenticated");
    const input = switch_law_firm_schema.parse(raw);
    await law_firm_service.switch_active_law_firm({
      session_id: session.session.id,
      user_id: session.user.id,
      law_firm_id: input.law_firm_id,
    });
    revalidatePath("/", "layout");
    return undefined;
  });
}

export async function update_law_firm(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const context = await get_firm_context();
    await law_firm_service.update_law_firm(context, update_law_firm_schema.parse(raw));
    revalidatePath("/", "layout");
    return undefined;
  });
}

export async function add_member(raw: unknown): Promise<Action_Result<{ needs_password: boolean }>> {
  return run_action(async () => {
    const context = await get_firm_context();
    const result = await law_firm_service.add_member(context, add_member_schema.parse(raw));
    if (result.needs_password) {
      // Sends the "define your password" email (same secure flow as password recovery).
      await auth.api.requestPasswordReset({
        body: { email: result.email, redirectTo: `${server_env.APP_URL}/reset_password` },
        headers: await headers(),
      });
    }
    revalidatePath("/settings");
    return { needs_password: result.needs_password };
  });
}

export async function change_member_role(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const context = await get_firm_context();
    await law_firm_service.change_member_role(context, change_member_role_schema.parse(raw));
    revalidatePath("/settings");
    return undefined;
  });
}

export async function set_member_status(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const context = await get_firm_context();
    await law_firm_service.set_member_status(context, set_member_status_schema.parse(raw));
    revalidatePath("/settings");
    return undefined;
  });
}

export async function set_member_override(raw: unknown): Promise<Action_Result> {
  return run_action(async () => {
    const context = await get_firm_context();
    await law_firm_service.set_member_override(context, set_member_override_schema.parse(raw));
    revalidatePath("/settings");
    return undefined;
  });
}
