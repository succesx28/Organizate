import { Badge } from "@/components/ui/badge";
import { type Case_Status, case_status_labels } from "@/modules/cases/schemas/case_schemas";

const variants: Record<Case_Status, "default" | "secondary" | "outline"> = {
  active: "default",
  monitoring: "secondary",
  suspended: "outline",
  concluded: "outline",
  archived: "outline",
};

export function Case_Status_Badge({ status }: { status: Case_Status }) {
  return <Badge variant={variants[status]}>{case_status_labels[status]}</Badge>;
}
