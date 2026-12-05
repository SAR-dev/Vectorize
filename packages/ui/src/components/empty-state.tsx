import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export type EmptyStateProps = HTMLAttributes<HTMLDivElement> & {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
};

/** Contract §8.5/§8.6: icon, one sentence, one primary action. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      data-empty-state=""
      className={cn(
        "flex flex-col items-center justify-center gap-[var(--space-2)] rounded-xl border border-line-subtle bg-surface text-center",
        compact
          ? "px-[var(--space-5)] py-[var(--space-6)]"
          : "px-[var(--space-7)] py-[var(--space-7)]",
        className,
      )}
      {...props}
    >
      {icon ? (
        <span className="mb-[var(--space-2)] flex size-[var(--space-8)] shrink-0 items-center justify-center rounded-lg border border-line-subtle bg-subtle text-fg-subtle">
          {icon}
        </span>
      ) : null}
      <strong className="text-[length:var(--text-md)] font-[number:var(--weight-semibold)] text-fg">
        {title}
      </strong>
      {description ? (
        <p className="m-0 max-w-[42ch] text-[length:var(--text-sm)] text-fg-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-[var(--space-3)] max-w-full">{action}</div> : null}
    </div>
  );
}
