import { describe, expect, it } from "vitest";
import { generate_uuid_v7 } from "@/lib/utils/uuid_v7";

describe("generate_uuid_v7", () => {
  it("produces RFC 9562 v7 ids ordered by time", () => {
    const first = generate_uuid_v7(1_700_000_000_000);
    const second = generate_uuid_v7(1_700_000_000_001);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(first < second).toBe(true);
  });
});
