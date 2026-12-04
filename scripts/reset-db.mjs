#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import postgres from "postgres";

process.loadEnvFile?.(".env");

const args = new Set(process.argv.slice(2));
const skipPrompt = args.has("--yes") || args.has("-y");
const seed = args.has("--seed");
const force = args.has("--force");

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("db:reset: DATABASE_URL is required");
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(databaseUrl);
} catch {
  console.error("db:reset: DATABASE_URL is not a valid URL");
  process.exit(1);
}

if (process.env.NODE_ENV === "production" && !force) {
  console.error("db:reset: refusing to wipe a production database without --force");
  process.exit(1);
}

const target = `${parsed.hostname}${parsed.pathname}`;
console.log(`db:reset will DROP and recreate the public schema on ${target}`);
if (seed) {
  console.log("It will then run migrations and seed demo data.");
}

if (!skipPrompt) {
  if (!stdin.isTTY) {
    console.error("db:reset: pass --yes to run non-interactively");
    process.exit(1);
  }
  const rl = createInterface({ input: stdin, output: stdout });
  const answer = await rl.question('Type "RESET" to continue: ');
  rl.close();
  if (answer !== "RESET") {
    console.log("Cancelled.");
    process.exit(1);
  }
}

const sql = postgres(databaseUrl, { max: 1, onnotice: () => undefined });
try {
  await sql`drop schema public cascade`;
  await sql`create schema public`;
} finally {
  await sql.end();
}

console.log("Schema reset. Applying migrations…");
execFileSync("pnpm", ["db:migrate"], { stdio: "inherit" });

if (seed) {
  console.log("Seeding…");
  execFileSync("pnpm", ["db:seed"], { stdio: "inherit" });
}

console.log("Database reset complete.");
