import type { Metadata } from "next";
import { Suspense } from "react";
import { Page_Header, Section_Card } from "@/components/shared/page_header";
import { Skeleton } from "@/components/ui/skeleton";
import { role_labels } from "@/lib/auth/labels";
import { has_permission, overridable_permissions } from "@/lib/auth/permissions";
import { require_firm_context_or_redirect, require_session } from "@/lib/auth/session";
import { Activity_List } from "@/modules/audit/components/activity_list";
import { list_audit_events } from "@/modules/audit/services/audit_query_service";
import { Account_Security } from "@/modules/auth/components/account_security";
import { Add_Member_Form } from "@/modules/law_firms/components/add_member_form";
import { Firm_Name_Form } from "@/modules/law_firms/components/firm_name_form";
import { Members_Table } from "@/modules/law_firms/components/members_table";
import { get_law_firm, list_members } from "@/modules/law_firms/services/law_firm_service";
import { Tags_Manager } from "@/modules/tags/components/tags_manager";
import { list_tags } from "@/modules/tags/services/tag_service";

export const metadata: Metadata = { title: "Configuración" };

async function Settings_Content() {
  const session = await require_session();
  const context = await require_firm_context_or_redirect();
  const can_manage_members = has_permission(context, "member.manage");
  const can_manage_tags = has_permission(context, "tag.manage");
  const [law_firm, members, audit_events, tags] = await Promise.all([
    get_law_firm(context),
    can_manage_members ? list_members(context) : Promise.resolve([]),
    has_permission(context, "audit.read") ? list_audit_events(context, { limit: 50 }) : Promise.resolve(null),
    can_manage_tags ? list_tags(context) : Promise.resolve([]),
  ]);

  return (
    <div className="grid gap-6">
      <Section_Card title="Mi cuenta" description={`${session.user.name} · ${session.user.email} · ${role_labels[context.role]} en ${law_firm.name}`}>
        <Account_Security />
      </Section_Card>

      {has_permission(context, "firm.settings") ? (
        <Section_Card title="Estudio jurídico" description="Zona horaria: America/Lima.">
          <Firm_Name_Form name={law_firm.name} />
        </Section_Card>
      ) : null}

      {can_manage_members ? (
        <Section_Card
          title="Miembros"
          description="Los nuevos miembros reciben un correo para definir su contraseña. Debe quedar al menos un administrador activo."
        >
          <div className="grid gap-6">
            <Add_Member_Form />
            <Members_Table
              members={members.map((member) => ({
                id: member.id,
                name: member.user.name,
                email: member.user.email,
                role: member.role,
                status: member.status,
                is_current_user: member.user.id === session.user.id,
                overridable: [...overridable_permissions[member.role]],
                granted_overrides: member.permission_overrides.filter((item) => item.granted).map((item) => item.permission),
              }))}
            />
          </div>
        </Section_Card>
      ) : null}

      {can_manage_tags ? (
        <Section_Card title="Etiquetas" description="Para clasificar personas y expedientes (por ejemplo: Prioritario, Urgente).">
          <Tags_Manager tags={tags} />
        </Section_Card>
      ) : null}

      {audit_events ? (
        <Section_Card title="Auditoría" description="Últimas 50 operaciones sensibles. No incluye datos personales.">
          <Activity_List events={audit_events} show_entity />
        </Section_Card>
      ) : null}
    </div>
  );
}

export default function Settings_Page() {
  return (
    <>
      <Page_Header title="Configuración" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Settings_Content />
      </Suspense>
    </>
  );
}
