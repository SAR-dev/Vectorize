import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export type PageHeaderProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
};

/** Shared page title, metadata, and primary action layout (contract UX-15). */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
  ...props
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "mb-[var(--space-6)] flex flex-wrap items-start justify-between gap-[var(--space-5)]",
        className,
      )}
      {...props}
    >
      <div className="min-w-0">
        {eyebrow ? (
          <span className="mb-[var(--space-2)] block text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.08em] text-fg-subtle">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="m-0 text-[length:var(--text-title)] font-[number:var(--weight-semibold)] leading-[var(--leading-tight)] tracking-[-0.01em] text-fg">
          {title}
        </h1>
        {description ? (
          <p className="m-0 mt-[var(--space-2)] text-[length:var(--text-sm)] text-fg-muted">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-[var(--space-3)]">{actions}</div>
      ) : null}
    </header>
  );
}
