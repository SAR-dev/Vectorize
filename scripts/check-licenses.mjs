import { execFileSync } from "node:child_process";

const raw = execFileSync("pnpm", ["licenses", "list", "--json"], {
  encoding: "utf8",
  maxBuffer: 32 * 1024 * 1024,
});
const data = JSON.parse(raw);
const blocked = [];
const blockedPattern = /(^|\s)(A?GPL|SSPL|BUSL|Commons-Clause|UNLICENSED)/i;

for (const [license, packages] of Object.entries(data)) {
  if (!blockedPattern.test(license)) {
    continue;
  }

  for (const pkg of packages) {
    if (pkg.name?.startsWith("@app/") || pkg.name === "vectorize") {
      continue;
    }
    blocked.push(`${pkg.name}@${pkg.versions?.join(",")} (${license})`);
  }
}

if (blocked.length > 0) {
  console.error("Disallowed dependency licenses:");
  for (const entry of blocked) {
    console.error(`- ${entry}`);
  }
  process.exit(1);
}

console.log("Dependency licenses OK");
