"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import type { Action_Result } from "@/lib/actions/action_result";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** Button that asks for confirmation before running a server action. */
export function Confirm_Action_Button(props: {
  label: string;
  title: string;
  description: string;
  confirm_label: string;
  success_message: string;
  action: () => Promise<Action_Result<unknown>>;
  variant?: "outline" | "destructive" | "ghost";
  redirect_to?: string;
}) {
  const router = useRouter();
  const [pending, start_transition] = useTransition();

  function run() {
    start_transition(async () => {
      const result = await props.action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(props.success_message);
      if (props.redirect_to) router.push(props.redirect_to);
      router.refresh();
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={props.variant ?? "outline"} disabled={pending}>{props.label}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{props.title}</AlertDialogTitle>
          <AlertDialogDescription>{props.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={run}>{props.confirm_label}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
