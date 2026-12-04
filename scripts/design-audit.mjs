#!/usr/bin/env node
/*
 * Design contract audit.
 *
 * Two mechanical checks that keep the visual system honest:
 *
 *   1. Light/dark WCAG contrast for the semantic token pairs in
 *      packages/ui/src/tokens.css (contract §8.2, §8.9).
 *   2. No raw hex/rgb/hsl colors in TSX or arbitrary Tailwind color classes.
 *      Components must consume tokens (contract §8.1).
 *
 * Run with `pnpm design:audit`. Exit code 1 means a blocker for a UI PR.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const TOKENS_FILE = path.join(ROOT, "packages/ui/src/tokens.css");
const SCAN_ROOTS = [path.join(ROOT, "apps/web/src"), path.join(ROOT, "packages/ui/src")];
const SOURCE_EXTENSIONS = new Set([".tsx", ".ts", ".css"]);
// The token source is where raw color belongs. Theme metadata (browser chrome,
// PWA icons) and globals.css are the style/metadata layer, not components.
const RAW_COLOR_ALLOWLIST = new Set([
  "packages/ui/src/tokens.css",
  "apps/web/src/app/globals.css",
  "apps/web/src/app/layout.tsx",
  "apps/web/src/app/manifest.ts",
]);

const TEXT_PAIRS = [
  ["fg-default", "bg-canvas"],
  ["fg-default", "bg-surface"],
  ["fg-default", "bg-subtle"],
  ["fg-muted", "bg-canvas"],
  ["fg-muted", "bg-surface"],
  ["fg-muted", "bg-subtle"],
  ["fg-subtle", "bg-canvas"],
  ["fg-subtle", "bg-surface"],
  ["fg-subtle", "bg-subtle"],
  ["fg-subtle", "bg-muted"],
  ["accent", "bg-surface"],
  ["accent", "accent-subtle"],
  ["accent-fg", "accent"],
  ["accent-fg", "accent-hover"],
  ["fg-on-success", "success"],
  ["fg-on-warning", "warning"],
  ["fg-on-danger", "danger"],
  ["success", "success-subtle"],
  ["warning", "warning-subtle"],
  ["danger", "danger-subtle"],
  ["info", "info-subtle"],
];

const NON_TEXT_PAIRS = [
  ["border-default", "bg-surface", 3],
  ["border-strong", "bg-surface", 3],
  ["focus-ring", "bg-surface", 3],
  ["status-todo", "bg-surface", 3],
  ["status-in-progress", "bg-surface", 3],
  ["status-done", "bg-surface", 3],
];

const RAW_COLOR_PATTERNS = [
  { label: "hex color", pattern: /#(?:[0-9a-fA-F]{3,8})\b/g },
  { label: "rgb color", pattern: /\brgba?\([^)]*\)/g },
  { label: "hsl color", pattern: /\bhsla?\([^)]*\)/g },
  {
    label: "arbitrary Tailwind color",
    pattern: /(?:bg|text|border|ring|from|to|via|fill|stroke)-\[[^\]]*(?:#|rgb|hsl)[^\]]*\]/g,
  },
];

function parseTokenBlocks(css) {
  const blocks = [];
  const blockPattern = /(:root|\[data-theme="dark"\])\s*\{([^}]*)\}/g;
  let match = blockPattern.exec(css);

  while (match) {
    const declarations = new Map();
    const declarationPattern = /(--[\w-]+)\s*:\s*([^;]+);/g;
    let declaration = declarationPattern.exec(match[2]);

    while (declaration) {
      declarations.set(declaration[1], declaration[2].trim());
      declaration = declarationPattern.exec(match[2]);
    }

    blocks.push({ selector: match[1], declarations });
    match = blockPattern.exec(css);
  }

  return blocks;
}

function resolveToken(name, declarations, seen = new Set()) {
  if (seen.has(name)) {
    throw new Error(`Circular token reference: ${[...seen, name].join(" -> ")}`);
  }

  const value = declarations.get(name);
  if (value === undefined) {
    return null;
  }

  const varMatch = value.match(/^var\((--[\w-]+)\)$/);
  if (varMatch) {
    seen.add(name);
    return resolveToken(varMatch[1], declarations, seen);
  }

  return value;
}

function parseColor(value) {
  const normalized = value.trim().toLowerCase();
  const hex = normalized.match(/^#([0-9a-f]{3,8})$/);
  if (hex) {
    let digits = hex[1];
    if (digits.length === 3 || digits.length === 4) {
      digits = [...digits].map((digit) => digit + digit).join("");
    }
    const red = Number.parseInt(digits.slice(0, 2), 16);
    const green = Number.parseInt(digits.slice(2, 4), 16);
    const blue = Number.parseInt(digits.slice(4, 6), 16);
    return { red, green, blue, alpha: 1 };
  }

  const rgb = normalized.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const parts = rgb[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    if (parts.length >= 3 && parts.every((part) => Number.isFinite(part))) {
      return {
        red: parts[0],
        green: parts[1],
        blue: parts[2],
        alpha: parts[3] ?? 1,
      };
    }
  }

  return null;
}

function relativeLuminance({ red, green, blue }) {
  const channel = (value) => {
    const scaled = value / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

function contrastRatio(foreground, background) {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

function checkContrast(declarations, pairs, minimum) {
  const results = [];

  for (const [foregroundToken, backgroundToken, customMinimum] of pairs) {
    const foregroundValue = resolveToken(`--${foregroundToken}`, declarations);
    const backgroundValue = resolveToken(`--${backgroundToken}`, declarations);

    if (!foregroundValue || !backgroundValue) {
      results.push({
        label: `${foregroundToken} on ${backgroundToken}`,
        ratio: null,
        minimum: customMinimum ?? minimum,
        message: "missing token",
      });
      continue;
    }

    const foreground = parseColor(foregroundValue);
    const background = parseColor(backgroundValue);

    if (!foreground || !background) {
      results.push({
        label: `${foregroundToken} on ${backgroundToken}`,
        ratio: null,
        minimum: customMinimum ?? minimum,
        message: `unparseable color (${foregroundValue} / ${backgroundValue})`,
      });
      continue;
    }

    const ratio = contrastRatio(foreground, background);
    results.push({
      label: `${foregroundToken} on ${backgroundToken}`,
      ratio,
      minimum: customMinimum ?? minimum,
      message: ratio + 0.001 >= (customMinimum ?? minimum) ? "pass" : "below minimum",
    });
  }

  return results;
}

async function walk(directory, files = []) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return files;
  }

  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === "dist") {
      continue;
    }

    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath, files);
    } else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

async function checkRawColors() {
  const files = (await Promise.all(SCAN_ROOTS.map((root) => walk(root)))).flat();
  const findings = [];

  for (const file of files) {
    const relative = path.relative(ROOT, file).split(path.sep).join("/");
    if (RAW_COLOR_ALLOWLIST.has(relative)) {
      continue;
    }

    const lines = (await readFile(file, "utf8")).split("\n");

    lines.forEach((line, index) => {
      for (const { label, pattern } of RAW_COLOR_PATTERNS) {
        pattern.lastIndex = 0;
        const match = pattern.exec(line);
        if (match) {
          findings.push(`${relative}:${index + 1}  ${label}  ${match[0]}`);
        }
      }
    });
  }

  return findings;
}

async function main() {
  const css = await readFile(TOKENS_FILE, "utf8");
  const blocks = parseTokenBlocks(css);

  if (blocks.length < 2) {
    console.error('design-audit: expected :root and [data-theme="dark"] token blocks');
    process.exit(1);
  }

  let failures = 0;
  const themes = [
    {
      name: "light",
      declarations: blocks.find((block) => block.selector === ":root")?.declarations,
    },
    {
      name: "dark",
      declarations: blocks.find((block) => block.selector === '[data-theme="dark"]')?.declarations,
    },
  ];

  console.log("Design contract audit");
  console.log(`tokens: ${path.relative(ROOT, TOKENS_FILE)}`);

  for (const theme of themes) {
    if (!theme.declarations) {
      console.error(`design-audit: missing ${theme.name} token block`);
      process.exit(1);
    }

    const rows = [
      ...checkContrast(theme.declarations, TEXT_PAIRS, 4.5),
      ...checkContrast(theme.declarations, NON_TEXT_PAIRS, 3),
    ];

    console.log(`\n${theme.name}`);
    for (const row of rows) {
      const ok = row.ratio !== null && row.ratio + 0.001 >= row.minimum;
      if (!ok) {
        failures += 1;
      }
      const ratio = row.ratio === null ? "  ?  " : row.ratio.toFixed(2).padStart(5);
      console.log(
        `${ok ? "  ok" : "FAIL"}  ${ratio}  >= ${row.minimum.toFixed(1)}  ${row.label}${
          row.message === "pass" || row.message === "below minimum" ? "" : `  (${row.message})`
        }`,
      );
    }
  }

  console.log("\nRaw color scan (TSX/TS/CSS outside globals.css)");
  const rawColors = await checkRawColors();
  if (rawColors.length === 0) {
    console.log("  ok  no raw colors found");
  } else {
    failures += rawColors.length;
    for (const finding of rawColors) {
      console.log(`FAIL  ${finding}`);
    }
  }

  if (failures > 0) {
    console.log(`\n${failures} design-contract issue(s). Fix before opening the PR.`);
    process.exit(1);
  }

  console.log("\nAll checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
