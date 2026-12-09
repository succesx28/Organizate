/**
 * Development seed. ONLY fictitious, clearly identified data ("Ficticio",
 * @example.test emails, document numbers in the 0000xxxx range).
 * Refuses to run in production. Idempotent: does nothing if the seed firms exist.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { create_field_cipher } from "../src/lib/encryption/field_cipher";
import { create_lookup_hasher } from "../src/lib/encryption/lookup_hash";
import { parse_server_env } from "../src/lib/env_schema";
import { generate_uuid_v7 } from "../src/lib/utils/uuid_v7";
import { build_person_search_name, normalize_case_number } from "../src/lib/utils/text_normalization";
import { build_protected_person_columns } from "../src/modules/persons/services/person_protected_fields";

const seed_password = "Ficticio-2026!";

const env = parse_server_env(process.env);
if (env.APP_ENV === "production") {
  console.error("[seed] refusing to seed a production environment");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(env.DATABASE_URL) });
const cipher = create_field_cipher({ key_ring: env.FIELD_ENCRYPTION_KEYS, active_key_id: env.FIELD_ENCRYPTION_ACTIVE_KEY_ID });
const hash_document = create_lookup_hasher(env.LOOKUP_HMAC_KEY);

type Seed_Role = "admin" | "lawyer" | "assistant" | "read_only";

async function create_user(email: string, name: string, password_hash: string) {
  const user_id = randomUUID();
  await prisma.user.create({
    data: {
      id: user_id,
      name,
      email,
      email_verified: true,
      accounts: {
        create: { id: randomUUID(), account_id: user_id, provider_id: "credential", password: password_hash },
      },
    },
  });
  return user_id;
}

async function seed_firm(input: {
  name: string;
  slug: string;
  members: { role: Seed_Role; label: string }[];
  number_offset: number;
  password_hash: string;
}) {
  const firm = await prisma.law_firm.create({ data: { name: input.name } });
  const user_ids: string[] = [];
  for (const member of input.members) {
    const user_id = await create_user(
      `${member.label}.${input.slug}@example.test`,
      `${member.label[0]!.toUpperCase()}${member.label.slice(1)} Ficticio ${input.slug}`,
      input.password_hash,
    );
    await prisma.law_firm_member.create({ data: { law_firm_id: firm.id, user_id, role: member.role } });
    user_ids.push(user_id);
  }
  const creator = user_ids[0]!;

  const names = [
    ["Ana", "Ficticia", "Uno"],
    ["Bruno", "Ficticio", "Dos"],
    ["Carla", "Ficticia", "Tres"],
    ["Diego", "Ficticio", "Cuatro"],
    ["Elena", "Ficticia", "Cinco"],
    ["Fabio", "Ficticio", "Seis"],
  ] as const;

  const person_ids: string[] = [];
  for (const [index, [first_name, last_name, second_last_name]] of names.entries()) {
    const person_id = generate_uuid_v7();
    const document_number = String(input.number_offset + index + 1).padStart(8, "0");
    await prisma.person.create({
      data: {
        id: person_id,
        law_firm_id: firm.id,
        first_name,
        last_name,
        second_last_name,
        search_name: build_person_search_name({ first_name, last_name, second_last_name }),
        document_type: "dni",
        ...build_protected_person_columns(
          { cipher, hash_document },
          { law_firm_id: firm.id, person_id },
          { document_type: "dni", document_number, phone: "900000000", address: "Dirección ficticia 123" },
        ),
        notes: "Registro ficticio de demostración.",
        created_by_user_id: creator,
      },
    });
    person_ids.push(person_id);
  }

  const cases = [
    { number: `0010${input.number_offset}-2026-0-1801-JR-FC-01`, subject: "Alimentos", specialty: "Familia" },
    { number: `0020${input.number_offset}-2026-0-1801-JR-CI-02`, subject: "Desalojo", specialty: "Civil" },
    { number: `0030${input.number_offset}-2025-0-1801-JR-PE-03`, subject: "Hurto", specialty: "Penal" },
  ];
  const tag = await prisma.tag.create({ data: { law_firm_id: firm.id, name: "Prioritario", color: "red" } });

  for (const [index, item] of cases.entries()) {
    const legal_case = await prisma.legal_case.create({
      data: {
        law_firm_id: firm.id,
        case_number: item.number,
        case_number_normalized: normalize_case_number(item.number),
        judicial_district: "Lima",
        court: "Juzgado ficticio",
        specialty: item.specialty,
        subject: item.subject,
        description: `Expediente ficticio de ${item.subject.toLowerCase()}.`,
        context: `Proceso ficticio de ${item.subject.toLowerCase()} entre las partes de demostración.`,
        status: index === 2 ? "archived" : "active",
        archived_at: index === 2 ? new Date() : null,
        created_by_user_id: creator,
      },
    });
    await prisma.case_participant.createMany({
      data: [
        { law_firm_id: firm.id, case_id: legal_case.id, person_id: person_ids[index * 2]!, role: "plaintiff" },
        { law_firm_id: firm.id, case_id: legal_case.id, person_id: person_ids[index * 2 + 1]!, role: "defendant" },
      ],
    });
    if (index === 0) {
      await prisma.case_tag.create({ data: { law_firm_id: firm.id, case_id: legal_case.id, tag_id: tag.id } });
    }
  }
}

async function run_seed(): Promise<void> {
  const existing = await prisma.law_firm.findFirst({ where: { name: "Estudio Ficticio Alfa" } });
  if (existing) {
    console.info("[seed] seed data already present, nothing to do");
    return;
  }
  const password_hash = await hashPassword(seed_password);
  await seed_firm({
    name: "Estudio Ficticio Alfa",
    slug: "alfa",
    number_offset: 0,
    password_hash,
    members: [
      { role: "admin", label: "admin" },
      { role: "lawyer", label: "abogado" },
      { role: "assistant", label: "asistente" },
      { role: "read_only", label: "lectura" },
    ],
  });
  await seed_firm({
    name: "Estudio Ficticio Beta",
    slug: "beta",
    number_offset: 100,
    password_hash,
    members: [
      { role: "admin", label: "admin" },
      { role: "lawyer", label: "abogado" },
    ],
  });
  console.info("[seed] created 2 fictitious law firms (alfa, beta). Users: <role>.<firm>@example.test");
}

run_seed()
  .catch((error: unknown) => {
    console.error("[seed] failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
