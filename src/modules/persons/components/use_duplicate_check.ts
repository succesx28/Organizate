"use client";

import { useCallback, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { check_person_duplicates } from "@/modules/persons/actions/person_actions";
import type { Create_Person_Form, Create_Person_Input } from "@/modules/persons/schemas/person_schemas";
import type { Duplicate_Candidate } from "@/modules/persons/services/person_service";

/** Runs the server-side duplicate check when identity fields lose focus. */
export function useDuplicate_Check(form: UseFormReturn<Create_Person_Form, unknown, Create_Person_Input>) {
  const [candidates, set_candidates] = useState<Duplicate_Candidate[]>([]);
  const last_key = useRef("");

  const run_check = useCallback(async () => {
    const values = form.getValues();
    const key = [values.document_type, values.document_number, values.first_name, values.last_name, values.second_last_name].join("|");
    if (key === last_key.current) return;
    last_key.current = key;
    const result = await check_person_duplicates({
      document_type: values.document_type,
      document_number: values.document_number,
      first_name: values.first_name,
      last_name: values.last_name,
      second_last_name: values.second_last_name || undefined,
    });
    if (result.ok) set_candidates(result.data);
  }, [form]);

  return { candidates, run_check };
}
