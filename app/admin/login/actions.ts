"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { signInAdmin } from "@/lib/auth/admin-password";

const input = z.object({ email: z.string().trim().toLowerCase().max(254).pipe(z.email()), password: z.string().min(1).max(256) });

export async function loginWithPassword(_: string, form: FormData) {
  const parsed = input.safeParse({ email: form.get("email"), password: form.get("password") });
  if (parsed.success && await signInAdmin(parsed.data.email, parsed.data.password).catch(() => false)) redirect("/admin");
  return "Sign-in failed. Check your email and password. If you have tried several times, wait 15 minutes.";
}
