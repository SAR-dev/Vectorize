import type { HTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export function Field({
  children,
  className,
  error,
  description,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  error?: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-[var(--space-2)]", className)} {...props}>
      {children}
      {description ? (
        <p className="m-0 text-[length:var(--text-xs)] text-fg-subtle">{description}</p>
      ) : null}
      {error ? (
        <p className="m-0 text-[length:var(--text-xs)] text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FieldLabel({
  className,
  children,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: consumers pass htmlFor for the control.
    <label
      className={cn(
        "text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted",
        className,
      )}
      {...props}
    >
      {children}
    </label>
  );
}

export function FieldError({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("m-0 text-[length:var(--text-xs)] text-danger", className)}
      role="alert"
      {...props}
    >
      {children}
    </p>
  );
}
