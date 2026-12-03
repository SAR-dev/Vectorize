import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const output = process.argv[2] ?? "/tmp/vectorize-confluence-fixture";
const count = Number(process.argv[3] ?? 1000);

if (!Number.isInteger(count) || count < 1) {
  throw new Error("usage: node scripts/generate-confluence-fixture.mjs <dir> <page-count>");
}

await mkdir(output, { recursive: true });

await writeFile(
  path.join(output, "spaces.json"),
  `${JSON.stringify(
    [{ id: "space-load", key: "LOAD", name: "Load test", status: "current", homepageId: "page-0" }],
    null,
    2,
  )}\n`,
);

const pages = Array.from({ length: count }, (_, index) => {
  const group = Math.floor(index / 10);
  return {
    id: `page-${index}`,
    title: `Load page ${index} 日本語`,
    spaceId: "space-load",
    status: "current",
    parentId: index % 10 === 0 ? null : `page-${group * 10}`,
    body: {
      storage: {
        value: `<h1>Load page ${index}</h1><p>設計と実装のメモ ${index}。</p>`,
      },
    },
    version: { number: 1, createdAt: "2026-01-01T00:00:00.000Z" },
  };
});

await writeFile(path.join(output, "pages.json"), `${JSON.stringify(pages, null, 2)}\n`);
console.log(`Wrote ${count} pages to ${output}`);
