import { list_active_memberships } from "@/lib/auth/firm_context";
import { role_labels } from "@/lib/auth/labels";
import { require_firm_context_or_redirect, require_session } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { Account_Menu } from "@/components/layout/account_menu";

/** Server part of the account menu: reads the session and memberships. */
export async function Account_Menu_Loader() {
  const session = await require_session();
  const context = await require_firm_context_or_redirect();
  const law_firms = await list_active_memberships(prisma, session.user.id);
  return (
    <Account_Menu
      user_name={session.user.name}
      user_email={session.user.email}
      role_label={role_labels[context.role]}
      active_law_firm_id={context.law_firm_id}
      law_firms={law_firms.map(({ law_firm_id, law_firm_name }) => ({ law_firm_id, law_firm_name }))}
    />
  );
}
