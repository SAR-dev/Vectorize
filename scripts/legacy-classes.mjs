#!/usr/bin/env node
/**
 * Reports the legacy classes left in `apps/web/src/app/globals.css`.
 *
 * A class counts as referenced when its name appears as a whole token in any
 * `.ts`/`.tsx` file, when a dynamic `prefix--${...}` pattern is used, or when
 * an E2E spec selects it. Anything else is dead CSS.
 *
 * Usage:
 *   node scripts/legacy-classes.mjs            report
 *   node scripts/legacy-classes.mjs --json     machine readable
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

// postcss is not a direct dependency; resolve the copy that @tailwindcss/postcss uses.
const webRequire = createRequire(path.resolve(import.meta.dirname, "../apps/web/package.json"));
const postcss = createRequire(webRequire.resolve("@tailwindcss/postcss"))("postcss");

const ROOT = path.resolve(import.meta.dirname, "..");
const CSS_FILE = path.join(ROOT, "apps/web/src/app/globals.css");
const SOURCE_DIRS = ["apps/web/src", "packages/ui/src", "e2e"];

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

const sources = SOURCE_DIRS.flatMap((dir) => {
  const full = path.join(ROOT, dir);
  try {
    return walk(full);
  } catch {
    return [];
  }
});

const STRING_LITERAL = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g;

/** Only class names inside string literals count; identifiers do not. */
const sourceText = new Map(
  sources.map((file) => {
    const text = readFileSync(file, "utf8").replace(
      /data-testid\s*=\s*["'][^"']*["']/g,
      "data-testid",
    );
    const literals = (text.match(STRING_LITERAL) ?? []).join("\n");
    return [file, `${literals}\n${text.includes("className") ? "" : ""}`];
  }),
);

function references(name) {
  const token = new RegExp(
    `(^|[^A-Za-z0-9_-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9_-])`,
  );
  for (const [file, text] of sourceText) {
    if (token.test(text)) {
      return file;
    }
  }

  const dynamic = name.includes("--") ? name.split("--")[0] : null;
  if (dynamic) {
    for (const [, text] of sourceText) {
      if (text.includes(`${dynamic}--\${`)) {
        return `dynamic:${dynamic}--\${...}`;
      }
    }
  }

  return null;
}

/** A rule is dead when every class it selects is unreferenced. */
function deadRule(rule, dead) {
  const names = [...rule.selector.matchAll(/\.(-?[A-Za-z_][A-Za-z0-9_-]*)/g)].map((m) => m[1]);
  if (names.length === 0) {
    return false;
  }
  return names.every((name) => dead.has(name));
}

function prune(root, dead) {
  let removed = 0;
  root.walkRules((rule) => {
    if (deadRule(rule, dead)) {
      removed += rule.source?.end?.line - rule.source?.start?.line + 1 || 0;
      rule.remove();
    }
  });

  // Drop containers that only held dead rules.
  root.walkAtRules((atRule) => {
    if (/media|supports|layer/.test(atRule.name) && atRule.nodes?.length === 0) {
      atRule.remove();
    }
  });

  return removed;
}

const css = readFileSync(CSS_FILE, "utf8");
const root = postcss.parse(css);

const classes = new Map();
root.walkRules((rule) => {
  if (rule.parent?.type === "atrule" && /keyframes/.test(rule.parent.name)) {
    return;
  }
  const names = new Set();
  for (const match of rule.selector.matchAll(/\.(-?[A-Za-z_][A-Za-z0-9_-]*)/g)) {
    names.add(match[1]);
  }
  for (const name of names) {
    if (!classes.has(name)) {
      classes.set(name, { name, rules: 0, lines: 0 });
    }
    const entry = classes.get(name);
    entry.rules += 1;
    entry.lines += rule.source?.end?.line - rule.source?.start?.line + 1 || 0;
  }
});

const rows = [...classes.values()]
  .map((entry) => ({ ...entry, usedBy: references(entry.name) }))
  .sort((a, b) => a.name.localeCompare(b.name));

const maxIndex = process.argv.indexOf("--max-lines");
const maxLines = maxIndex === -1 ? null : Number(process.argv[maxIndex + 1]);

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  const unused = rows.filter((row) => !row.usedBy);
  const used = rows.filter((row) => row.usedBy);

  if (process.argv.includes("--prune")) {
    const removed = prune(root, new Set(unused.map((row) => row.name)));
    writeFileSync(CSS_FILE, `${root.toString().trimEnd()}\n`);
    console.log(`Removed ${removed} lines of dead CSS from globals.css`);
  }

  console.log(`globals.css: ${css.split("\n").length} lines, ${rows.length} classes`);
  console.log(`referenced: ${used.length}   unreferenced: ${unused.length}`);
  console.log(`unreferenced rule lines: ${unused.reduce((total, row) => total + row.lines, 0)}`);
  console.log("");
  console.log("Unreferenced classes:");
  for (const row of unused) {
    console.log(`  .${row.name}`);
  }

  if (maxLines !== null) {
    const totals = css.split("\n").length;
    if (Number.isNaN(maxLines)) {
      console.error("--max-lines expects a number");
      process.exit(1);
    }
    if (totals > maxLines) {
      console.error(`globals.css has ${totals} lines, over the ${maxLines} line budget`);
      process.exit(1);
    }
    console.log(`\nglobals.css is within budget (${totals} <= ${maxLines})`);
  }
}
