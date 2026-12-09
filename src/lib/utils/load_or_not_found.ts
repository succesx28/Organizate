import "server-only";
import { notFound } from "next/navigation";
import { Not_Found_Error } from "@/lib/errors";

/** Converts "missing or belongs to another law firm" into a 404 page. */
export async function load_or_not_found<T>(loader: () => Promise<T>): Promise<T> {
  try {
    return await loader();
  } catch (error) {
    if (error instanceof Not_Found_Error) notFound();
    throw error;
  }
}
