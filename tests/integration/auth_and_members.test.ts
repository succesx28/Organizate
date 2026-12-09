import { randomUUID } from "node:crypto";
import { makeSignature } from "better-auth/crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth } from "@/lib/auth/auth";
import { resolve_firm_context } from "@/lib/auth/firm_context";
import { Authorization_Error } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db/prisma";
import { Domain_Error, Not_Found_Error } from "@/lib/errors";
import * as law_firm_service from "@/modules/law_firms/services/law_firm_service";
import { create_test_firm, create_test_member, create_test_user, reset_database } from "../support/test_factories";

async function session_headers(token: string): Promise<Headers> {
  const signature = await makeSignature(token, process.env.BETTER_AUTH_SECRET ?? "");
  return new Headers({ cookie: `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}` });
}

async function create_session(user_id: string, expires_at: Date) {
  const token = randomUUID().replace(/-/g, "");
  await prisma.session.create({ data: { id: randomUUID(), user_id, token, expires_at } });
  return token;
}

describe("sessions", () => {
  let user_id: string;

  beforeAll(async () => {
    await reset_database();
    user_id = (await create_test_user("session")).id;
  });

  it("accepts a valid session", async () => {
    const token = await create_session(user_id, new Date(Date.now() + 60 * 60 * 1000));
    const session = await auth.api.getSession({ headers: await session_headers(token) });
    expect(session?.user.id).toBe(user_id);
  });

  it("rejects an expired session", async () => {
    const token = await create_session(user_id, new Date(Date.now() - 1000));
    expect(await auth.api.getSession({ headers: await session_headers(token) })).toBeNull();
  });

  it("rejects a revoked (deleted) session", async () => {
    const token = await create_session(user_id, new Date(Date.now() + 60 * 60 * 1000));
    await prisma.session.deleteMany({ where: { token } });
    expect(await auth.api.getSession({ headers: await session_headers(token) })).toBeNull();
  });

  it("rejects a tampered cookie signature", async () => {
    const token = await create_session(user_id, new Date(Date.now() + 60 * 60 * 1000));
    const headers = new Headers({ cookie: `better-auth.session_token=${token}.firma-falsa` });
    expect(await auth.api.getSession({ headers })).toBeNull();
  });
});

describe("member management", () => {
  let firm_a: { id: string };
  let firm_b: { id: string };
  let admin_context: Awaited<ReturnType<typeof resolve_firm_context>>;
  let lawyer_member_id: string;
  let member_of_b_id: string;

  beforeAll(async () => {
    await reset_database();
    firm_a = await create_test_firm("Estudio Ficticio A");
    firm_b = await create_test_firm("Estudio Ficticio B");
    const admin = await create_test_user("admin");
    await create_test_member(firm_a.id, admin.id, "admin");
    lawyer_member_id = (await create_test_member(firm_a.id, (await create_test_user("lawyer")).id, "lawyer")).id;
    member_of_b_id = (await create_test_member(firm_b.id, (await create_test_user("b")).id, "admin")).id;
    admin_context = await resolve_firm_context(prisma, { user_id: admin.id });
  });

  afterAll(async () => {
    await reset_database();
    await prisma.$disconnect();
  });

  it("adds a new member and creates a user without password", async () => {
    const result = await law_firm_service.add_member(admin_context, { name: "Nuevo Ficticio", email: "nuevo@example.test", role: "assistant" });
    expect(result.needs_password).toBe(true);
    await expect(
      law_firm_service.add_member(admin_context, { name: "Nuevo Ficticio", email: "nuevo@example.test", role: "lawyer" }),
    ).rejects.toBeInstanceOf(Domain_Error);
  });

  it("prevents the last admin from demoting or disabling themselves", async () => {
    await expect(
      law_firm_service.change_member_role(admin_context, { member_id: admin_context.member_id, role: "lawyer" }),
    ).rejects.toBeInstanceOf(Domain_Error);
    await expect(
      law_firm_service.set_member_status(admin_context, { member_id: admin_context.member_id, status: "disabled" }),
    ).rejects.toBeInstanceOf(Domain_Error);
  });

  it("cannot manage members of another law firm", async () => {
    await expect(
      law_firm_service.change_member_role(admin_context, { member_id: member_of_b_id, role: "read_only" }),
    ).rejects.toBeInstanceOf(Not_Found_Error);
    await expect(
      law_firm_service.set_member_status(admin_context, { member_id: member_of_b_id, status: "disabled" }),
    ).rejects.toBeInstanceOf(Not_Found_Error);
  });

  it("only grants overrides allowed for the role and audits the change", async () => {
    await expect(
      law_firm_service.set_member_override(admin_context, { member_id: lawyer_member_id, permission: "member.manage", state: "grant" }),
    ).rejects.toBeInstanceOf(Domain_Error);
    await law_firm_service.set_member_override(admin_context, { member_id: lawyer_member_id, permission: "data.export", state: "grant" });
    const audit = await prisma.audit_log.findFirst({ where: { law_firm_id: firm_a.id, action: "member.permission_changed" } });
    expect(audit?.entity_id).toBe(lawyer_member_id);
  });

  it("a disabled member immediately loses access", async () => {
    const user = await create_test_user("temp");
    const member = await create_test_member(firm_a.id, user.id, "assistant");
    await law_firm_service.set_member_status(admin_context, { member_id: member.id, status: "disabled" });
    await expect(resolve_firm_context(prisma, { user_id: user.id })).rejects.toBeInstanceOf(Authorization_Error);
  });

  it("non-admins cannot manage members", async () => {
    const lawyer_context = { ...admin_context, role: "lawyer" as const, permissions: new Set(["person.read" as const]) };
    await expect(law_firm_service.list_members(lawyer_context)).rejects.toBeInstanceOf(Authorization_Error);
  });
});
