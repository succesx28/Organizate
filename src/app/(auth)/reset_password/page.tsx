import type { Metadata } from "next";
import { Suspense } from "react";
import { Reset_Password_Form } from "@/modules/auth/components/reset_password_form";

export const metadata: Metadata = { title: "Definir contraseña" };

export default function Reset_Password_Page() {
  return (
    <Suspense>
      <Reset_Password_Form />
    </Suspense>
  );
}
