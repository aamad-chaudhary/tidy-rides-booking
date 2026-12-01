"use client";

import { useActionState, type ReactNode } from "react";
import { submitOperation } from "@/app/portal-actions";
import { Button } from "@/components/ui/button";

export function OperationForm({ operation, label, children, className }: {
  operation: string; label: string; children?: ReactNode; className?: string;
}) {
  const [state, action, pending] = useActionState(submitOperation, { message: "" });
  return <form action={action} className={"grid gap-3 " + (className ?? "")}>
    <input type="hidden" name="action" value={operation} />
    {children}
    <Button type="submit" className="justify-self-start" disabled={pending}>{pending ? "Saving…" : label}</Button>
    {state.message && <p role="status" className={state.ok ? "text-sm text-forest" : "text-sm text-red-800"}>{state.message}</p>}
  </form>;
}
