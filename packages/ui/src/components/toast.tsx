import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export type ToastProps = HTMLAttributes<HTMLDivElement> & {
  tone?: "neutral" | "danger";
};

export function Toast({ className, tone = "neutral", ...props }: ToastProps) {
  return (
    <div
      className={cn(
        "fixed bottom-[var(--space-6)] right-[var(--space-6)] z-[var(--z-toast)] max-w-[min(360px,calc(100vw-var(--space-8)))]",
        "rounded-lg border bg-surface px-[var(--space-4)] py-[var(--space-3)] text-[length:var(--text-sm)] shadow-[var(--shadow-lg)]",
        tone === "danger" ? "border-danger-subtle text-danger" : "border-line text-fg",
        className,
      )}
      role="status"
      {...props}
    />
  );
}
