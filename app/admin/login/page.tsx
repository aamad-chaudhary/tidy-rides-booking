import { redirect } from "next/navigation";
import { adminPasswordEnabled } from "@/lib/auth/admin-password";
import { currentUser } from "@/lib/auth/session";
import { AdminLoginForm } from "./form";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!adminPasswordEnabled()) redirect("/sign-in");
  if ((await currentUser())?.role === "admin") redirect("/admin");
  return <main className="mx-auto max-w-md px-5 py-12">
    <h1 className="mb-5 font-serif text-4xl">Admin sign-in</h1>
    <div className="rounded-xl border border-edge bg-white p-5"><AdminLoginForm /></div>
    <a className="mt-4 inline-block text-sm underline" href="/sign-in">Sign in with an email link</a>
  </main>;
}
