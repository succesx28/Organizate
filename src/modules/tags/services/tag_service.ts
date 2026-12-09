import "server-only";
import type { Firm_Context } from "@/lib/auth/firm_context";
import { require_permission } from "@/lib/auth/permissions";
import { tenant_db } from "@/lib/db/prisma";
import { Domain_Error, Not_Found_Error } from "@/lib/errors";
import { record_audit_event } from "@/modules/audit/services/audit_service";
import { type Tag_Color, to_tag_color } from "@/modules/tags/schemas/tag_schemas";

export type Tag_Item = { id: string; name: string; color: Tag_Color };

export async function list_tags(context: Firm_Context): Promise<(Tag_Item & { usage: number })[]> {
  const rows = await tenant_db.tag.findMany({
    where: { law_firm_id: context.law_firm_id },
    orderBy: { name: "asc" },
    select: { id: true, name: true, color: true, _count: { select: { persons: true, cases: true } } },
  });
  return rows.map((row) => ({ id: row.id, name: row.name, color: to_tag_color(row.color), usage: row._count.persons + row._count.cases }));
}

export async function create_tag(context: Firm_Context, input: { name: string; color: Tag_Color }) {
  require_permission(context, "tag.manage");
  try {
    return await tenant_db.$transaction(async (tx) => {
      const tag = await tx.tag.create({ data: { law_firm_id: context.law_firm_id, name: input.name, color: input.color }, select: { id: true } });
      await record_audit_event(tx, context, { action: "tag.created", entity_type: "tag", entity_id: tag.id });
      return tag;
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") throw new Domain_Error("Ya existe una etiqueta con ese nombre.", { name: ["Nombre en uso."] });
    throw error;
  }
}

export async function delete_tag(context: Firm_Context, input: { tag_id: string }) {
  require_permission(context, "tag.manage");
  await tenant_db.$transaction(async (tx) => {
    // Links are removed by ON DELETE CASCADE.
    const result = await tx.tag.deleteMany({ where: { id: input.tag_id, law_firm_id: context.law_firm_id } });
    if (result.count !== 1) throw new Not_Found_Error();
    await record_audit_event(tx, context, { action: "tag.deleted", entity_type: "tag", entity_id: input.tag_id });
  });
}

/** Replaces the tags of a person or case with `tag_ids` (all must belong to the active firm). */
export async function set_entity_tags(
  context: Firm_Context,
  input: { entity_type: "person" | "legal_case"; entity_id: string; tag_ids: string[] },
) {
  require_permission(context, input.entity_type === "person" ? "person.update" : "case.update");
  const law_firm_id = context.law_firm_id;
  const tag_ids = [...new Set(input.tag_ids)];
  const [entity, valid_tags] = await Promise.all([
    input.entity_type === "person"
      ? tenant_db.person.findFirst({ where: { id: input.entity_id, law_firm_id }, select: { id: true } })
      : tenant_db.legal_case.findFirst({ where: { id: input.entity_id, law_firm_id }, select: { id: true } }),
    tenant_db.tag.count({ where: { law_firm_id, id: { in: tag_ids } } }),
  ]);
  if (!entity || valid_tags !== tag_ids.length) throw new Not_Found_Error();

  await tenant_db.$transaction(async (tx) => {
    if (input.entity_type === "person") {
      await tx.person_tag.deleteMany({ where: { law_firm_id, person_id: input.entity_id } });
      if (tag_ids.length) await tx.person_tag.createMany({ data: tag_ids.map((tag_id) => ({ law_firm_id, person_id: input.entity_id, tag_id })) });
    } else {
      await tx.case_tag.deleteMany({ where: { law_firm_id, case_id: input.entity_id } });
      if (tag_ids.length) await tx.case_tag.createMany({ data: tag_ids.map((tag_id) => ({ law_firm_id, case_id: input.entity_id, tag_id })) });
    }
    await record_audit_event(tx, context, {
      action: "tags.changed",
      entity_type: input.entity_type,
      entity_id: input.entity_id,
      metadata: { tag_count: tag_ids.length },
    });
  });
}
