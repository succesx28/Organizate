import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { server_env } from "@/lib/env";
import { Register_Form } from "@/modules/auth/components/register_form";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Register_Page() {
  if (server_env.ALLOW_SIGN_UP !== "true") notFound();
  return <Register_Form />;
}
