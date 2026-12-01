import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva("inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50", {
  variants: {
    variant: {
      default: "bg-ink text-cream hover:bg-forest",
      outline: "border border-edge bg-white text-ink hover:bg-cream",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Button({ className, variant, asChild, type = "button", ...props }:
  ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component data-slot="button" type={asChild ? undefined : type} className={cn(buttonVariants({ variant }), className)} {...props} />;
}
