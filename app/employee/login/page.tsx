import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/session";
import { AdminLoginForm } from "@/app/admin/login/form";
import { loginWithEmployeePassword } from "./actions";

export default async function Page() {
  if ((await currentUser())?.role === "employee") redirect("/employee");
  return <main className="mx-auto max-w-md px-5 py-12">
    <h1 className="mb-5 font-serif text-4xl">Employee sign-in</h1>
    <div className="rounded-xl border border-edge bg-white p-5"><AdminLoginForm login={loginWithEmployeePassword} emailLabel="Employee email" /></div>
    <a className="mt-4 inline-block text-sm underline" href="/sign-in">Sign in with an email link</a>
  </main>;
}
