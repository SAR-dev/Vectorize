import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-[var(--space-2)] rounded-full font-[number:var(--weight-medium)] whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "bg-muted text-fg-muted",
        accent: "bg-accent-subtle text-accent",
        success: "bg-success-subtle text-success",
        warning: "bg-warning-subtle text-warning",
        danger: "bg-danger-subtle text-danger",
        todo: "bg-muted text-fg-muted",
        "in-progress": "bg-accent-subtle text-[color:var(--status-in-progress)]",
        done: "bg-success-subtle text-[color:var(--status-done)]",
      },
      size: {
        sm: "h-5 px-[var(--space-3)] text-[length:var(--text-xs)]",
        md: "h-6 px-[var(--space-4)] text-[length:var(--text-xs)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "sm",
    },
  },
);

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}
