import { Fragment } from "react";
import { normalize_search_text } from "@/lib/utils/text_normalization";
import { to_comparable_chars } from "@/modules/search/services/search_text";

/** Highlights the query words inside `text` (accent and case insensitive). */
export function Highlight({ text, query }: { text: string; query: string }) {
  const words = normalize_search_text(query).split(" ").filter((word) => word.length >= 2);
  if (words.length === 0) return <>{text}</>;
  const { chars, comparable } = to_comparable_chars(text);
  const marked = new Array<boolean>(chars.length).fill(false);
  for (const word of words) {
    let index = comparable.indexOf(word);
    while (index >= 0) {
      for (let offset = 0; offset < word.length; offset += 1) marked[index + offset] = true;
      index = comparable.indexOf(word, index + word.length);
    }
  }
  const parts: { text: string; mark: boolean }[] = [];
  chars.forEach((char, index) => {
    const last = parts.at(-1);
    if (last && last.mark === marked[index]) last.text += char;
    else parts.push({ text: char, mark: marked[index] });
  });
  return (
    <>
      {parts.map((part, index) =>
        part.mark ? (
          <mark key={index} className="rounded-sm bg-amber-200/70 px-0.5 text-inherit dark:bg-amber-500/40">{part.text}</mark>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}
