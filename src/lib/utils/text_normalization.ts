/** Collapses whitespace and trims. */
export function collapse_spaces(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Lowercase, without accents/diacritics and with single spaces. Used for search columns. */
export function normalize_search_text(value: string): string {
  return collapse_spaces(value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase());
}

/** "first last second" normalized, stored in `person.search_name`. */
export function build_person_search_name(input: {
  first_name: string;
  last_name: string;
  second_last_name?: string | null;
}): string {
  return normalize_search_text([input.first_name, input.last_name, input.second_last_name ?? ""].join(" "));
}

/** Uppercase without spaces; used for duplicate warnings on case numbers. */
export function normalize_case_number(value: string): string {
  return value.normalize("NFKC").toUpperCase().replace(/\s+/g, "");
}
