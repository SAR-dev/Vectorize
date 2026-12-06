#!/usr/bin/env node
/**
 * Replaces legacy class tokens inside `className` literals with the equivalent
 * Tailwind utilities. Only string content in a `className` attribute is
 * touched, so identifiers such as `row.id` are never rewritten.
 *
 *   node scripts/convert-legacy-classes.mjs --map row,stack,subtle,mono
 *   node scripts/convert-legacy-classes.mjs --map row --dry
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const ROOT = path.resolve(import.meta.dirname, "..");
const DIRS = ["apps/web/src", "packages/ui/src"];

export const MAPPINGS = {
  row: "flex flex-wrap items-center gap-[var(--space-3)]",
  "row--form": "items-end",
  "row--between": "justify-between",
  "row--check": "min-h-[var(--control-md)]",
  "row--spaced": "mt-[var(--space-3)]",
  "row--nowrap": "flex-nowrap",
  "row--end": "justify-end",
  stack: "grid gap-[var(--space-4)]",
  "stack--spaced": "mt-[var(--space-4)]",
  subtle: "text-fg-subtle",
  mono: "font-[family-name:var(--font-mono)]",
  field: "grid gap-[var(--space-2)] mb-[var(--space-5)]",
  label: "text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted",
  toolbar: "flex flex-wrap items-center justify-between gap-[var(--space-4)] mb-[var(--space-5)]",
  "toolbar-start": "flex min-w-0 flex-wrap items-center gap-[var(--space-3)]",
  "toolbar-end": "flex min-w-0 flex-wrap items-center gap-[var(--space-3)]",
  "toolbar-summary": "text-[length:var(--text-xs)] tabular-nums text-fg-subtle",
  "table-toolbar": "flex items-center justify-between gap-[var(--space-3)] mb-[var(--space-3)]",
  "sort-button":
    "inline-flex cursor-pointer items-center gap-[var(--space-1)] border-0 bg-transparent p-0 tracking-[inherit] text-inherit",
  "advanced-filter":
    "mb-[var(--space-4)] [&>summary]:mb-[var(--space-2)] [&>summary]:inline-flex [&>summary]:cursor-pointer [&>summary]:items-center [&>summary]:gap-[var(--space-2)] [&>summary]:text-fg-subtle",
  "filter-bar":
    "mb-[var(--space-4)] flex items-center gap-[var(--space-3)] rounded-lg border border-line-subtle bg-surface p-[var(--space-3)] shadow-[var(--shadow-sm)]",
  "bulk-bar":
    "mb-[var(--space-3)] flex flex-wrap items-center gap-[var(--space-2)] rounded-md border border-line bg-surface p-[var(--space-3)]",
  "saved-filters": "mb-[var(--space-4)] flex flex-wrap items-center gap-[var(--space-2)]",
  "list-quick-filters": "mb-[var(--space-3)] flex flex-wrap items-center gap-[var(--space-3)]",
  empty:
    "grid justify-items-center gap-[var(--space-2)] rounded-xl border border-line-subtle bg-surface px-[var(--space-7)] py-[var(--space-7)] text-center [&_strong]:text-[length:var(--text-md)] [&_strong]:font-[number:var(--weight-semibold)]",
  "empty-mark":
    "mx-auto mb-[var(--space-3)] grid size-[var(--space-8)] place-items-center rounded-lg border border-line-subtle bg-subtle text-fg-subtle",
  "search-field": "relative flex w-[min(100%,300px)] items-center",
  "filter-input": "relative flex flex-1 items-center",
  "settings-layout":
    "grid grid-cols-[180px_minmax(0,1fr)] items-start gap-[var(--space-7)] max-[1024px]:grid-cols-1 max-[1024px]:gap-[var(--space-5)]",
  "settings-nav":
    "grid gap-0 border-r border-line-subtle pr-[var(--space-5)] max-[1024px]:flex max-[1024px]:overflow-x-auto max-[1024px]:border-r-0 max-[1024px]:border-b max-[1024px]:border-line-subtle max-[1024px]:pb-[var(--space-3)]",
  "settings-nav-link":
    "flex min-h-[var(--row-height)] items-center gap-[var(--space-3)] rounded-md px-[var(--space-3)] text-[length:var(--text-sm)] font-[number:var(--weight-medium)] text-fg-muted hover:bg-subtle hover:text-fg max-[1024px]:shrink-0",
  "settings-nav-link--active": "bg-accent-subtle text-accent",
  "settings-content": "min-w-0",
  "settings-index-row": "justify-start text-fg-muted hover:text-fg",
  "settings-index-icon":
    "grid size-[var(--control-sm)] shrink-0 place-items-center rounded-md bg-accent-subtle text-accent",
  "settings-index-copy": "grid min-w-0 gap-0 text-[length:var(--text-sm)]",
  "project-layout":
    "grid grid-cols-[200px_minmax(0,1fr)] items-start gap-[var(--space-7)] max-[1024px]:grid-cols-1 max-[1024px]:gap-[var(--space-5)]",
  "project-nav":
    "sticky top-[calc(var(--topbar-h)+var(--space-5))] flex min-w-0 flex-col gap-[var(--space-4)] border-r border-line-subtle pr-[var(--space-5)] max-[1024px]:static max-[1024px]:gap-[var(--space-3)] max-[1024px]:border-r-0 max-[1024px]:border-b max-[1024px]:border-line-subtle max-[1024px]:pb-[var(--space-4)]",
  "project-nav-head":
    "grid gap-[var(--space-3)] max-[1024px]:grid-cols-[minmax(0,1fr)_minmax(140px,220px)] max-[1024px]:items-center max-[760px]:grid-cols-1",
  "project-nav-brand":
    "flex min-w-0 items-center gap-[var(--space-3)] rounded-md p-[var(--space-2)] transition-colors hover:bg-subtle",
  "project-nav-brand-copy":
    "grid min-w-0 leading-[1.25] [&_strong]:truncate [&_strong]:text-[length:var(--text-sm)] [&_strong]:font-[number:var(--weight-semibold)]",
  "project-nav-copy":
    "m-0 line-clamp-3 text-[length:var(--text-xs)] leading-[1.5] text-fg-subtle max-[1024px]:hidden",
  "project-nav-links":
    "grid gap-0 max-[1024px]:flex max-[1024px]:gap-[var(--space-2)] max-[1024px]:overflow-x-auto max-[1024px]:pb-[var(--space-1)]",
  "project-nav-link":
    "flex min-h-[var(--row-height)] items-center gap-[var(--space-3)] rounded-md px-[var(--space-3)] text-[length:var(--text-sm)] font-[number:var(--weight-medium)] text-fg-muted transition-colors hover:bg-subtle hover:text-fg max-[1024px]:shrink-0 max-[1024px]:border max-[1024px]:border-line-subtle max-[1024px]:bg-surface",
  "project-nav-link--active":
    "bg-accent-subtle text-accent shadow-[inset_2px_0_0_var(--accent)] max-[1024px]:shadow-none",
  "project-nav-all":
    "mt-auto flex items-center gap-[var(--space-3)] border-t border-line-subtle px-[var(--space-3)] pt-[var(--space-4)] text-[length:var(--text-xs)] text-fg-subtle hover:text-fg max-[1024px]:mt-0 max-[1024px]:border-t-0 max-[1024px]:pt-0",
  "project-main": "min-w-0",
  "project-nav-brand-row": "flex min-w-0 items-center gap-[var(--space-1)]",
  "project-key": "font-[family-name:inherit] font-[number:var(--weight-semibold)] tracking-[0]",
  "project-star":
    "grid size-[var(--control-sm)] shrink-0 place-items-center rounded-sm border-0 bg-transparent text-fg-subtle hover:bg-subtle hover:text-fg",
  "project-star--active": "text-warning",
  "project-mark":
    "inline-grid size-[var(--space-8)] shrink-0 place-items-center rounded-lg bg-muted text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.02em] text-fg-muted",
  "project-mark--compact": "size-[var(--space-6)] rounded-sm",
  workspace: "min-w-0",
  "shell-nav": "relative [&[aria-current=page]]:shadow-[inset_2px_0_0_var(--accent)]",
  "sidebar-project":
    "flex min-w-0 items-center gap-[var(--space-3)] rounded-md px-[var(--space-3)] py-[var(--space-2)] text-fg-muted transition-[background-color,color] hover:bg-subtle hover:text-fg [&[aria-current=page]]:bg-accent-subtle [&[aria-current=page]]:text-accent [&[aria-current=page]]:shadow-[inset_2px_0_0_var(--accent)]",
  "sidebar-project-copy": "grid min-w-0 gap-0 leading-[1.2]",
  "sidebar-project-name":
    "truncate text-[length:var(--text-sm)] font-[number:var(--weight-medium)]",
  "sidebar-project-key":
    "truncate font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] tracking-[0.04em] text-fg-subtle",
  "brand-mark": "block size-[var(--space-7)] shrink-0 rounded-md object-contain",
  "topbar-search":
    "border border-line bg-surface transition-[border-color,box-shadow,color] hover:border-line hover:shadow-[0_0_0_1px_var(--border-subtle)]",
  chip: "inline-flex cursor-pointer items-center gap-[var(--space-2)] rounded-full border border-line bg-surface px-[var(--space-3)] py-[var(--space-1)] font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-muted hover:border-line-strong hover:text-fg",
  "chip-action": "cursor-pointer border-0 bg-transparent p-0 text-inherit",
  "card-title": "m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]",
  "card-copy": "mt-[var(--space-2)] mb-[var(--space-4)] text-[length:var(--text-sm)] text-fg-muted",
  h1: "m-0 text-[length:var(--text-title)] font-[number:var(--weight-semibold)] leading-[var(--leading-tight)] tracking-[-0.01em]",
  h2: "mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]",
  "nav-icon": "size-4 shrink-0",
  badge:
    "inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted",
  "badge--success": "bg-success-subtle text-success",
  "badge--accent": "bg-accent-subtle text-accent",
  "badge--warning": "bg-warning-subtle text-warning",
};

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full, files);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

/** Rewrites class tokens inside one quoted literal body. */
function rewrite(body, mappings) {
  const tokens = body.split(/\s+/).filter(Boolean);
  let changed = false;
  const out = [];
  for (const token of tokens) {
    const mapped = mappings[token];
    if (mapped) {
      changed = true;
      out.push(...mapped.split(" "));
    } else {
      out.push(token);
    }
  }
  if (!changed) {
    return null;
  }

  // A modifier wins over the base utility it contradicts.
  const drop = (when, target) => {
    if (out.includes(when)) {
      const index = out.indexOf(target);
      if (index !== -1) {
        out.splice(index, 1);
      }
    }
  };
  drop("items-end", "items-center");
  drop("flex-nowrap", "flex-wrap");

  return out.join(" ");
}

/** Rewrites string literals inside a `className` initializer, skipping `${}` code. */
function rewriteInitializer(raw, mappings) {
  let out = "";
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < raw.length && raw[j] !== ch) {
        j += raw[j] === "\\" ? 2 : 1;
      }
      const body = raw.slice(i + 1, j);
      const replaced = rewrite(body, mappings);
      out += ch + (replaced ?? body) + (raw[j] ?? "");
      i = j + 1;
      continue;
    }
    if (ch === "`") {
      out += ch;
      i += 1;
      let segment = "";
      while (i < raw.length) {
        if (raw[i] === "`") {
          break;
        }
        if (raw[i] === "$" && raw[i + 1] === "{") {
          const replaced = rewrite(segment, mappings);
          out += replaced ?? segment;
          segment = "";
          let depth = 0;
          const start = i;
          do {
            if (raw[i] === "{") depth += 1;
            else if (raw[i] === "}") depth -= 1;
            i += 1;
          } while (i < raw.length && depth > 0);
          out += raw.slice(start, i);
          continue;
        }
        segment += raw[i];
        i += 1;
      }
      const replaced = rewrite(segment, mappings);
      out += replaced ?? segment;
      if (raw[i] === "`") {
        out += "`";
        i += 1;
      }
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

const args = process.argv.slice(2);
const mapArg = args[args.indexOf("--map") + 1] ?? "";
const wanted = mapArg
  .split(",")
  .map((key) => key.trim())
  .filter(Boolean);
if (wanted.length === 0) {
  throw new Error("Pass --map with a comma separated list, e.g. --map row,stack");
}
const mappings = Object.fromEntries(wanted.map((key) => [key, MAPPINGS[key]]));
for (const [key, value] of Object.entries(mappings)) {
  if (!value) {
    throw new Error(`No mapping for ${key}`);
  }
}

const dry = args.includes("--dry");
let filesChanged = 0;
let replacements = 0;

for (const dir of DIRS) {
  for (const file of walk(path.join(ROOT, dir))) {
    const source = readFileSync(file, "utf8");
    if (!source.includes("className")) {
      continue;
    }
    const sourceFile = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );

    const edits = [];
    const visit = (node) => {
      if (
        ts.isJsxAttribute(node) &&
        node.name.getText(sourceFile) === "className" &&
        node.initializer
      ) {
        const start = node.initializer.getStart(sourceFile);
        const end = node.initializer.getEnd();
        const raw = source.slice(start, end);
        const next = rewriteInitializer(raw, mappings);
        if (next !== raw) {
          edits.push({ start, end, next });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);

    if (edits.length === 0) {
      continue;
    }

    let updated = source;
    for (const edit of edits.sort((a, b) => b.start - a.start)) {
      updated = updated.slice(0, edit.start) + edit.next + updated.slice(edit.end);
    }
    replacements += edits.length;
    filesChanged += 1;
    if (!dry) {
      writeFileSync(file, updated);
    }
    console.log(`${path.relative(ROOT, file)} (${edits.length})`);
  }
}

console.log(
  `${dry ? "Would update" : "Updated"} ${filesChanged} files, ${replacements} className values`,
);
