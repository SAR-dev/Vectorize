import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "@playwright/test";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const BASE_URL = process.env.SCREENSHOT_BASE_URL ?? "http://localhost:3000";
const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://localhost:8025";
const EMAIL =
  process.env.SCREENSHOT_EMAIL ?? process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";
const THEME = process.env.SCREENSHOT_THEME === "dark" ? "dark" : "light";
const MOCK = process.env.SCREENSHOT_MOCK === "1" || process.env.SCREENSHOT_MOCK === "true";
const OUTPUT = path.join(ROOT, "screenshots", THEME === "dark" ? "responsive-dark" : "responsive");

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "mobile", width: 390, height: 844 },
] as const;

async function isUp(url: string): Promise<boolean> {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(2_000) })).ok;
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
    const messages = (list.messages ?? []) as Array<{
      ID: string;
      To?: Array<{ Address?: string }>;
      Created?: string;
    }>;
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
  throw new Error(`No login email for ${email}; check Mailpit at ${MAILPIT_URL}`);
}

async function signIn(page: Page): Promise<void> {
  await page.goto(`${BASE_URL}/login`);
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByRole("button", { name: "Send sign-in link" }).click();

  if (MOCK) {
    await page.getByText("Mock mode: use 000000 to sign in.").waitFor();
    const group = page.getByRole("group", { name: "Six-digit code" }).first();
    await group.locator("input").first().click();
    await page.keyboard.type("000000");
    await page.waitForURL((url) => url.pathname === "/");
    return;
  }

  const since = Date.now();
  await page.getByText("If this address can sign in, we sent you an email.").waitFor();
  const code = await waitForLoginCode(EMAIL, since);
  const group = page.getByRole("group", { name: "Six-digit code" }).first();
  await group.locator("input").first().click();
  await page.keyboard.type(code);
  await page.waitForURL((url) => url.pathname === "/");
}

async function capture(page: Page, viewport: string, name: string): Promise<void> {
  await page.waitForTimeout(500);
  const directory = path.join(OUTPUT, viewport);
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: path.join(directory, `${name}.png`), fullPage: true });
  console.log(`  ${viewport}/${name}.png`);
}

function projectKey(href: string | null): string | null {
  return href?.match(/^\/p\/([^/]+)/)?.[1] ?? null;
}

async function captureAll(
  browser: Browser,
  state: BrowserContextOptions["storageState"],
  viewport: (typeof VIEWPORTS)[number],
) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    storageState: state,
  });
  await context.addInitScript((theme) => {
    localStorage.setItem("vectorize-theme", theme);
    document.documentElement.dataset.theme = theme;
  }, THEME);
  const page = await context.newPage();

  const route = async (name: string, path: string) => {
    await page.goto(`${BASE_URL}${path}`, { waitUntil: "networkidle" });
    await capture(page, viewport.name, name);
  };

  await route("home", "/");
  await route("dashboards", "/dashboards");
  await route("projects", "/projects");

  const projectHref = await page.locator('a[href^="/p/"]').first().getAttribute("href");
  const key = projectKey(projectHref);

  if (key) {
    await route("project-summary", `/p/${key}`);
    await route("project-list", `/p/${key}/list`);
    await route("project-board", `/p/${key}/board`);
    await route("project-backlog", `/p/${key}/backlog`);
    await route("project-timeline", `/p/${key}/timeline`);
    await route("project-reports", `/p/${key}/reports`);
    await route("project-time-report", `/p/${key}/reports/time`);
    await route("project-releases", `/p/${key}/releases`);
    await route("project-trash", `/p/${key}/trash`);

    for (const [name, path] of [
      ["settings", "settings"],
      ["settings-workflow", "settings/workflow"],
      ["settings-issue-types", "settings/issue-types"],
      ["settings-custom-fields", "settings/custom-fields"],
      ["settings-fields", "settings/fields"],
      ["settings-members", "settings/members"],
      ["settings-automation", "settings/automation"],
      ["settings-security", "settings/security"],
      ["settings-permissions", "settings/permissions"],
      ["settings-roles", "settings/roles"],
      ["settings-access", "settings/access"],
      ["settings-webhooks", "settings/webhooks"],
    ] as const) {
      await route(name, `/p/${key}/${path}`);
    }

    await page.goto(`${BASE_URL}/p/${key}/list`, { waitUntil: "networkidle" });
    const issueKeyButton = page.locator(".issue-key-button").first();
    if ((await issueKeyButton.count()) > 0) {
      await issueKeyButton.click();
      await page
        .getByRole("textbox", { name: "Summary" })
        .first()
        .waitFor({ timeout: 15_000 })
        .catch(() => undefined);
      await capture(page, viewport.name, "project-issue-detail");
      const fullPage = page.getByRole("link", { name: "Open full page" }).first();
      if ((await fullPage.count()) > 0) {
        await Promise.all([
          page.waitForURL((url) => url.pathname.startsWith("/browse/")),
          fullPage.click(),
        ]);
        await page
          .locator(".issue-props")
          .waitFor({ timeout: 15_000 })
          .catch(() => undefined);
        await capture(page, viewport.name, "issue-full-page");
      }
    }
  }

  await route("notifications", "/notifications");
  await route("search", "/search?q=design");
  await route("profile", "/settings/profile");
  await route("dev-ui", "/dev/ui");

  await route("admin-imports", "/admin/imports");
  await route("admin-confluence", "/admin/imports/confluence");
  await route("admin-jira", "/admin/imports/jira");
  await route("admin-users", "/admin/users");
  await route("admin-groups", "/admin/groups");
  await route("admin-audit", "/admin/audit");

  await route("spaces", "/spaces");
  const spaceHref = await page.locator('a[href^="/s/"]').first().getAttribute("href");
  if (spaceHref) {
    await page.goto(`${BASE_URL}${spaceHref}`, { waitUntil: "networkidle" });
    await capture(page, viewport.name, "space");
    const pageHref = await page.locator("a.page-tree-link").first().getAttribute("href");
    if (pageHref) {
      await route("space-page", pageHref);
    }
    await route("space-settings", `${spaceHref}/settings`);
  }

  await context.close();

  const publicContext = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  await publicContext.addInitScript((theme) => {
    localStorage.setItem("vectorize-theme", theme);
    document.documentElement.dataset.theme = theme;
  }, THEME);
  const publicPage = await publicContext.newPage();
  await publicPage.goto(`${BASE_URL}/landing`, { waitUntil: "networkidle" });
  await capture(publicPage, viewport.name, "landing");
  await publicPage.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await capture(publicPage, viewport.name, "login");
  await publicContext.close();
}

async function main(): Promise<void> {
  await mkdir(OUTPUT, { recursive: true });

  if (!MOCK && process.env.SCREENSHOT_SKIP_SEED !== "1") {
    console.log("Seeding demo data…");
    execFileSync("pnpm", ["db:seed"], { cwd: ROOT, stdio: "inherit" });
  }

  let server: ChildProcess | null = null;
  if (!(await isUp(`${BASE_URL}/login`))) {
    const port = new URL(BASE_URL).port || "3000";
    server = MOCK
      ? spawn("node", ["scripts/mock-server.mjs"], {
          cwd: ROOT,
          detached: true,
          env: { ...process.env, PORT: port },
          stdio: "ignore",
        })
      : spawn("pnpm", ["--filter", "@app/web", "exec", "next", "dev", "-p", port], {
          cwd: ROOT,
          detached: true,
          env: {
            ...process.env,
            MAIL_DEV_LOG: process.env.SCREENSHOT_MAIL_DEV_LOG ?? "false",
          },
          stdio: "ignore",
        });
    await waitForServer(`${BASE_URL}/login`);
  }

  const browser = await chromium.launch();
  try {
    const loginContext = await browser.newContext({
      viewport: { width: VIEWPORTS[0].width, height: VIEWPORTS[0].height },
    });
    await signIn(await loginContext.newPage());
    const state = await loginContext.storageState();
    await loginContext.close();

    for (const viewport of VIEWPORTS) {
      console.log(`${viewport.name} (${viewport.width}×${viewport.height})`);
      await captureAll(browser, state, viewport);
    }
  } finally {
    await browser.close();
    if (server) {
      try {
        if (server.pid) {
          process.kill(-server.pid, "SIGTERM");
        } else {
          server.kill("SIGTERM");
        }
      } catch {
        server.kill("SIGTERM");
      }
    }
  }

  console.log(`Screenshots written to ${OUTPUT}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
