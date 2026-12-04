import type { InputHTMLAttributes } from "react";
import { cn } from "./cn";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <input
      className={cn(
        "size-4 shrink-0 cursor-pointer rounded-sm border border-line bg-surface accent-[var(--accent)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      type="checkbox"
      {...props}
    />
  );
}
