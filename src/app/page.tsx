import { redirect } from "next/navigation";

/** Entry point: the proxy sends anonymous visitors to /login. */
export default function Home_Page() {
  redirect("/dashboard");
}
