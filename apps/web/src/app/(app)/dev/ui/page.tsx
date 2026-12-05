import { FolderKanban } from "lucide-react";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { PrimitivesGallery } from "@/components/primitives-gallery";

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
          <h1 className="h1">Design system</h1>
          <p className="sub">
            Canonical tokens from{" "}
            <span className="font-[family-name:var(--font-mono)]">packages/ui/src/tokens.css</span>.
            This gallery is the browsable contract for light and dark themes.
          </p>
        </div>
        <span className="badge badge--success">Token contract</span>
      </div>

      <section className="gallery-section">
        <h2 className="h2">Neutral ramp</h2>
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
        <h2 className="h2">Accent ramp</h2>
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
        <h2 className="h2">Semantic roles</h2>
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
        <h2 className="h2">Typography</h2>
        <div className="card card--wide">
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
        <h2 className="h2">Controls and states</h2>
        <div className="grid">
          <div className="card">
            <h3 className="card-title">Buttons</h3>
            <div
              className="flex flex-wrap items-center gap-[var(--space-3)]"
              style={{ marginTop: "var(--space-5)" }}
            >
              <button className="btn btn--primary" type="button">
                Primary
              </button>
              <button className="btn" type="button">
                Secondary
              </button>
              <button className="btn btn--ghost" type="button">
                Ghost
              </button>
              <button className="btn" type="button" disabled>
                Disabled
              </button>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">Badges</h3>
            <div
              className="flex flex-wrap items-center gap-[var(--space-3)]"
              style={{ marginTop: "var(--space-5)" }}
            >
              <span className="badge">Default</span>
              <span className="badge badge--accent">Accent</span>
              <span className="badge badge--success">
                <span className="dot" />
                Done
              </span>
              <span className="badge badge--warning">Due soon</span>
            </div>
          </div>

          <div className="card card--wide">
            <h3 className="card-title">Form controls</h3>
            <div className="grid" style={{ marginTop: "var(--space-5)" }}>
              <label className="field" style={{ gridColumn: "span 6" }} htmlFor="gallery-name">
                <span className="label">Project name</span>
                <input className="input" id="gallery-name" defaultValue="Product website" />
              </label>
              <label className="field" style={{ gridColumn: "span 6" }} htmlFor="gallery-key">
                <span className="label">Key</span>
                <input
                  className="input font-[family-name:var(--font-mono)]"
                  id="gallery-key"
                  defaultValue="PROJ"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="gallery-section">
        <h2 className="h2">Product patterns</h2>
        <div className="grid">
          <div className="card">
            <h3 className="card-title">Project marks</h3>
            <p className="card-copy">
              A stable hue from the key keeps a project recognizable in the sidebar, tables, and
              cards.
            </p>
            <div
              className="flex flex-wrap items-center gap-[var(--space-3)]"
              style={{ marginTop: "var(--space-5)" }}
            >
              {["PROJ", "OPS", "DOCS", "WEB", "OPS2"].map((key) => (
                <span
                  className="flex flex-wrap items-center gap-[var(--space-3)]"
                  key={key}
                  style={{ gap: "var(--space-2)" }}
                >
                  <span aria-hidden="true" className={`project-mark project-mark--${key.length}`}>
                    {key.charAt(0)}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-fg-subtle">{key}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">Board card</h3>
            <div style={{ marginTop: "var(--space-5)" }}>
              <div className="board-card">
                <div className="board-card-main">
                  <span className="board-card-top">
                    <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
                      PROJ-124
                    </span>
                    <span className="badge">Medium</span>
                    <span className="badge">3</span>
                  </span>
                  <strong className="board-card-title">システム設計書の更新</strong>
                  <span className="board-card-meta">
                    <span className="avatar-name">A. Ito</span>
                    <span className="due">Dec 4</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="card card--wide">
            <h3 className="card-title">Empty state and call to action</h3>
            <div className="empty">
              <div className="empty-mark">
                <FolderKanban aria-hidden="true" className="nav-icon" />
              </div>
              <strong>No projects yet</strong>
              <p className="card-copy">Create a project with a default workflow in one step.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="gallery-section">
        <h2 className="h2">Primitives</h2>
        <PrimitivesGallery />
      </section>

      <section className="gallery-section">
        <h2 className="h2">Lists and empty states</h2>
        <div className="list">
          <div className="list-row">
            <div className="flex flex-wrap items-center gap-[var(--space-3)]">
              <span className="badge badge--accent">PROJ-38</span>
              <span>請求書のエクスポートを追加する</span>
            </div>
            <span className="badge badge--success">Done</span>
          </div>
          <div className="list-row">
            <div className="flex flex-wrap items-center gap-[var(--space-3)]">
              <span className="badge">PROJ-39</span>
              <span>Make the sign-in link scanner-safe</span>
            </div>
            <span className="badge">In Progress</span>
          </div>
        </div>
      </section>
    </>
  );
}
