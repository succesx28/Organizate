import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolve_firm_context } from "@/lib/auth/firm_context";
import { prisma } from "@/lib/db/prisma";
import { case_fields_schema } from "@/modules/cases/schemas/case_schemas";
import * as case_service from "@/modules/cases/services/case_service";
import { get_dashboard_data } from "@/modules/dashboard/services/dashboard_service";
import { create_person_schema } from "@/modules/persons/schemas/person_schemas";
import * as person_service from "@/modules/persons/services/person_service";
import { global_search } from "@/modules/search/services/search_service";
import * as tag_service from "@/modules/tags/services/tag_service";
import { create_test_firm, create_test_member, create_test_user, reset_database } from "../support/test_factories";

type Context = Awaited<ReturnType<typeof resolve_firm_context>>;

describe("global search", () => {
  let lawyer_a: Context;
  let read_only_a: Context;
  let admin_b: Context;
  let person_id: string;
  let case_id: string;

  beforeAll(async () => {
    await reset_database();
    const firm_a = await create_test_firm("Estudio Ficticio A");
    const firm_b = await create_test_firm("Estudio Ficticio B");
    const users = await Promise.all(["lawyer", "reader", "admin_b"].map(create_test_user));
    await create_test_member(firm_a.id, users[0].id, "lawyer");
    await create_test_member(firm_a.id, users[1].id, "read_only");
    await create_test_member(firm_b.id, users[2].id, "admin");
    [lawyer_a, read_only_a, admin_b] = await Promise.all(users.map((user) => resolve_firm_context(prisma, { user_id: user.id })));

    person_id = (
      await person_service.create_person(
        lawyer_a,
        create_person_schema.parse({ first_name: "María José", last_name: "Núñez", document_type: "dni", document_number: "00003001" }),
      )
    ).id;
    case_id = (
      await case_service.create_case(
        lawyer_a,
        case_fields_schema.parse({
          case_number: "01234-2026-0-1801-JR-PE-02",
          subject: "Estafa ficticia",
          context: "La denunciante entregó dinero por un terreno inexistente en Carabayllo; existe contrato privado y recibos ficticios.",
        }),
      )
    ).id;
    // Same name and document in firm B: must never leak into firm A's results.
    await person_service.create_person(
      admin_b,
      create_person_schema.parse({ first_name: "María José", last_name: "Núñez", document_type: "dni", document_number: "00003001" }),
    );
  });

  afterAll(async () => {
    await reset_database();
    await prisma.$disconnect();
  });

  it("finds a person by exact DNI and returns it masked", async () => {
    const result = await global_search(lawyer_a, { query: "00003001" });
    expect(result.persons?.items).toMatchObject([{ id: person_id, masked_document: "******01", matched_by: "document" }]);
    expect(JSON.stringify(result)).not.toContain("00003001");
  });

  it("finds by name without accents and only within the firm", async () => {
    const result = await global_search(lawyer_a, { query: "maria nunez" });
    expect(result.persons?.items.map((item) => item.id)).toEqual([person_id]);
  });

  it("finds cases by words of the context (FULLTEXT) and returns a snippet", async () => {
    const result = await global_search(lawyer_a, { query: "terreno carabayllo" });
    expect(result.cases?.items.map((item) => item.id)).toEqual([case_id]);
    expect(result.cases?.items[0].snippet).toContain("terreno");
    expect((await global_search(admin_b, { query: "terreno carabayllo" })).cases?.total).toBe(0);
  });

  it("finds cases by partial number and by tag name", async () => {
    expect((await global_search(lawyer_a, { query: "01234-2026" })).cases?.items.map((item) => item.id)).toEqual([case_id]);
    const tag = await tag_service.create_tag(lawyer_a, { name: "Penal urgente", color: "red" });
    await tag_service.set_entity_tags(lawyer_a, { entity_type: "person", entity_id: person_id, tag_ids: [tag.id] });
    const by_tag = await global_search(lawyer_a, { query: "Penal urgente" });
    expect(by_tag.persons?.items).toMatchObject([{ id: person_id, matched_by: "tag" }]);
  });

  it("read-only members can search but get the same masked data", async () => {
    const result = await global_search(read_only_a, { query: "nunez" });
    expect(result.persons?.items[0].masked_document).toBe("******01");
  });

  it("dashboard counts only the active firm", async () => {
    const data = await get_dashboard_data(lawyer_a);
    expect(data.person_count).toBe(1);
    expect(data.open_cases).toBe(1);
    expect(data.status_counts.active).toBe(1);
  });
});
