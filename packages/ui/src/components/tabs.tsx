"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { type ComponentPropsWithoutRef, type ElementRef, forwardRef } from "react";
import { cn } from "./cn";

export const Tabs = TabsPrimitive.Root;

export const TabsList = forwardRef<
  ElementRef<typeof TabsPrimitive.List>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(function TabsList({ className, ...props }, ref) {
  return (
    <TabsPrimitive.List
      className={cn(
        "inline-flex items-center gap-[var(--space-1)] border-b border-line-subtle",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});

export const TabsTrigger = forwardRef<
  ElementRef<typeof TabsPrimitive.Trigger>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(function TabsTrigger({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "-mb-px inline-flex h-[var(--control-md)] items-center gap-[var(--space-2)] border-b-2 border-transparent px-[var(--space-3)]",
        "font-[number:var(--weight-medium)] text-[length:var(--text-sm)] text-fg-muted",
        "transition-colors duration-[var(--motion-fast)] ease-[var(--ease)]",
        "hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-0",
        "disabled:pointer-events-none disabled:opacity-50",
        "data-[state=active]:border-accent data-[state=active]:text-accent",
        "[&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});

export const TabsContent = forwardRef<
  ElementRef<typeof TabsPrimitive.Content>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(function TabsContent({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Content
      className={cn(
        "mt-[var(--space-4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
