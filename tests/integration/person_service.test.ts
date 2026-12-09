import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolve_firm_context } from "@/lib/auth/firm_context";
import { Authorization_Error } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db/prisma";
import { Domain_Error, Not_Found_Error } from "@/lib/errors";
import { create_person_schema, update_person_schema } from "@/modules/persons/schemas/person_schemas";
import * as person_service from "@/modules/persons/services/person_service";
import { create_test_firm, create_test_member, create_test_user, reset_database } from "../support/test_factories";

type Context = Awaited<ReturnType<typeof resolve_firm_context>>;

const base_person = {
  first_name: "Ana Ficticia",
  last_name: "Pérez",
  second_last_name: "Prueba",
  document_type: "dni" as const,
  document_number: "00001234",
  phone: "900 000 001",
  birth_date: "1990-01-01",
};

describe("person service", () => {
  let lawyer_a: Context;
  let read_only_a: Context;
  let admin_b: Context;
  let person_id: string;

  beforeAll(async () => {
    await reset_database();
    const firm_a = await create_test_firm("Estudio Ficticio A");
    const firm_b = await create_test_firm("Estudio Ficticio B");
    const users = await Promise.all(["lawyer", "reader", "admin_b"].map(create_test_user));
    await create_test_member(firm_a.id, users[0].id, "lawyer");
    await create_test_member(firm_a.id, users[1].id, "read_only");
    await create_test_member(firm_b.id, users[2].id, "admin");
    [lawyer_a, read_only_a, admin_b] = await Promise.all(users.map((user) => resolve_firm_context(prisma, { user_id: user.id })));
    person_id = (await person_service.create_person(lawyer_a, create_person_schema.parse(base_person))).id;
  });

  afterAll(async () => {
    await reset_database();
    await prisma.$disconnect();
  });

  it("stores protected fields encrypted, never in plain text", async () => {
    const row = await prisma.person.findUniqueOrThrow({ where: { id: person_id } });
    expect(row.document_number_ciphertext).toMatch(/^v1:/);
    expect(row.document_number_ciphertext).not.toContain("00001234");
    expect(row.phone_ciphertext).toMatch(/^v1:/);
    expect(row.document_number_suffix).toBe("34");
    expect(row.search_name).toBe("ana ficticia perez prueba");
  });

  it("finds by exact document (formatted differently) and by name without accents", async () => {
    const by_document = await person_service.list_persons(lawyer_a, { query: "0000-1234" });
    expect(by_document.persons.map((p) => p.id)).toEqual([person_id]);
    expect(by_document.persons[0].masked_document).toBe("******34");
    const by_name = await person_service.list_persons(lawyer_a, { query: "perez ana" });
    expect(by_name.persons.map((p) => p.id)).toEqual([person_id]);
    const partial_document = await person_service.list_persons(lawyer_a, { query: "000012" });
    expect(partial_document.total).toBe(0);
  });

  it("rejects the same document twice in a firm but allows it in another firm", async () => {
    await expect(person_service.create_person(lawyer_a, create_person_schema.parse(base_person))).rejects.toBeInstanceOf(Domain_Error);
    await expect(person_service.create_person(admin_b, create_person_schema.parse(base_person))).resolves.toHaveProperty("id");
  });

  it("detects duplicates by document and by name", async () => {
    const by_document = await person_service.find_duplicate_candidates(lawyer_a, { document_type: "dni", document_number: "00001234" });
    expect(by_document).toMatchObject([{ id: person_id, reason: "same_document" }]);
    const by_name = await person_service.find_duplicate_candidates(lawyer_a, {
      document_type: "dni",
      document_number: "",
      first_name: "ANA FICTICIA",
      last_name: "perez",
      second_last_name: "prueba",
    });
    expect(by_name).toMatchObject([{ id: person_id, reason: "same_name" }]);
  });

  it("never exposes another firm's persons", async () => {
    await expect(person_service.get_person_detail(admin_b, person_id)).rejects.toBeInstanceOf(Not_Found_Error);
    await expect(person_service.reveal_person_field(admin_b, { person_id, field: "document_number" })).rejects.toBeInstanceOf(Not_Found_Error);
    await expect(person_service.set_person_archived(admin_b, { person_id, archived: true })).rejects.toBeInstanceOf(Not_Found_Error);
    const search = await person_service.list_persons(admin_b, { query: "perez" });
    expect(search.persons.every((p) => p.id !== person_id)).toBe(true);
  });

  it("reveals a field only with permission and audits it without the value", async () => {
    await expect(person_service.reveal_person_field(read_only_a, { person_id, field: "document_number" })).rejects.toBeInstanceOf(Authorization_Error);
    expect(await person_service.reveal_person_field(lawyer_a, { person_id, field: "document_number" })).toBe("00001234");
    expect(await person_service.reveal_person_field(lawyer_a, { person_id, field: "birth_date" })).toBe("1990-01-01");
    const events = await prisma.audit_log.findMany({ where: { entity_id: person_id, action: "person.field_revealed" } });
    expect(events).toHaveLength(2);
    expect(JSON.stringify(events)).not.toContain("00001234");
    expect(JSON.stringify(events)).not.toContain("1990");
  });

  it("requires confirmation to change the identity document", async () => {
    const input = {
      person_id,
      first_name: "Ana Ficticia",
      last_name: "Pérez",
      second_last_name: "Prueba",
      new_document: { document_type: "dni" as const, document_number: "00005678" },
    };
    await expect(person_service.update_person(lawyer_a, update_person_schema.parse(input))).rejects.toBeInstanceOf(Domain_Error);
    await person_service.update_person(lawyer_a, update_person_schema.parse({ ...input, confirm_identity_change: true, protected_changes: { phone: null } }));
    expect(await person_service.reveal_person_field(lawyer_a, { person_id, field: "document_number" })).toBe("00005678");
    const row = await prisma.person.findUniqueOrThrow({ where: { id: person_id } });
    expect(row.phone_ciphertext).toBeNull();
    expect(row.document_number_suffix).toBe("78");
    expect(await prisma.audit_log.count({ where: { entity_id: person_id, action: "person.identity_changed" } })).toBe(1);
  });

  it("archives and restores without deleting", async () => {
    await expect(person_service.set_person_archived(read_only_a, { person_id, archived: true })).rejects.toBeInstanceOf(Authorization_Error);
    await person_service.set_person_archived(lawyer_a, { person_id, archived: true });
    expect((await person_service.list_persons(lawyer_a, {})).persons.some((p) => p.id === person_id)).toBe(false);
    expect((await person_service.list_persons(lawyer_a, { status: "archived" })).persons.map((p) => p.id)).toEqual([person_id]);
    await person_service.set_person_archived(lawyer_a, { person_id, archived: false });
    expect((await person_service.list_persons(lawyer_a, {})).persons.some((p) => p.id === person_id)).toBe(true);
  });

  it("read-only members cannot create persons", async () => {
    await expect(
      person_service.create_person(read_only_a, create_person_schema.parse({ ...base_person, document_number: "00009999" })),
    ).rejects.toBeInstanceOf(Authorization_Error);
  });
});
