"use client";

import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import { type ComponentPropsWithoutRef, type ElementRef, forwardRef } from "react";
import { cn } from "./cn";

export const ToggleGroup = forwardRef<
  ElementRef<typeof ToggleGroupPrimitive.Root>,
  ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root>
>(function ToggleGroup({ className, ...props }, ref) {
  return (
    <ToggleGroupPrimitive.Root
      className={cn(
        "inline-flex items-center gap-[var(--space-1)] rounded-md border border-line bg-surface p-[var(--space-1)]",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});

export const ToggleGroupItem = forwardRef<
  ElementRef<typeof ToggleGroupPrimitive.Item>,
  ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item>
>(function ToggleGroupItem({ className, ...props }, ref) {
  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        "inline-flex h-[var(--control-sm)] items-center justify-center gap-[var(--space-2)] rounded-sm px-[var(--space-4)]",
        "font-[number:var(--weight-medium)] text-[length:var(--text-xs)] text-fg-muted",
        "transition-colors duration-[var(--motion-fast)] ease-[var(--ease)]",
        "hover:bg-subtle hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-0",
        "disabled:pointer-events-none disabled:opacity-50",
        "data-[state=on]:bg-accent-subtle data-[state=on]:text-accent",
        "[&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
