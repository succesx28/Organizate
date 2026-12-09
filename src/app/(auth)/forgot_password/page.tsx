import type { Metadata } from "next";
import { Forgot_Password_Form } from "@/modules/auth/components/forgot_password_form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function Forgot_Password_Page() {
  return <Forgot_Password_Form />;
}
