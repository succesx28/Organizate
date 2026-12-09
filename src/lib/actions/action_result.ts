import "server-only";
import { z } from "zod";
import { Authorization_Error } from "@/lib/auth/permissions";
import { Domain_Error } from "@/lib/errors";
import { Rate_Limit_Error } from "@/lib/security/rate_limit";

export type Action_Result<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; field_errors?: Record<string, string[]> };

/** Flattens Zod issues into `{ field: [messages] }` for forms. */
export function to_field_errors(error: z.ZodError): Record<string, string[]> {
  const field_errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    (field_errors[key] ??= []).push(issue.message);
  }
  return field_errors;
}

/**
 * Runs a Server Action body and converts failures into a safe result.
 * Unexpected errors are logged by NAME only (messages may contain data) and
 * reported to the user generically.
 */
export async function run_action<T>(body: () => Promise<T>): Promise<Action_Result<T>> {
  try {
    return { ok: true, data: await body() };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { ok: false, error: "Revisa los campos marcados.", field_errors: to_field_errors(error) };
    }
    if (error instanceof Domain_Error) {
      return { ok: false, error: error.public_message, field_errors: error.field_errors };
    }
    if (error instanceof Rate_Limit_Error) {
      return { ok: false, error: "Demasiadas solicitudes seguidas. Espera un momento e inténtalo de nuevo." };
    }
    if (error instanceof Authorization_Error) {
      return {
        ok: false,
        error:
          error.reason === "unauthenticated"
            ? "Tu sesión expiró. Vuelve a iniciar sesión."
            : "No tienes permiso para realizar esta acción.",
      };
    }
    // Next.js control-flow errors (redirect / notFound) must propagate.
    if (error instanceof Error && "digest" in error && String((error as { digest?: unknown }).digest).startsWith("NEXT_")) {
      throw error;
    }
    console.error("[action] unexpected error:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "Ocurrió un error inesperado. Inténtalo de nuevo." };
  }
}
