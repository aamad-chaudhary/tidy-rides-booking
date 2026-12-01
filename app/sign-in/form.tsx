"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { sendLink, verifyLink } from "./actions";

function SignInFields({ token }: { token?: string }) {
  const [message, action, pending] = useActionState(token ? verifyLink : sendLink, "");
  return <form action={action} className="grid gap-4">
    {token ? <input type="hidden" name="token" value={token} /> : <label className="grid gap-1">
      Email address
      <input required type="email" name="email" autoComplete="email" className="rounded-lg border border-edge p-3" />
    </label>}
    <Button type="submit" disabled={pending}>{pending ? "Please wait…" : token ? "Confirm sign-in" : "Email me a sign-in link"}</Button>
    {message && <p role="status">{message}</p>}
    {token && <a className="underline" href="/sign-in" onClick={(event) => { event.preventDefault(); window.location.reload(); }}>Request another link</a>}
  </form>;
}

export function SignInForm() {
  const [token, setToken] = useState<string>();
  useEffect(() => {
    const readToken = () => {
      const candidate = new URLSearchParams(window.location.hash.slice(1)).get("token");
      if (candidate && /^[\w-]{43}$/.test(candidate)) {
        setToken(candidate);
        window.history.replaceState(null, "", window.location.pathname);
      }
    };
    window.addEventListener("hashchange", readToken);
    readToken();
    return () => window.removeEventListener("hashchange", readToken);
  }, []);
  return <SignInFields key={token ?? "email"} token={token} />;
}
