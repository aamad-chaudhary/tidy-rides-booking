"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { loginWithPassword } from "./actions";

export function AdminLoginForm({ login = loginWithPassword, emailLabel = "Admin email" }: {
  login?: typeof loginWithPassword; emailLabel?: string;
 } = {}) {
  const [message, action, pending] = useActionState(login, "");
  return <form action={action} className="grid gap-4">
    <label className="grid gap-1">{emailLabel}
      <input name="email" type="email" autoComplete="username" required className="rounded-lg border border-edge p-3" />
    </label>
    <label className="grid gap-1">Password
      <input name="password" type="password" autoComplete="current-password" required maxLength={256} className="rounded-lg border border-edge p-3" />
    </label>
    <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
    {message && <p role="alert" className="text-sm text-red-800">{message}</p>}
  </form>;
}
