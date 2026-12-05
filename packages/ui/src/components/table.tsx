import { type ComponentPropsWithoutRef, type ElementRef, forwardRef } from "react";
import { cn } from "./cn";

export const Table = forwardRef<ElementRef<"table">, ComponentPropsWithoutRef<"table">>(
  function Table({ className, ...props }, ref) {
    return (
      <div className="relative w-full overflow-x-auto" data-slot="table-container">
        <table
          className={cn("w-full caption-bottom text-[length:var(--text-sm)]", className)}
          data-slot="table"
          ref={ref}
          {...props}
        />
      </div>
    );
  },
);

export const TableHeader = forwardRef<ElementRef<"thead">, ComponentPropsWithoutRef<"thead">>(
  function TableHeader({ className, ...props }, ref) {
    return (
      <thead
        className={cn("[&_tr]:border-b [&_tr]:border-line-subtle", className)}
        data-slot="table-header"
        ref={ref}
        {...props}
      />
    );
  },
);

export const TableBody = forwardRef<ElementRef<"tbody">, ComponentPropsWithoutRef<"tbody">>(
  function TableBody({ className, ...props }, ref) {
    return (
      <tbody
        className={cn("[&_tr:last-child>td]:border-b-0", className)}
        data-slot="table-body"
        ref={ref}
        {...props}
      />
    );
  },
);

export const TableRow = forwardRef<ElementRef<"tr">, ComponentPropsWithoutRef<"tr">>(
  function TableRow({ className, ...props }, ref) {
    return (
      <tr
        className={cn(
          "bg-surface transition-colors duration-[var(--motion-fast)] ease-[var(--ease)] hover:bg-subtle data-[state=selected]:bg-accent-subtle",
          className,
        )}
        data-slot="table-row"
        ref={ref}
        {...props}
      />
    );
  },
);

export const TableHead = forwardRef<ElementRef<"th">, ComponentPropsWithoutRef<"th">>(
  function TableHead({ className, ...props }, ref) {
    return (
      <th
        className={cn(
          "border-b border-line-subtle bg-subtle px-[var(--space-5)] py-[var(--space-2)] text-left align-middle whitespace-nowrap",
          "font-[number:var(--weight-semibold)] text-[length:var(--text-xs)] text-fg-subtle uppercase tracking-[0.04em]",
          className,
        )}
        data-slot="table-head"
        ref={ref}
        {...props}
      />
    );
  },
);

export const TableCell = forwardRef<ElementRef<"td">, ComponentPropsWithoutRef<"td">>(
  function TableCell({ className, ...props }, ref) {
    return (
      <td
        className={cn("px-[var(--space-4)] py-[var(--space-3)] align-middle text-fg", className)}
        data-slot="table-cell"
        ref={ref}
        {...props}
      />
    );
  },
);
