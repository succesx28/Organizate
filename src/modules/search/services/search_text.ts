import { normalize_search_text } from "@/lib/utils/text_normalization";

/** Words usable in a MySQL FULLTEXT boolean query (letters/digits only, ≥3 chars, max 8). */
export function to_fulltext_words(query: string): string[] {
  return normalize_search_text(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 3)
    .slice(0, 8);
}

/** `+word*` for each word: every word must appear (prefix match). */
export function to_boolean_query(words: string[]): string {
  return words.map((word) => `+${word}*`).join(" ");
}

/** One comparable (lowercase, accentless) character per original character, so indexes line up. */
export function to_comparable_chars(text: string): { chars: string[]; comparable: string } {
  const chars = Array.from(text.normalize("NFC"));
  const comparable = chars.map((char) => char.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()[0] ?? " ").join("");
  return { chars, comparable };
}

/**
 * Short excerpt of `text` around the first query word (accent/case
 * insensitive), so a result shows why it matched without dumping the context.
 */
export function build_snippet(text: string | null, query: string, radius = 80): string | null {
  if (!text) return null;
  const words = normalize_search_text(query).split(" ").filter((word) => word.length >= 2);
  const { chars, comparable } = to_comparable_chars(text);
  const positions = words.map((word) => comparable.indexOf(word)).filter((index) => index >= 0);
  if (positions.length === 0) return null;
  const position = Math.min(...positions);
  const start = Math.max(0, position - radius);
  const end = Math.min(chars.length, position + radius);
  const excerpt = chars.slice(start, end).join("").replace(/\s+/g, " ").trim();
  return `${start > 0 ? "…" : ""}${excerpt}${end < chars.length ? "…" : ""}`;
}
