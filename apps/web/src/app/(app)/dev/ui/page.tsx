import { Badge, buttonVariants, cn, Input } from "@app/ui";
import { FolderKanban } from "lucide-react";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { PrimitivesGallery } from "@/components/primitives-gallery";
import { PROJECT_MARK_CLASSES } from "@/lib/project-mark";
import "./gallery.css";

const neutralTokens = [
  "gray-0",
  "gray-50",
  "gray-100",
  "gray-200",
  "gray-300",
  "gray-400",
  "gray-500",
  "gray-600",
  "gray-700",
  "gray-800",
  "gray-900",
];

const accentTokens = [
  "accent-50",
  "accent-100",
  "accent-200",
  "accent-300",
  "accent-400",
  "accent-500",
  "accent-600",
  "accent-700",
  "accent-800",
  "accent-900",
];

const semanticTokens = [
  ["bg-surface", "Surface"],
  ["bg-subtle", "Subtle surface"],
  ["bg-muted", "Muted surface"],
  ["accent", "Accent"],
  ["success", "Success"],
  ["warning", "Warning"],
  ["danger", "Danger"],
  ["info", "Info"],
];

const typeRows: Array<{ token: string; label: string; style: CSSProperties }> = [
  {
    token: "--text-3xl",
    label: "Display",
    style: { fontSize: "var(--text-3xl)", fontWeight: "var(--weight-bold)" },
  },
  {
    token: "--text-2xl",
    label: "Page title",
    style: { fontSize: "var(--text-2xl)", fontWeight: "var(--weight-semibold)" },
  },
  {
    token: "--text-xl",
    label: "Section title",
    style: { fontSize: "var(--text-xl)", fontWeight: "var(--weight-semibold)" },
  },
  {
    token: "--text-lg",
    label: "Card title",
    style: { fontSize: "var(--text-lg)", fontWeight: "var(--weight-semibold)" },
  },
  {
    token: "--text-md",
    label: "Document body",
    style: { fontSize: "var(--text-md)", lineHeight: "var(--leading-doc)" },
  },
  { token: "--text-base", label: "UI text", style: { fontSize: "var(--text-base)" } },
  { token: "--text-sm", label: "Table text", style: { fontSize: "var(--text-sm)" } },
  {
    token: "--text-xs",
    label: "Metadata",
    style: { fontSize: "var(--text-xs)", fontWeight: "var(--weight-medium)" },
  },
];

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="m-0 text-[length:var(--text-title)] font-[number:var(--weight-semibold)] leading-[var(--leading-tight)] tracking-[-0.01em]">
            Design system
          </h1>
          <p className="sub">
            Canonical tokens from{" "}
            <span className="font-[family-name:var(--font-mono)]">packages/ui/src/tokens.css</span>.
            This gallery is the browsable contract for light and dark themes.
          </p>
        </div>
        <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted bg-success-subtle text-success">
          Token contract
        </span>
      </div>

      <section className="gallery-section">
        <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Neutral ramp
        </h2>
        <div className="gallery-grid">
          {neutralTokens.map((token) => (
            <div className="swatch" key={token}>
              <div className="swatch-color" style={{ background: `var(--${token})` }} />
              <div className="swatch-meta">
                <span>--{token}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="gallery-section">
        <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Accent ramp
        </h2>
        <div className="gallery-grid">
          {accentTokens.map((token) => (
            <div className="swatch" key={token}>
              <div className="swatch-color" style={{ background: `var(--${token})` }} />
              <div className="swatch-meta">
                <span>--{token}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="gallery-section">
        <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Semantic roles
        </h2>
        <div className="gallery-grid">
          {semanticTokens.map(([token, label]) => (
            <div className="swatch" key={token}>
              <div className="swatch-color" style={{ background: `var(--${token})` }} />
              <div className="swatch-meta">
                <span>--{token}</span>
                <span>{label}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="gallery-section">
        <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Typography
        </h2>
        <div className="col-span-full rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
          {typeRows.map(({ token, label, style }) => (
            <div className="type-row" key={token}>
              <span className="type-label">
                {label}
                <br />
                {token}
              </span>
              <span style={style}>
                落ち着いた、文書中心のワークスペース。Calm, document-first work.
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="gallery-section">
        <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Controls and states
        </h2>
        <div className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1">
          <div className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
            <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
              Buttons
            </h3>
            <div
              className="flex flex-wrap items-center gap-[var(--space-3)]"
              style={{ marginTop: "var(--space-5)" }}
            >
              <button className={buttonVariants({ variant: "primary" })} type="button">
                Primary
              </button>
              <button className={buttonVariants()} type="button">
                Secondary
              </button>
              <button className={buttonVariants({ variant: "ghost" })} type="button">
                Ghost
              </button>
              <button className={buttonVariants()} type="button" disabled>
                Disabled
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
            <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
              Badges
            </h3>
            <div
              className="flex flex-wrap items-center gap-[var(--space-3)]"
              style={{ marginTop: "var(--space-5)" }}
            >
              <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                Default
              </span>
              <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted bg-accent-subtle text-accent">
                Accent
              </span>
              <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted bg-success-subtle text-success">
                <span className="dot" />
                Done
              </span>
              <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted bg-warning-subtle text-warning">
                Due soon
              </span>
            </div>
          </div>

          <div className="col-span-full rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
            <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
              Form controls
            </h3>
            <div
              className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1"
              style={{ marginTop: "var(--space-5)" }}
            >
              <label
                className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
                style={{ gridColumn: "span 6" }}
                htmlFor="gallery-name"
              >
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  Project name
                </span>
                <Input id="gallery-name" defaultValue="Product website" />
              </label>
              <label
                className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
                style={{ gridColumn: "span 6" }}
                htmlFor="gallery-key"
              >
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  Key
                </span>
                <Input
                  className="font-[family-name:var(--font-mono)]"
                  id="gallery-key"
                  defaultValue="PROJ"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="gallery-section">
        <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Product patterns
        </h2>
        <div className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1">
          <div className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
            <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
              Project marks
            </h3>
            <p className="mt-[var(--space-2)] mb-[var(--space-4)] text-[length:var(--text-sm)] text-fg-muted">
              A stable hue from the key keeps a project recognizable in the sidebar, tables, and
              cards.
            </p>
            <div
              className="flex flex-wrap items-center gap-[var(--space-3)]"
              style={{ marginTop: "var(--space-5)" }}
            >
              {["PROJ", "OPS", "DOCS", "WEB", "OPS2"].map((key, index) => (
                <span
                  className="flex flex-wrap items-center gap-[var(--space-3)]"
                  key={key}
                  style={{ gap: "var(--space-2)" }}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-grid size-[var(--space-8)] shrink-0 place-items-center rounded-lg bg-muted text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.02em] text-fg-muted",
                      PROJECT_MARK_CLASSES[index % PROJECT_MARK_CLASSES.length],
                    )}
                  >
                    {key.charAt(0)}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-fg-subtle">{key}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
            <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
              Board card
            </h3>
            <div style={{ marginTop: "var(--space-5)" }}>
              <div className="relative shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-surface">
                <div className="flex w-full flex-col gap-[var(--space-3)] border-0 bg-transparent pb-[var(--space-3)] pl-[var(--space-4)] pr-[var(--space-8)] pt-[var(--space-4)] text-left text-inherit">
                  <span className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)]">
                    <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                      PROJ-124
                    </span>
                    <Badge>Medium</Badge>
                    <Badge>3</Badge>
                  </span>
                  <strong className="line-clamp-2 overflow-hidden text-[length:var(--text-sm)] font-[number:var(--weight-medium)] leading-[1.45]">
                    システム設計書の更新
                  </strong>
                  <span className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)] text-[length:var(--text-xs)] text-fg-subtle">
                    <span className="max-w-[12ch] truncate">A. Ito</span>
                    <span className="ml-auto tabular-nums">Dec 4</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-full rounded-xl border border-line-subtle bg-surface p-[var(--space-6)]">
            <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
              Empty state and call to action
            </h3>
            <div className="grid justify-items-center gap-[var(--space-2)] rounded-xl border border-line-subtle bg-surface px-[var(--space-7)] py-[var(--space-7)] text-center [&_strong]:text-[length:var(--text-md)] [&_strong]:font-[number:var(--weight-semibold)]">
              <div className="mx-auto mb-[var(--space-3)] grid size-[var(--space-8)] place-items-center rounded-lg border border-line-subtle bg-subtle text-fg-subtle">
                <FolderKanban aria-hidden="true" className="size-4 shrink-0" />
              </div>
              <strong>No projects yet</strong>
              <p className="mt-[var(--space-2)] mb-[var(--space-4)] text-[length:var(--text-sm)] text-fg-muted">
                Create a project with a default workflow in one step.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="gallery-section">
        <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Primitives
        </h2>
        <PrimitivesGallery />
      </section>

      <section className="gallery-section">
        <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
          Lists and empty states
        </h2>
        <div className="list">
          <div className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row">
            <div className="flex flex-wrap items-center gap-[var(--space-3)]">
              <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted bg-accent-subtle text-accent">
                PROJ-38
              </span>
              <span>請求書のエクスポートを追加する</span>
            </div>
            <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted bg-success-subtle text-success">
              Done
            </span>
          </div>
          <div className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row">
            <div className="flex flex-wrap items-center gap-[var(--space-3)]">
              <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                PROJ-39
              </span>
              <span>Make the sign-in link scanner-safe</span>
            </div>
            <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
              In Progress
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
