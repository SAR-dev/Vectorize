#!/usr/bin/env node
import { spawn } from "node:child_process";

const port = process.env.PORT ?? "3000";
const appUrl = process.env.APP_URL ?? `http://localhost:${port}`;

const env = {
  ...process.env,
  NODE_ENV: process.env.NODE_ENV ?? "development",
  MOCK_MODE: "true",
  DATABASE_URL: process.env.DATABASE_URL ?? "postgres://mock/vectorize",
  APP_URL: appUrl,
  APP_SECRET: process.env.APP_SECRET ?? "mock-only-secret-0123456789abcdef0123456789",
  INITIAL_ADMIN_EMAIL: process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com",
  MAIL_FROM: process.env.MAIL_FROM ?? "Vectorize <noreply@example.com>",
  MAIL_DEV_LOG: "true",
  ALLOWED_EMAIL_DOMAINS: process.env.ALLOWED_EMAIL_DOMAINS ?? "example.com",
  STORAGE_DRIVER: "local",
  STORAGE_LOCAL_PATH: process.env.STORAGE_LOCAL_PATH ?? ".mock-files",
  INSTANCE_TIMEZONE: process.env.INSTANCE_TIMEZONE ?? "UTC",
  DEFAULT_LOCALE: process.env.DEFAULT_LOCALE ?? "en",
};

console.log(`Vectorize mock server: ${appUrl}`);
console.log("Auth: use any email and code 000000. Data is in-memory PGlite and resets on restart.");

const child = spawn("pnpm", ["--filter", "@app/web", "exec", "next", "dev", "-p", port], {
  cwd: process.cwd(),
  env,
  stdio: "inherit",
});

function stop(signal) {
  if (!child.killed) {
    child.kill(signal);
  }
}

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
