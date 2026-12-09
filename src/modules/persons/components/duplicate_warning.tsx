import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import type { Duplicate_Candidate } from "@/modules/persons/services/person_service";

export function Duplicate_Warning({ candidates }: { candidates: Duplicate_Candidate[] }) {
  if (candidates.length === 0) return null;
  const same_document = candidates.some((candidate) => candidate.reason === "same_document");
  return (
    <div role="status" className="rounded-lg border border-amber-500/50 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
      <p className="flex items-center gap-2 font-medium">
        <TriangleAlert className="size-4" aria-hidden="true" />
        {same_document ? "Ya existe una persona con este documento" : "Posible duplicado: hay personas con el mismo nombre"}
      </p>
      <p className="mt-1">
        {same_document
          ? "No se puede registrar dos veces el mismo documento. Usa la ficha existente."
          : "Un nombre igual no significa que sea la misma persona. Revisa antes de continuar."}
      </p>
      <ul className="mt-2 grid gap-1">
        {candidates.map((candidate) => (
          <li key={candidate.id}>
            <Link href={`/persons/${candidate.id}`} target="_blank" className="font-medium underline underline-offset-4">
              {candidate.full_name}
            </Link>{" "}
            <span className="font-mono">{candidate.masked_document}</span>
            {candidate.archived ? " · archivada" : ""} · {candidate.reason === "same_document" ? "mismo documento" : "mismo nombre"}
          </li>
        ))}
      </ul>
    </div>
  );
}
