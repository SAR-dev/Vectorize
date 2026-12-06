"use client";

import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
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
  EmptyState,
  Field,
  FieldLabel,
  IconButton,
  Input,
  Kbd,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Toast,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
} from "@app/ui";
import { FolderKanban, LogOut, MoreHorizontal, Plus, Settings, Trash2 } from "lucide-react";
import { useState } from "react";

export function PrimitivesGallery() {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1">
      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Form primitives
        </h3>
        <div
          className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1"
          style={{ marginTop: "var(--space-5)" }}
        >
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

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Badges
        </h3>
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ marginTop: "var(--space-5)" }}
        >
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
            <p
              className="mt-[var(--space-2)] mb-[var(--space-4)] text-[length:var(--text-sm)] text-fg-muted"
              style={{ margin: 0 }}
            >
              Surfaces, borders, and spacing come from tokens.
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Buttons
        </h3>
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ marginTop: "var(--space-5)" }}
        >
          <Button variant="primary">Primary</Button>
          <Button>Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button loading>Loading</Button>
        </div>
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ marginTop: "var(--space-4)" }}
        >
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

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Toast
        </h3>
        <Toast className="static mt-[var(--space-4)] max-w-[360px]">Saved</Toast>
        <Toast className="static mt-[var(--space-3)] max-w-[360px]" role="alert" tone="danger">
          Could not update the issue
        </Toast>
      </section>

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Shortcuts and tooltips
        </h3>
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ marginTop: "var(--space-5)" }}
        >
          <Kbd>⌘K</Kbd>
          <Kbd>esc</Kbd>
          <Tooltip label="Tooltips are keyboard and touch aware" side="top">
            <Button variant="ghost">Hover or focus me</Button>
          </Tooltip>
        </div>
        <div className="flex flex-col gap-[var(--space-4)]" style={{ marginTop: "var(--space-5)" }}>
          <Skeleton className="h-[var(--space-4)] w-[75%]" />
          <Skeleton className="h-[var(--space-4)] w-[50%]" />
          <Skeleton className="h-[var(--space-4)] w-[66%]" />
        </div>
      </section>

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Dialog
        </h3>
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ marginTop: "var(--space-5)" }}
        >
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
                className="flex flex-wrap items-center gap-[var(--space-3)]"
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

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Menu
        </h3>
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ marginTop: "var(--space-5)" }}
        >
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

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Avatar and empty state
        </h3>
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ marginTop: "var(--space-5)" }}
        >
          <Avatar name="Ken Sato" userId="user-ken" />
          <Avatar name="Aiko Ito" size="sm" userId="user-aiko" />
        </div>
        <div style={{ marginTop: "var(--space-5)" }}>
          <EmptyState
            action={<Button variant="primary">Create project</Button>}
            compact
            description="Create a project with a default workflow in one step."
            icon={<FolderKanban aria-hidden="true" />}
            title="No projects yet"
          />
        </div>
      </section>

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Command
        </h3>
        <Command className="mt-[var(--space-4)] rounded-md border border-line">
          <CommandInput placeholder="Search issues and pages…" />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup heading="Actions">
              <CommandItem>
                New issue
                <CommandShortcut>C</CommandShortcut>
              </CommandItem>
              <CommandItem>Open board</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </section>

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Tabs
        </h3>
        <Tabs defaultValue="list">
          <TabsList>
            <TabsTrigger value="list">List</TabsTrigger>
            <TabsTrigger value="board">Board</TabsTrigger>
            <TabsTrigger disabled value="timeline">
              Timeline
            </TabsTrigger>
          </TabsList>
          <TabsContent value="list">
            <p
              className="mt-[var(--space-2)] mb-[var(--space-4)] text-[length:var(--text-sm)] text-fg-muted"
              style={{ margin: 0 }}
            >
              Issues in a dense list.
            </p>
          </TabsContent>
          <TabsContent value="board">
            <p
              className="mt-[var(--space-2)] mb-[var(--space-4)] text-[length:var(--text-sm)] text-fg-muted"
              style={{ margin: 0 }}
            >
              Issues grouped by status.
            </p>
          </TabsContent>
        </Tabs>
      </section>

      <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Toggle group
        </h3>
        <ToggleGroup aria-label="Density" defaultValue="comfortable" type="single">
          <ToggleGroupItem aria-label="Comfortable" value="comfortable">
            Comfortable
          </ToggleGroupItem>
          <ToggleGroupItem aria-label="Compact" value="compact">
            Compact
          </ToggleGroupItem>
        </ToggleGroup>
      </section>

      <section className="col-span-full rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
        <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Table
        </h3>
        <Table className="mt-[var(--space-4)]">
          <TableHeader>
            <TableRow>
              <TableHead>Key</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-mono">PROJ-38</TableCell>
              <TableCell>請求書のエクスポートを追加する</TableCell>
              <TableCell>
                <Badge variant="done">Done</Badge>
              </TableCell>
            </TableRow>
            <TableRow data-state="selected">
              <TableCell className="font-mono">PROJ-39</TableCell>
              <TableCell>Make the sign-in link scanner-safe</TableCell>
              <TableCell>
                <Badge variant="in-progress">In progress</Badge>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
