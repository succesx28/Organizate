import { format_date_time } from "@/lib/utils/format";
import type { Audit_Event_Row } from "@/modules/audit/services/audit_query_service";
import { audit_action_labels, audit_entity_labels } from "@/modules/audit/audit_labels";

/** Activity feed without personal data (only who, what kind of action and when). */
export function Activity_List({ events, show_entity = false }: { events: Audit_Event_Row[]; show_entity?: boolean }) {
  if (events.length === 0) return <p className="text-muted-foreground text-sm">Sin actividad registrada.</p>;
  return (
    <ol className="grid gap-2">
      {events.map((event) => (
        <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b pb-2 text-sm last:border-0">
          <span>
            <span className="font-medium">{event.user_name ?? "Sistema"}</span>{" "}
            {(audit_action_labels[event.action] ?? event.action).toLowerCase()}
            {show_entity ? <span className="text-muted-foreground"> · {audit_entity_labels[event.entity_type] ?? event.entity_type}</span> : null}
          </span>
          <time className="text-muted-foreground whitespace-nowrap text-xs" dateTime={event.created_at.toISOString()}>
            {format_date_time(event.created_at)}
          </time>
        </li>
      ))}
    </ol>
  );
}
