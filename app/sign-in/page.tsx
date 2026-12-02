import { adminPasswordEnabled } from "@/lib/auth/admin-password";
import { SignInForm } from "./form";

export const dynamic = "force-dynamic";

export default function Page() {
  return <main className="mx-auto max-w-md px-5 py-12">
    <a className="text-sm underline" href="/book">Back to booking</a>
    <h1 className="my-5 font-serif text-4xl">Sign in to Tidy Rides</h1>
    <div className="rounded-xl border border-edge bg-white p-5"><SignInForm /></div>
    <a className="mt-4 mr-5 inline-block text-sm underline" href="/employee/login">Employee password sign-in</a>
    {adminPasswordEnabled() && <a className="mt-4 inline-block text-sm underline" href="/admin/login">Admin password sign-in</a>}
  </main>;
}
