import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export function Kbd({ className, children, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-[calc(var(--space-5)+var(--space-3))] min-w-[calc(var(--space-5)+var(--space-3))] items-center justify-center rounded-sm border border-line-subtle bg-subtle px-[var(--space-2)]",
        "font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle",
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}
