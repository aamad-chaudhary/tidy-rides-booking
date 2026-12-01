import type { ComponentProps } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function Button({ className, type = "button", ...props }: ComponentProps<"button">) {
  return <button type={type} className={twMerge(clsx(
    "min-h-11 rounded-lg bg-ink px-5 py-2 font-semibold text-cream hover:bg-forest disabled:cursor-not-allowed disabled:opacity-50",
    className,
  ))} {...props} />;
}
