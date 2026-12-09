import type { Metadata } from "next";
import { Suspense } from "react";
import { server_env } from "@/lib/env";
import { Login_Form } from "@/modules/auth/components/login_form";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function Login_Page() {
  return (
    <Suspense>
      <Login_Form allow_sign_up={server_env.ALLOW_SIGN_UP === "true"} />
    </Suspense>
  );
}
