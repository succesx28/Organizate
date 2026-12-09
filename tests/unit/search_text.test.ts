import { describe, expect, it } from "vitest";
import { build_snippet, to_boolean_query, to_fulltext_words } from "@/modules/search/services/search_text";

describe("search text helpers", () => {
  it("builds safe FULLTEXT boolean queries", () => {
    expect(to_fulltext_words('Terreno +"Carabayllo" -a* (x)')).toEqual(["terreno", "carabayllo"]);
    expect(to_boolean_query(["terreno", "carabayllo"])).toBe("+terreno* +carabayllo*");
  });
  it("extracts a snippet around an accent-insensitive match keeping the original text", () => {
    const text = `${"x ".repeat(100)}La denunciante entregó dinero en Carabayllo.`;
    const snippet = build_snippet(text, "entrego", 20);
    expect(snippet).toContain("entregó");
    expect(snippet?.startsWith("…")).toBe(true);
    expect(build_snippet(text, "inexistente")).toBeNull();
  });
});
