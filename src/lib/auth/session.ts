import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth/auth";
import { type Firm_Context, resolve_firm_context } from "@/lib/auth/firm_context";
import { Authorization_Error } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db/prisma";

/** Current Better Auth session (validated against the database), memoized per request. */
export const get_session = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Session or redirect to /login. Use in pages and layouts. */
export async function require_session() {
  const session = await get_session();
  if (!session) redirect("/login");
  return session;
}

/**
 * Authorized firm context for the current request. Throws
 * Authorization_Error instead of redirecting, so Server Actions can return a
 * clean error; pages should use `require_firm_context_or_redirect`.
 */
export const get_firm_context = cache(async (): Promise<Firm_Context> => {
  const session = await get_session();
  if (!session) throw new Authorization_Error("unauthenticated");
  const active_law_firm_id = (session.session as { active_law_firm_id?: string | null }).active_law_firm_id ?? null;
  return resolve_firm_context(prisma, { user_id: session.user.id, preferred_law_firm_id: active_law_firm_id });
});

export async function require_firm_context_or_redirect(): Promise<Firm_Context> {
  try {
    return await get_firm_context();
  } catch (error) {
    if (error instanceof Authorization_Error) {
      redirect(error.reason === "unauthenticated" ? "/login" : "/onboarding");
    }
    throw error;
  }
}
