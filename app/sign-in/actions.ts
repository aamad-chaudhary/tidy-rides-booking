"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { finishLogin, requestLogin, signOut } from "@/lib/auth/session";

export async function sendLink(_: string, form: FormData) {
  const email = z.string().trim().toLowerCase().pipe(z.email().max(254)).safeParse(form.get("email"));
  if (!email.success) return "Enter a valid email address.";
  try {
    await requestLogin(email.data);
    return "Check your email for a sign-in link.";
  } catch {
    return "Sign-in email is temporarily unavailable. Try again later.";
  }
}

export async function verifyLink(_: string, form: FormData) {
  const token = form.get("token");
  if (typeof token !== "string") return "Request a new sign-in link.";
  const user = await finishLogin(token).catch(() => null);
  if (!user) return "This link is expired or already used. Request a new one.";
  redirect("/" + user.role);
}

export async function logout() {
  await signOut();
  redirect("/sign-in");
}
