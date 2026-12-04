import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "./cn";

const controlBase = [
  "w-full rounded-md border border-line bg-surface text-fg",
  "transition-[border-color,box-shadow] duration-[var(--motion-fast)] ease-[var(--ease)]",
  "placeholder:text-fg-subtle",
  "focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-0",
  "disabled:cursor-not-allowed disabled:bg-subtle disabled:text-fg-subtle disabled:opacity-70",
  "aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger",
].join(" ");

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, type = "text", ...props },
  ref,
) {
  return (
    <input
      className={cn(
        controlBase,
        "h-[var(--control-md)] px-[var(--space-4)] text-[length:var(--text-sm)]",
        className,
      )}
      ref={ref}
      type={type}
      {...props}
    />
  );
});

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, rows = 3, ...props },
  ref,
) {
  return (
    <textarea
      className={cn(
        controlBase,
        "min-h-[calc(var(--control-md)*2)] px-[var(--space-4)] py-[var(--space-3)] text-[length:var(--text-sm)] leading-[var(--leading-ui)]",
        className,
      )}
      ref={ref}
      rows={rows}
      {...props}
    />
  );
});

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select
      className={cn(
        controlBase,
        "h-[var(--control-md)] cursor-pointer px-[var(--space-4)] pr-[var(--space-6)] text-[length:var(--text-sm)]",
        className,
      )}
      ref={ref}
      {...props}
    >
      {children}
    </select>
  );
});
