"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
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
  Field,
  FieldLabel,
  IconButton,
  Input,
  Kbd,
  Select,
  Skeleton,
  Textarea,
  Toast,
  Tooltip,
} from "@app/ui";
import { LogOut, MoreHorizontal, Plus, Settings, Trash2 } from "lucide-react";
import { useState } from "react";

export function PrimitivesGallery() {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="grid">
      <section className="card">
        <h3 className="card-title">Form primitives</h3>
        <div className="grid" style={{ marginTop: "var(--space-5)" }}>
          <Field style={{ gridColumn: "span 6" }}>
            <FieldLabel htmlFor="gallery-input">Project name</FieldLabel>
            <Input defaultValue="Product website" id="gallery-input" />
          </Field>
          <Field style={{ gridColumn: "span 6" }}>
            <FieldLabel htmlFor="gallery-select">Status</FieldLabel>
            <Select defaultValue="in-progress" id="gallery-select">
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </Select>
          </Field>
          <Field style={{ gridColumn: "span 12" }}>
            <FieldLabel htmlFor="gallery-textarea">Description</FieldLabel>
            <Textarea defaultValue="落ち着いた、文書中心のワークスペース。" id="gallery-textarea" />
          </Field>
          <Field style={{ gridColumn: "span 6" }}>
            <FieldLabel htmlFor="gallery-checkbox">Checkbox</FieldLabel>
            <label
              className="flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]"
              htmlFor="gallery-checkbox"
            >
              <Checkbox defaultChecked id="gallery-checkbox" />
              Required field
            </label>
          </Field>
          <Field error="Name is required" style={{ gridColumn: "span 6" }}>
            <FieldLabel htmlFor="gallery-invalid">Invalid input</FieldLabel>
            <Input aria-invalid="true" defaultValue="" id="gallery-invalid" />
          </Field>
          <Field style={{ gridColumn: "span 6" }}>
            <FieldLabel htmlFor="gallery-disabled">Disabled input</FieldLabel>
            <Input defaultValue="PROJ" disabled id="gallery-disabled" />
          </Field>
          <Field style={{ gridColumn: "span 6" }}>
            <FieldLabel htmlFor="gallery-disabled-select">Disabled select</FieldLabel>
            <Select defaultValue="done" disabled id="gallery-disabled-select">
              <option value="done">Done</option>
            </Select>
          </Field>
          <Field style={{ gridColumn: "span 6" }}>
            <FieldLabel htmlFor="gallery-disabled-textarea">Disabled textarea</FieldLabel>
            <Textarea defaultValue="読み取り専用" disabled id="gallery-disabled-textarea" />
          </Field>
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">Badges</h3>
        <div className="row" style={{ marginTop: "var(--space-5)" }}>
          <Badge>Neutral</Badge>
          <Badge variant="accent">Accent</Badge>
          <Badge variant="success">Done</Badge>
          <Badge variant="warning">Due soon</Badge>
          <Badge variant="danger">Blocked</Badge>
        </div>
        <Card style={{ marginTop: "var(--space-5)" }}>
          <CardHeader>
            <CardTitle>Card primitive</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="card-copy" style={{ margin: 0 }}>
              Surfaces, borders, and spacing come from tokens.
            </p>
          </CardContent>
        </Card>
      </section>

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
        <h3 className="card-title">Toast</h3>
        <Toast className="static mt-[var(--space-4)] max-w-[360px]">Saved</Toast>
        <Toast className="static mt-[var(--space-3)] max-w-[360px]" role="alert" tone="danger">
          Could not update the issue
        </Toast>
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
