import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "@playwright/test";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const BASE_URL = process.env.SCREENSHOT_BASE_URL ?? "http://localhost:3000";
const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://localhost:8025";
const EMAIL =
  process.env.SCREENSHOT_EMAIL ?? process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";
const THEME = process.env.SCREENSHOT_THEME ?? "light";
const OUTPUT = path.join(ROOT, "screenshots");

type MailpitMessage = {
  ID: string;
  To?: Array<{ Address?: string }>;
  Created?: string;
};

async function isUp(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2_000) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForServer(url: string, timeoutMs = 120_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isUp(url)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function waitForLoginCode(email: string, since: number): Promise<string> {
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    const list = await (await fetch(`${MAILPIT_URL}/api/v1/messages?limit=50`)).json();
    const messages = (list.messages ?? []) as MailpitMessage[];
    const message = messages.find(
      (candidate) =>
        (candidate.To ?? []).some((address) => address.Address === email) &&
        (!candidate.Created || new Date(candidate.Created).getTime() >= since - 5_000),
    );

    if (message) {
      const detail = await (await fetch(`${MAILPIT_URL}/api/v1/message/${message.ID}`)).json();
      const code = String(detail.Text ?? "").match(/Or enter this code: (\d{6})/)?.[1];
      if (code) {
        return code;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  throw new Error(
    `No login email for ${email}. Check Mailpit at ${MAILPIT_URL}, or set MAIL_DEV_LOG=false and SMTP_URL.`,
  );
}

async function signIn(page: Page): Promise<void> {
  const since = Date.now();
  await page.goto(`${BASE_URL}/login`);
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await page.getByText("If this address can sign in, we sent you an email.").waitFor();

  const code = await waitForLoginCode(EMAIL, since);
  await page.getByLabel("Six-digit code").fill(code);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL((url) => url.pathname === "/");
}

async function applyTheme(page: Page): Promise<void> {
  if (THEME !== "dark" && THEME !== "light") {
    return;
  }

  await page.evaluate((theme) => {
    localStorage.setItem("vectorize-theme", theme);
    document.documentElement.dataset.theme = theme;
  }, THEME);
}

async function capture(page: Page, name: string): Promise<void> {
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(OUTPUT, `${name}.png`),
    fullPage: true,
  });
  console.log(`  ${name}.png`);
}

async function main(): Promise<void> {
  await mkdir(OUTPUT, { recursive: true });

  if (process.env.SCREENSHOT_SKIP_SEED !== "1") {
    console.log("Seeding demo data and rebuilding search…");
    execFileSync("pnpm", ["db:seed"], { cwd: ROOT, stdio: "inherit" });
  }

  let server: ChildProcess | null = null;
  if (!(await isUp(`${BASE_URL}/login`))) {
    const port = new URL(BASE_URL).port || "3000";
    console.log(`Starting the web app on ${BASE_URL}…`);
    server = spawn("pnpm", ["--filter", "@app/web", "exec", "next", "dev", "-p", port], {
      cwd: ROOT,
      detached: true,
      env: {
        ...process.env,
        // Mailpit is the local screenshot login path; avoid dev-log-only links.
        MAIL_DEV_LOG: process.env.SCREENSHOT_MAIL_DEV_LOG ?? "false",
      },
      stdio: "inherit",
    });
    await waitForServer(`${BASE_URL}/login`);
  }

  const browser = await chromium.launch();

  try {
    const context = await browser.newContext({
      baseURL: BASE_URL,
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage();

    console.log(`Writing screenshots to ${OUTPUT}`);
    await page.goto(`${BASE_URL}/landing`);
    await applyTheme(page);
    await capture(page, "00-landing");

    await signIn(page);
    await applyTheme(page);
    await page.goto(`${BASE_URL}/`);
    await capture(page, "01-home");

    await page.goto(`${BASE_URL}/projects`);
    await capture(page, "02-projects");

    await page.goto(`${BASE_URL}/p/DEMO/list`);
    await capture(page, "03-project-list");

    const issueKey = page.locator(".issue-key-button").first();
    if (await issueKey.count()) {
      await issueKey.click();
      await capture(page, "04-issue-detail");
    }

    await page.goto(`${BASE_URL}/p/DEMO/board`);
    await capture(page, "05-board");

    await page.goto(`${BASE_URL}/p/DEMO/backlog`);
    await capture(page, "06-backlog");

    await page.goto(`${BASE_URL}/p/DEMO/timeline`);
    await capture(page, "06b-timeline");

    await page.goto(`${BASE_URL}/spaces`);
    await capture(page, "07-spaces");

    await page.goto(`${BASE_URL}/s/DOCS`);
    await capture(page, "08-space-home");

    const japanesePage = page.getByRole("link", { name: /システム設計書の更新/ }).first();
    if (await japanesePage.count()) {
      await Promise.all([
        page.waitForURL((url) => url.pathname.startsWith("/s/DOCS/")),
        japanesePage.click(),
      ]);
      await page
        .getByRole("heading", { name: /システム設計書の更新/ })
        .first()
        .waitFor();
      await capture(page, "09-page-japanese");
    }

    await page.goto(`${BASE_URL}/search?q=${encodeURIComponent("設計")}`);
    await capture(page, "10-search-japanese");

    await page.goto(`${BASE_URL}/notifications`);
    await capture(page, "11-notifications");

    await page.goto(`${BASE_URL}/settings/profile`);
    await capture(page, "12-profile");

    await page.goto(`${BASE_URL}/dev/ui`);
    await capture(page, "13-design-system");

    await page.goto(`${BASE_URL}/admin/imports`);
    await capture(page, "15-admin-imports");

    await page.goto(`${BASE_URL}/admin/users`);
    await capture(page, "16-admin-users");

    await page.goto(`${BASE_URL}/admin/imports/confluence`);
    await capture(page, "17-admin-confluence-mapping");

    await page.goto(`${BASE_URL}/p/DEMO/list`);
    await page.evaluate(() => {
      localStorage.setItem("vectorize-theme", "dark");
      document.documentElement.dataset.theme = "dark";
    });
    await capture(page, "18-project-list-dark");

    const mobile = await browser.newContext({
      baseURL: BASE_URL,
      viewport: { width: 390, height: 844 },
    });
    const mobilePage = await mobile.newPage();
    await mobilePage.goto(`${BASE_URL}/landing`);
    await capture(mobilePage, "00b-landing-mobile");
    await mobilePage.goto(`${BASE_URL}/login`);
    await mobilePage.getByLabel("Email").fill(EMAIL);
    await mobilePage.getByRole("button", { name: "Send sign-in link" }).click();
    await mobilePage.getByText("If this address can sign in, we sent you an email.").waitFor();
    const mobileCode = await waitForLoginCode(EMAIL, Date.now());
    await mobilePage.getByLabel("Six-digit code").fill(mobileCode);
    await mobilePage.locator("form button[type=submit]").click();
    await mobilePage.waitForURL((url) => url.pathname === "/");
    await mobilePage.goto(`${BASE_URL}/p/DEMO/list`);
    await capture(mobilePage, "14-project-list-mobile");
    await mobile.close();
  } finally {
    await browser.close();
    if (server?.pid) {
      try {
        process.kill(-server.pid, "SIGTERM");
      } catch {
        server.kill("SIGTERM");
      }
    }
  }

  console.log("Screenshots complete.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
