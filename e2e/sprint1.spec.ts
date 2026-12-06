import AxeBuilder from "@axe-core/playwright";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import { clearRateLimits, inviteTestUser } from "./db";
import { fillOtp } from "./utils";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const mailpitURL = process.env.MAILPIT_URL ?? "http://localhost:8025";

test.beforeEach(async () => {
  await clearRateLimits();
});

type MailpitAddress = { Address?: string };
type MailpitMessage = { ID: string; To?: MailpitAddress[] };
type MailpitList = { messages?: MailpitMessage[] };
type MailpitDetail = { Text?: string };

type LoginMail = {
  email: string;
  code: string;
  link: string;
};

function uniqueEmail(prefix: string): string {
  const nonce = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${nonce}@example.com`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function waitForLoginMail(request: APIRequestContext, email: string): Promise<string> {
  const deadline = Date.now() + 20_000;

  while (Date.now() < deadline) {
    const list = await request.get(`${mailpitURL}/api/v1/messages`);
    if (list.ok()) {
      const data = (await list.json()) as MailpitList;
      const message = (data.messages ?? []).find((candidate) =>
        (candidate.To ?? []).some((address) => address.Address === email),
      );

      if (message) {
        const detail = await request.get(`${mailpitURL}/api/v1/message/${message.ID}`);
        if (detail.ok()) {
          const mail = (await detail.json()) as MailpitDetail;
          if (mail.Text) {
            return mail.Text;
          }
        }
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`No login email arrived for ${email}`);
}

function parseLoginMail(email: string, text: string): LoginMail {
  const link = text.match(
    new RegExp(`${escapeRegExp(baseURL)}/login/verify\\?token=[A-Za-z0-9_-]+`),
  )?.[0];
  const code = text.match(/Or enter this code: (\d{6})/)?.[1];

  if (!link || !code) {
    throw new Error(`Login email did not contain a link and code:\n${text}`);
  }

  return { email, code, link };
}

async function beginLogin(page: Page, request: APIRequestContext, prefix = "e2e") {
  const email = uniqueEmail(prefix);
  await inviteTestUser(email);

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByText("If this address can sign in, we sent you an email.")).toBeVisible();

  return parseLoginMail(email, await waitForLoginMail(request, email));
}

async function signInWithCode(page: Page, login: LoginMail) {
  await fillOtp(page, login.code);
  await expect(page).toHaveURL((url) => url.pathname === "/");
}

test("magic link survives a scanner GET and is consumed only by the POST", async ({
  page,
  request,
}) => {
  const login = await beginLogin(page, request, "scanner");
  const authPage = await page.goto("/login");
  expect(authPage?.headers()["referrer-policy"]).toBe("no-referrer");
  expect(authPage?.headers()["x-robots-tag"]).toContain("noindex");

  const scanner = await request.get(login.link);
  expect(scanner.status()).toBe(200);

  await page.goto(login.link);
  await expect(page.getByRole("button", { name: `Sign in as ${login.email}` })).toBeVisible();

  await page.getByRole("button", { name: `Sign in as ${login.email}` }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/");

  const sessionCookie = (await page.context().cookies()).find(
    (cookie) => cookie.name === "__Host-sid",
  );
  expect(sessionCookie).toBeDefined();
  expect(sessionCookie?.httpOnly).toBe(true);
  expect(sessionCookie?.secure).toBe(true);
  expect(sessionCookie?.sameSite).toBe("Lax");
  expect(sessionCookie?.path).toBe("/");

  await page.goto("/settings/profile");
  await expect(page.getByText(login.email)).toBeVisible();

  await page.goto(login.link);
  await expect(page.getByText(/incomplete|不完全/)).toBeVisible();
});

test("repeated sign-in requests show the too-many-attempts message", async ({ page }) => {
  const email = `ratelimit-${Date.now().toString(36)}@example.com`;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send sign-in link" }).click();
    await expect(
      page.getByText("If this address can sign in, we sent you an email."),
    ).toBeVisible();
  }

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByText("Too many attempts. Try again later.")).toBeVisible();
});

test("five wrong codes lock the token even when the sixth is correct", async ({
  page,
  request,
}) => {
  const login = await beginLogin(page, request, "lockout");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await fillOtp(page, "000000");
    await expect(page.locator('p[role="alert"]')).toContainText(/invalid|無効/);
  }

  await fillOtp(page, login.code);
  await expect(page.locator('p[role="alert"]')).toContainText(/invalid|無効/);
  await expect(page).not.toHaveURL((url) => url.pathname === "/");
});

test("a signed-in user can create a project with the default workflow", async ({
  page,
  request,
}) => {
  const login = await beginLogin(page, request, "project");
  await signInWithCode(page, login);

  const suffix = Date.now().toString(36).toUpperCase().slice(-5);
  const key = `E2E${suffix}`;
  const name = `E2E project ${suffix}`;

  await page.goto("/projects");
  await page.waitForTimeout(750);
  await page.getByRole("button", { name: "New project" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();

  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Key").fill(key);
  await page.getByLabel("Workflow template").selectOption("simple");
  await page.getByLabel("Access").selectOption("edit");
  await page.getByRole("button", { name: "Create project" }).click();

  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: key, exact: true })).toBeVisible();
});

test("an issue can be created, filtered, and edited in the detail panel", async ({
  page,
  request,
}) => {
  const login = await beginLogin(page, request, "issues");
  await signInWithCode(page, login);

  const suffix = Date.now().toString(36).toUpperCase().slice(-5);
  const key = `ISS${suffix}`;
  const projectName = `Issue project ${suffix}`;

  await page.goto("/projects");
  await page.waitForTimeout(750);
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill(projectName);
  await page.getByLabel("Key").fill(key);
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("link", { name: projectName, exact: true })).toBeVisible();

  await page.getByRole("link", { name: projectName, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === `/p/${key}`);
  await page.getByRole("link", { name: "List", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === `/p/${key}/list`);

  await page.locator("#main").getByRole("button", { name: "Create issue" }).first().click();
  await page.getByRole("textbox", { name: "Summary" }).fill("E2E issue 請求書");
  await page.getByRole("textbox", { name: "Summary" }).press("Enter");
  await expect(page.getByText("E2E issue 請求書")).toBeVisible();

  await page.locator('[data-testid="advanced-filter"] summary').click();
  await page.getByPlaceholder(/status:/).fill("請求書");
  await page.getByPlaceholder(/status:/).press("Enter");
  await expect(page.getByText("E2E issue 請求書")).toBeVisible();

  await page.getByText("E2E issue 請求書").click();
  await page.getByRole("textbox", { name: "Summary" }).fill("E2E updated 請求書");
  await page.getByRole("textbox", { name: "Summary" }).press("Tab");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  const composer = page.getByLabel(/Write a comment/);
  await composer.click();
  await composer.dispatchEvent("compositionstart");
  await page.keyboard.type("テスト");
  await composer.dispatchEvent("keydown", {
    key: "Enter",
    code: "Enter",
    ctrlKey: true,
    isComposing: true,
  });
  await expect(page.locator(".comment")).toHaveCount(0);
  await composer.dispatchEvent("compositionend");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByText("テスト", { exact: true })).toBeVisible();
  await expect(page.locator(".comment")).toHaveCount(1);

  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("E2E updated 請求書")).toBeVisible();

  await page
    .locator('[data-testid="project-nav"]')
    .getByRole("link", { name: "Settings", exact: true })
    .click();
  await page
    .locator('[data-testid="settings-index"]')
    .getByRole("link")
    .filter({ hasText: "Workflow" })
    .click();
  await expect(page.getByText("Transition matrix")).toBeVisible();
  await expect(page.getByText("To Do", { exact: true }).first()).toBeVisible();

  await page.goto(`/p/${key}/board`);
  const boardCard = page
    .locator('[data-testid="board-card"]')
    .filter({ hasText: "E2E updated 請求書" });
  await expect(boardCard).toBeVisible();
  await boardCard.getByRole("button", { name: "More" }).click();
  await page.getByRole("menuitem", { name: "In Progress" }).click();
  await expect(
    page
      .locator('[data-testid="board-column"]')
      .filter({ hasText: "In Progress" })
      .getByText("E2E updated 請求書"),
  ).toBeVisible();

  await page.goto(`/p/${key}/backlog`);
  await page
    .locator(".backlog-section-foot")
    .getByRole("button", { name: "Create sprint" })
    .click();
  const sprintForm = page.locator(".backlog-sprint-form");
  await sprintForm.getByPlaceholder("Sprint name").fill("E2E sprint");
  await sprintForm.getByRole("button", { name: "Create sprint" }).click();
  await expect(page.getByRole("heading", { name: "E2E sprint" })).toBeVisible();

  await page.goto(`/p/${key}/list`);
  await page.locator('[data-testid="issue-row"] input[type=checkbox]').first().check();
  await page.getByLabel("Set priority").selectOption("high");
  await page
    .locator('[data-testid="bulk-bar"]')
    .getByRole("button", { name: "Apply" })
    .nth(2)
    .click();
  await expect(page.getByLabel(/^Priority /).first()).toContainText("High");

  await page.locator('[data-testid="issue-row"] input[type=checkbox]').first().check();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete selected" }).click();
  await expect(page.getByText("E2E updated 請求書")).toHaveCount(0);

  await page.getByLabel("Quick add an issue…").fill("Quick issue");
  await page.getByLabel("Quick add an issue…").press("Enter");
  await expect(page.getByText("Quick issue", { exact: true })).toBeVisible();

  await page.getByLabel("Group by").selectOption("status");
  await expect(page.locator('[data-testid="issue-group-head"]').first()).toBeVisible();
  await page.getByLabel("Group by").selectOption("none");
});

test("a version conflict keeps the draft after refresh", async ({ page, request }) => {
  const login = await beginLogin(page, request, "conflict");
  await signInWithCode(page, login);

  const suffix = Date.now().toString(36).toUpperCase().slice(-5);
  const key = `CFL${suffix}`;
  const projectName = `Conflict project ${suffix}`;
  const issueTitle = "Conflict issue";

  await page.goto("/projects");
  await page.waitForTimeout(750);
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill(projectName);
  await page.getByLabel("Key").fill(key);
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("link", { name: projectName, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === `/p/${key}`);
  await page.getByRole("link", { name: "List", exact: true }).click();

  await page.locator("#main").getByRole("button", { name: "Create issue" }).first().click();
  await page.getByRole("textbox", { name: "Summary" }).fill(issueTitle);
  await page.getByRole("textbox", { name: "Summary" }).press("Enter");
  await page.getByText(issueTitle).click();

  const page2 = await page.context().newPage();
  await page2.goto(`/p/${key}/list`);
  await page2.getByText(issueTitle).click();

  await page.getByRole("textbox", { name: "Summary" }).fill("First save");
  await page.getByRole("textbox", { name: "Summary" }).press("Tab");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page2.getByRole("textbox", { name: "Summary" }).fill("My draft");
  await page2.getByRole("textbox", { name: "Summary" }).press("Tab");
  await expect(page2.getByText("Someone else changed this issue.")).toBeVisible();
  await expect(page2.getByRole("textbox", { name: "Summary" })).toHaveValue("My draft");

  await page2.getByRole("button", { name: "Refresh" }).click();
  await expect(page2.getByText("Someone else changed this issue.")).not.toBeVisible();
  await expect(page2.getByRole("textbox", { name: "Summary" })).toHaveValue("My draft");

  await page2.getByRole("textbox", { name: "Summary" }).fill("My draft");
  await page2.getByRole("textbox", { name: "Summary" }).press("Tab");
  await expect(page2.getByText("Saved", { exact: true })).toBeVisible();
  await page2.close();
});

test("the board receives live updates over SSE", async ({ page, request }) => {
  const login = await beginLogin(page, request, "sse");
  await signInWithCode(page, login);

  const suffix = Date.now().toString(36).toUpperCase().slice(-5);
  const key = `SSE${suffix}`;
  const projectName = `SSE project ${suffix}`;
  const issueTitle = "Live issue";

  await page.goto("/projects");
  await page.waitForTimeout(750);
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill(projectName);
  await page.getByLabel("Key").fill(key);
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("link", { name: projectName, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === `/p/${key}`);
  await page.getByRole("link", { name: "List", exact: true }).click();

  await page.locator("#main").getByRole("button", { name: "Create issue" }).first().click();
  await page.getByRole("textbox", { name: "Summary" }).fill(issueTitle);
  await page.getByRole("textbox", { name: "Summary" }).press("Enter");
  await expect(page.getByText(issueTitle)).toBeVisible();

  const board = await page.context().newPage();
  await board.goto(`/p/${key}/board`);
  await expect(
    board
      .locator('[data-testid="board-column"]')
      .filter({ hasText: "To Do" })
      .getByText(issueTitle),
  ).toBeVisible();

  await page.getByText(issueTitle).click();
  await page.locator(".side-panel select").first().selectOption({ label: "In Progress" });

  await expect(
    board
      .locator('[data-testid="board-column"]')
      .filter({ hasText: "In Progress" })
      .getByText(issueTitle),
  ).toBeVisible({ timeout: 10_000 });

  await board.close();
});

test("key pages have no serious accessibility violations", async ({ page }) => {
  await page.goto("/landing");
  const landing = await new AxeBuilder({ page }).analyze();
  expect(
    landing.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    ),
  ).toEqual([]);

  await page.goto("/login");
  const login = await new AxeBuilder({ page }).analyze();
  expect(
    login.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    ),
  ).toEqual([]);

  await page.goto("/dev/ui");
  const gallery = await new AxeBuilder({ page }).analyze();
  expect(
    gallery.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    ),
  ).toEqual([]);
});
