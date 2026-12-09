"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Check, ChevronsUpDown, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { auth_client } from "@/lib/auth/auth_client";
import { switch_law_firm } from "@/modules/law_firms/actions/law_firm_actions";

export type Account_Menu_Props = {
  user_name: string;
  user_email: string;
  role_label: string;
  active_law_firm_id: string;
  law_firms: { law_firm_id: string; law_firm_name: string }[];
};

export function Account_Menu(props: Account_Menu_Props) {
  const router = useRouter();
  const [pending, start_transition] = useTransition();
  const active_firm = props.law_firms.find((firm) => firm.law_firm_id === props.active_law_firm_id);

  function on_switch(law_firm_id: string) {
    if (law_firm_id === props.active_law_firm_id) return;
    start_transition(async () => {
      const result = await switch_law_firm({ law_firm_id });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Estudio activo cambiado.");
      router.push("/dashboard");
      router.refresh();
    });
  }

  async function on_sign_out() {
    await auth_client.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-auto max-w-[16rem] justify-between gap-2 py-1.5 text-left" disabled={pending}>
          <span className="grid min-w-0">
            <span className="truncate text-sm font-medium">{active_firm?.law_firm_name ?? "Estudio"}</span>
            <span className="text-muted-foreground truncate text-xs">{props.user_name} · {props.role_label}</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-60" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="grid">
          <span className="truncate">{props.user_name}</span>
          <span className="text-muted-foreground truncate text-xs font-normal">{props.user_email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">Estudio activo</DropdownMenuLabel>
        {props.law_firms.map((firm) => (
          <DropdownMenuItem key={firm.law_firm_id} onSelect={() => on_switch(firm.law_firm_id)}>
            <Check className={firm.law_firm_id === props.active_law_firm_id ? "size-4" : "size-4 opacity-0"} aria-hidden="true" />
            <span className="truncate">{firm.law_firm_name}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={on_sign_out}>
          <LogOut className="size-4" aria-hidden="true" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
