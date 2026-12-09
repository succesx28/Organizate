import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolve_firm_context } from "@/lib/auth/firm_context";
import { Authorization_Error } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db/prisma";
import { Domain_Error, Not_Found_Error } from "@/lib/errors";
import { case_fields_schema } from "@/modules/cases/schemas/case_schemas";
import * as case_service from "@/modules/cases/services/case_service";
import * as participant_service from "@/modules/participants/services/participant_service";
import { create_person_schema } from "@/modules/persons/schemas/person_schemas";
import * as person_service from "@/modules/persons/services/person_service";
import * as tag_service from "@/modules/tags/services/tag_service";
import { create_test_firm, create_test_member, create_test_person, create_test_user, reset_database } from "../support/test_factories";

type Context = Awaited<ReturnType<typeof resolve_firm_context>>;

describe("cases, participants and tags", () => {
  let lawyer_a: Context;
  let assistant_a: Context;
  let admin_b: Context;
  let case_id: string;
  let person_a_id: string;
  let person_b_id: string;

  beforeAll(async () => {
    await reset_database();
    const firm_a = await create_test_firm("Estudio Ficticio A");
    const firm_b = await create_test_firm("Estudio Ficticio B");
    const users = await Promise.all(["lawyer", "assistant", "admin_b"].map(create_test_user));
    await create_test_member(firm_a.id, users[0].id, "lawyer");
    await create_test_member(firm_a.id, users[1].id, "assistant");
    await create_test_member(firm_b.id, users[2].id, "admin");
    [lawyer_a, assistant_a, admin_b] = await Promise.all(users.map((user) => resolve_firm_context(prisma, { user_id: user.id })));
    person_a_id = (await create_test_person(firm_a.id, users[0].id, "00002001")).id;
    person_b_id = (await create_test_person(firm_b.id, users[2].id, "00002002")).id;
    case_id = (
      await case_service.create_case(
        lawyer_a,
        case_fields_schema.parse({ case_number: "00123-2026-0-1801-JR-CI-01", subject: "Desalojo ficticio", context: "Hechos ficticios" }),
      )
    ).id;
  });

  afterAll(async () => {
    await reset_database();
    await prisma.$disconnect();
  });

  it("finds cases by number regardless of spaces/case and warns about repeated numbers", async () => {
    const result = await case_service.list_cases(lawyer_a, { query: "00123-2026-0-1801-jr" });
    expect(result.cases.map((item) => item.id)).toEqual([case_id]);
    const same = await case_service.find_cases_with_same_number(lawyer_a, { case_number: " 00123-2026-0-1801-jr-ci-01 " });
    expect(same.map((item) => item.id)).toEqual([case_id]);
    expect(await case_service.find_cases_with_same_number(admin_b, { case_number: "00123-2026-0-1801-JR-CI-01" })).toEqual([]);
  });

  it("assistants cannot create cases by default", async () => {
    await expect(case_service.create_case(assistant_a, case_fields_schema.parse({ case_number: "999-2026" }))).rejects.toBeInstanceOf(Authorization_Error);
  });

  it("adds participants, rejects duplicate roles and allows a second distinct role", async () => {
    await participant_service.add_participant(assistant_a, { case_id, person_id: person_a_id, role: "plaintiff", notes: null });
    await expect(
      participant_service.add_participant(lawyer_a, { case_id, person_id: person_a_id, role: "plaintiff", notes: null }),
    ).rejects.toBeInstanceOf(Domain_Error);
    await participant_service.add_participant(lawyer_a, { case_id, person_id: person_a_id, role: "representative", notes: null });
    const detail = await case_service.get_case_detail(lawyer_a, case_id);
    expect(detail.participants.map((item) => item.role).sort()).toEqual(["plaintiff", "representative"]);
    expect(detail.participants[0].person.masked_document).toBe("******01");
    const person_cases = await case_service.list_person_cases(lawyer_a, person_a_id);
    expect(person_cases).toHaveLength(2);
  });

  it("cannot link a person from another firm, nor touch another firm's case", async () => {
    await expect(
      participant_service.add_participant(lawyer_a, { case_id, person_id: person_b_id, role: "defendant", notes: null }),
    ).rejects.toBeInstanceOf(Not_Found_Error);
    await expect(
      participant_service.add_participant(admin_b, { case_id, person_id: person_b_id, role: "defendant", notes: null }),
    ).rejects.toBeInstanceOf(Not_Found_Error);
    await expect(case_service.get_case_detail(admin_b, case_id)).rejects.toBeInstanceOf(Not_Found_Error);
    // The database itself rejects a cross-firm link even if the service were bypassed.
    const firm_a_id = lawyer_a.law_firm_id;
    await expect(
      prisma.case_participant.create({ data: { law_firm_id: firm_a_id, case_id, person_id: person_b_id, role: "defendant" } }),
    ).rejects.toThrow();
  });

  it("changes a role and removes a participant with audit", async () => {
    const detail = await case_service.get_case_detail(lawyer_a, case_id);
    const representative = detail.participants.find((item) => item.role === "representative")!;
    await expect(participant_service.change_participant_role(lawyer_a, { participant_id: representative.id, role: "plaintiff" })).rejects.toBeInstanceOf(Domain_Error);
    await participant_service.change_participant_role(lawyer_a, { participant_id: representative.id, role: "third_party" });
    await participant_service.remove_participant(lawyer_a, { participant_id: representative.id });
    const actions = (await prisma.audit_log.findMany({ where: { entity_id: case_id }, select: { action: true } })).map((row) => row.action);
    expect(actions).toEqual(expect.arrayContaining(["case.created", "participant.added", "participant.role_changed", "participant.removed"]));
    await expect(participant_service.remove_participant(admin_b, { participant_id: detail.participants[0].id })).rejects.toBeInstanceOf(Not_Found_Error);
  });

  it("quick register creates the person and the link atomically", async () => {
    const person = await person_service.create_person(
      assistant_a,
      create_person_schema.parse({ first_name: "Luis", last_name: "Ficticio", document_type: "dni", document_number: "00002003" }),
      { case_id, role: "defendant" },
    );
    expect(await prisma.case_participant.count({ where: { person_id: person.id, case_id } })).toBe(1);
    // A link to a case of another firm fails and creates nothing.
    await expect(
      person_service.create_person(
        admin_b,
        create_person_schema.parse({ first_name: "Eva", last_name: "Ficticia", document_type: "dni", document_number: "00002004" }),
        { case_id, role: "defendant" },
      ),
    ).rejects.toBeInstanceOf(Not_Found_Error);
    expect(await prisma.person.count({ where: { search_name: { contains: "eva" } } })).toBe(0);
  });

  it("manages tags per firm and filters cases by tag", async () => {
    const tag = await tag_service.create_tag(lawyer_a, { name: "Urgente", color: "red" });
    await expect(tag_service.create_tag(lawyer_a, { name: "Urgente", color: "red" })).rejects.toBeInstanceOf(Domain_Error);
    await expect(tag_service.create_tag(assistant_a, { name: "Otra", color: "gray" })).rejects.toBeInstanceOf(Authorization_Error);
    await tag_service.set_entity_tags(lawyer_a, { entity_type: "legal_case", entity_id: case_id, tag_ids: [tag.id] });
    expect((await case_service.list_cases(lawyer_a, { tag_id: tag.id })).cases.map((item) => item.id)).toEqual([case_id]);
    // Another firm cannot use this tag.
    const other_case = await case_service.create_case(admin_b, case_fields_schema.parse({ case_number: "555-2026" }));
    await expect(
      tag_service.set_entity_tags(admin_b, { entity_type: "legal_case", entity_id: other_case.id, tag_ids: [tag.id] }),
    ).rejects.toBeInstanceOf(Not_Found_Error);
    expect((await tag_service.list_tags(admin_b)).length).toBe(0);
  });

  it("archives a case and hides it from the open list", async () => {
    await expect(case_service.set_case_archived(assistant_a, { case_id, archived: true })).rejects.toBeInstanceOf(Authorization_Error);
    await case_service.set_case_archived(lawyer_a, { case_id, archived: true });
    expect((await case_service.list_cases(lawyer_a, {})).cases.some((item) => item.id === case_id)).toBe(false);
    expect((await case_service.list_cases(lawyer_a, { status: "all" })).cases.some((item) => item.id === case_id)).toBe(true);
  });
});
