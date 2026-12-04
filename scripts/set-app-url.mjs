#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const args = process.argv.slice(2);

function usage() {
  console.log("Usage: pnpm app:url <http(s)://host[:port]> [--env-file .env]");
  console.log("       pnpm app:url            # print the current APP_URL");
  console.log("Updates APP_URL in the env file used by the local web app and emails.");
}

let envFile = ".env";
let value = null;

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === "--env-file") {
    envFile = args[index + 1] ?? "";
    index += 1;
  } else if (arg === "--help" || arg === "-h") {
    usage();
    process.exit(0);
  } else if (value === null) {
    value = arg;
  } else {
    console.error(`app:url: unexpected argument ${arg}`);
    process.exit(1);
  }
}

const envPath = path.resolve(ROOT, envFile);
const current = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
const match = /^APP_URL=(.*)$/m.exec(current);

if (value === null) {
  console.log(match?.[1] ?? "(APP_URL is not set)");
  process.exit(0);
}

let url;
try {
  url = new URL(value);
} catch {
  console.error(`app:url: ${value} is not a valid URL`);
  process.exit(1);
}

if (url.protocol !== "http:" && url.protocol !== "https:") {
  console.error("app:url: APP_URL must use http or https");
  process.exit(1);
}

const normalized = url.toString().replace(/\/$/, "");
const line = `APP_URL=${normalized}`;
const next = match
  ? current.replace(/^APP_URL=.*$/m, line)
  : `${current}${current && !current.endsWith("\n") ? "\n" : ""}${line}\n`;

writeFileSync(envPath, next);
console.log(`APP_URL=${normalized} (${envFile})`);
console.log("Restart the web app (and worker) so emails and cookies use the new origin.");
if (process.env.VERCEL) {
  console.log("Update the same variable in the Vercel project settings for deployments.");
}
