"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Briefcase, LayoutDashboard, Search, Settings, UserPlus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { nav_items, type Nav_Item } from "@/components/layout/nav_items";

const icons: Record<Nav_Item["icon"], typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  search: Search,
  persons: Users,
  cases: Briefcase,
  quick: UserPlus,
  settings: Settings,
};

type Nav_Link_Props = { item: Nav_Item; on_navigate?: () => void };

function Nav_Link({ item, on_navigate, active }: Nav_Link_Props & { active: boolean }) {
  const Icon = icons[item.icon];
  return (
    <Link
      href={item.href}
      onClick={on_navigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        "focus-visible:ring-ring outline-none focus-visible:ring-2",
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {item.label}
    </Link>
  );
}

/** Reads the pathname; suspends on routes with dynamic params (Cache Components). */
function Active_Nav_Link(props: Nav_Link_Props) {
  const pathname = usePathname();
  const active = pathname === props.item.href || pathname.startsWith(`${props.item.href}/`);
  return <Nav_Link {...props} active={active} />;
}

export function App_Nav({ on_navigate }: { on_navigate?: () => void }) {
  return (
    <nav aria-label="Navegación principal" className="grid gap-1">
      {nav_items.map((item) => (
        <Suspense key={item.href} fallback={<Nav_Link item={item} on_navigate={on_navigate} active={false} />}>
          <Active_Nav_Link item={item} on_navigate={on_navigate} />
        </Suspense>
      ))}
    </nav>
  );
}
