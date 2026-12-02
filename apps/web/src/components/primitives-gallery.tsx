"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Kbd,
  Skeleton,
  Tooltip,
} from "@app/ui";
import { LogOut, MoreHorizontal, Plus, Settings, Trash2 } from "lucide-react";
import { useState } from "react";

export function PrimitivesGallery() {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="grid">
      <section className="card">
        <h3 className="card-title">Buttons</h3>
        <div className="row" style={{ marginTop: "var(--space-5)" }}>
          <Button variant="primary">Primary</Button>
          <Button>Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button loading>Loading</Button>
        </div>
        <div className="row" style={{ marginTop: "var(--space-4)" }}>
          <Button size="sm" variant="primary">
            <Plus aria-hidden="true" />
            Small
          </Button>
          <Button size="lg" variant="secondary">
            Large
          </Button>
          <IconButton label="More actions" variant="ghost">
            <MoreHorizontal aria-hidden="true" />
          </IconButton>
          <IconButton label="Delete" variant="danger-ghost">
            <Trash2 aria-hidden="true" />
          </IconButton>
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">Shortcuts and tooltips</h3>
        <div className="row" style={{ marginTop: "var(--space-5)" }}>
          <Kbd>⌘K</Kbd>
          <Kbd>esc</Kbd>
          <Tooltip label="Tooltips are keyboard and touch aware" side="top">
            <Button variant="ghost">Hover or focus me</Button>
          </Tooltip>
        </div>
        <div className="stack" style={{ marginTop: "var(--space-5)" }}>
          <Skeleton className="h-[var(--space-4)] w-[75%]" />
          <Skeleton className="h-[var(--space-4)] w-[50%]" />
          <Skeleton className="h-[var(--space-4)] w-[66%]" />
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">Dialog</h3>
        <div className="row" style={{ marginTop: "var(--space-5)" }}>
          <Dialog onOpenChange={setDialogOpen} open={dialogOpen}>
            <DialogTrigger asChild>
              <Button>Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Rename project</DialogTitle>
              <DialogDescription>
                The name is visible to everyone with access. The project key never changes.
              </DialogDescription>
              <div
                className="row"
                style={{ marginTop: "var(--space-6)", justifyContent: "flex-end" }}
              >
                <DialogClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="primary">Save</Button>
                </DialogClose>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">Menu</h3>
        <div className="row" style={{ marginTop: "var(--space-5)" }}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Settings aria-hidden="true" />
                Account
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Signed in as ken@example.com</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Settings aria-hidden="true" />
                Settings
                <Kbd className="ml-auto">g s</Kbd>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <LogOut aria-hidden="true" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </section>
    </div>
  );
}
