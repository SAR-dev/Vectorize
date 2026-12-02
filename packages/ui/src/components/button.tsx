import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "./cn";

export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-[var(--space-3)] whitespace-nowrap",
    "rounded-md border font-[number:var(--weight-medium)]",
    "transition-[background-color,border-color,color,box-shadow] duration-[var(--motion-fast)] ease-[var(--ease)]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:size-4 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "border-accent bg-accent text-[color:var(--accent-fg)] hover:border-accent-hover hover:bg-accent-hover active:bg-accent-active",
        secondary: "border-line bg-surface text-fg hover:border-line-strong hover:bg-subtle",
        ghost: "border-transparent bg-transparent text-fg-muted hover:bg-subtle hover:text-fg",
        danger: "border-danger bg-danger text-[color:var(--fg-on-danger)] hover:opacity-90",
        "danger-ghost":
          "border-transparent bg-transparent text-danger hover:bg-danger-subtle hover:text-danger",
      },
      size: {
        sm: "h-[var(--control-sm)] px-[var(--space-4)] text-[length:var(--text-xs)]",
        md: "h-[var(--control-md)] px-[var(--space-5)] text-[length:var(--text-sm)]",
        lg: "h-[var(--control-lg)] px-[var(--space-6)] text-[length:var(--text-sm)]",
        icon: "size-[var(--control-md)] shrink-0 p-0",
        "icon-sm": "size-[var(--control-sm)] shrink-0 p-0",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { asChild = false, className, variant, size, loading = false, disabled, children, ...props },
  ref,
) {
  if (asChild) {
    return (
      <Slot className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <button
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      ref={ref}
      {...props}
    >
      {loading ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
      {children}
    </button>
  );
});
