"use client";

import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";
import { type ComponentPropsWithoutRef, type ElementRef, forwardRef, type ReactNode } from "react";
import { cn } from "./cn";
import { Dialog, DialogContent, DialogTitle } from "./dialog";
import { Kbd } from "./kbd";

export const Command = forwardRef<
  ElementRef<typeof CommandPrimitive>,
  ComponentPropsWithoutRef<typeof CommandPrimitive>
>(function Command({ className, ...props }, ref) {
  return (
    <CommandPrimitive
      className={cn("flex h-full w-full flex-col overflow-hidden text-fg", className)}
      ref={ref}
      {...props}
    />
  );
});

export const CommandInput = forwardRef<
  ElementRef<typeof CommandPrimitive.Input>,
  ComponentPropsWithoutRef<typeof CommandPrimitive.Input>
>(function CommandInput({ className, ...props }, ref) {
  return (
    <div className="flex items-center gap-[var(--space-3)] border-b border-line-subtle px-[var(--space-4)]">
      <Search aria-hidden="true" className="size-4 shrink-0 text-fg-subtle" />
      <CommandPrimitive.Input
        className={cn(
          "h-[var(--control-lg)] w-full bg-transparent text-[length:var(--text-sm)] text-fg outline-none",
          "placeholder:text-fg-subtle disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        ref={ref}
        {...props}
      />
    </div>
  );
});

export const CommandList = forwardRef<
  ElementRef<typeof CommandPrimitive.List>,
  ComponentPropsWithoutRef<typeof CommandPrimitive.List>
>(function CommandList({ className, ...props }, ref) {
  return (
    <CommandPrimitive.List
      className={cn("max-h-[min(420px,60vh)] overflow-y-auto p-[var(--space-2)]", className)}
      ref={ref}
      {...props}
    />
  );
});

export const CommandEmpty = forwardRef<
  ElementRef<typeof CommandPrimitive.Empty>,
  ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>
>(function CommandEmpty({ className, ...props }, ref) {
  return (
    <CommandPrimitive.Empty
      className={cn(
        "py-[var(--space-8)] text-center text-[length:var(--text-sm)] text-fg-muted",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});

export const CommandGroup = forwardRef<
  ElementRef<typeof CommandPrimitive.Group>,
  ComponentPropsWithoutRef<typeof CommandPrimitive.Group>
>(function CommandGroup({ className, ...props }, ref) {
  return (
    <CommandPrimitive.Group
      className={cn(
        "overflow-hidden text-fg",
        "[&_[cmdk-group-heading]]:px-[var(--space-2)] [&_[cmdk-group-heading]]:py-[var(--space-2)]",
        "[&_[cmdk-group-heading]]:text-[length:var(--text-xs)] [&_[cmdk-group-heading]]:font-[number:var(--weight-semibold)]",
        "[&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.06em] [&_[cmdk-group-heading]]:text-fg-subtle",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});

export function CommandSeparator({ className }: { className?: string }) {
  // A plain rule, not a `role="separator"`, keeps the listbox's required children valid.
  return (
    <div aria-hidden="true" className={cn("my-[var(--space-1)] h-px bg-line-subtle", className)} />
  );
}

export const CommandItem = forwardRef<
  ElementRef<typeof CommandPrimitive.Item>,
  ComponentPropsWithoutRef<typeof CommandPrimitive.Item>
>(function CommandItem({ className, ...props }, ref) {
  return (
    <CommandPrimitive.Item
      className={cn(
        "relative flex cursor-default select-none items-center gap-[var(--space-3)] rounded-sm px-[var(--space-3)] py-[var(--space-2)]",
        "text-[length:var(--text-sm)] text-fg-muted outline-none",
        "data-[selected=true]:bg-accent-subtle data-[selected=true]:text-fg",
        "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
        "[&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});

export function CommandShortcut({ children }: { children: ReactNode }) {
  return <Kbd className="ml-auto">{children}</Kbd>;
}

export function CommandDialog({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-[var(--palette-w)] overflow-hidden p-0"
        showClose={false}
      >
        <VisuallyHidden>
          <DialogTitle>{title}</DialogTitle>
        </VisuallyHidden>
        <Command>{children}</Command>
      </DialogContent>
    </Dialog>
  );
}
