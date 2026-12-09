"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { App_Nav } from "@/components/layout/app_nav";

export function Mobile_Nav() {
  const [open, set_open] = useState(false);
  return (
    <Sheet open={open} onOpenChange={set_open}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir menú">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-4">
        <SheetHeader className="px-0">
          <SheetTitle>Organízate</SheetTitle>
        </SheetHeader>
        <App_Nav on_navigate={() => set_open(false)} />
      </SheetContent>
    </Sheet>
  );
}
