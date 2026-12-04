import AxeBuilder from "@axe-core/playwright";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import { clearRateLimits, inviteTestUser } from "./db";

const mailpitURL = process.env.MAILPIT_URL ?? "http://localhost:8025";

test.beforeEach(async () => {
  await clearRateLimits();
});

type MailpitAddress = { Address?: string };
type MailpitMessage = { ID: string; To?: MailpitAddress[] };
type MailpitList = { messages?: MailpitMessage[] };
type MailpitDetail = { Text?: string };

function uniqueSuffix(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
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

async function signIn(page: Page, request: APIRequestContext): Promise<string> {
  const email = `spaces-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await inviteTestUser(email);

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByText("If this address can sign in, we sent you an email.")).toBeVisible();

  const text = await waitForLoginMail(request, email);
  const code = text.match(/Or enter this code: (\d{6})/)?.[1];
  if (!code) {
    throw new Error(`Login email did not contain a code:\n${text}`);
  }

  await page.getByLabel("Six-digit code").fill(code);
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL((url) => url.pathname === "/");

  return email;
}

test("a space page can be created, edited, trashed, and restored", async ({ page, request }) => {
  await signIn(page, request);

  const suffix = uniqueSuffix();
  const key = `E${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const spaceName = `Engineering ${suffix}`;

  await page.goto("/spaces");
  await page.getByRole("button", { name: "New space" }).click();
  await page.getByLabel("Name").fill(spaceName);
  await page.getByLabel("Key").fill(key);
  await page.getByLabel("Default access").selectOption("view");
  await page.getByRole("button", { name: "Create space" }).click();

  const spaceLink = page.getByRole("link", { name: new RegExp(spaceName) });
  await expect(spaceLink).toBeVisible();
  await spaceLink.click();
  await expect(page).toHaveURL(new RegExp(`/s/${key}$`));

  await page.getByRole("button", { name: "New page" }).click();
  await expect(page).toHaveURL(new RegExp(`/s/${key}/[0-9a-f-]+$`));

  const title = page.getByLabel("Page title");
  await title.fill("Release checklist 日本語");
  const editor = page.locator(".rich-editor-content");
  await editor.fill("Ship the wiki half. 日本語も保存する。");
  await expect(editor).toContainText("日本語も保存する。");
  await page.waitForTimeout(3_500);

  await page.reload();
  await expect(page.getByLabel("Page title")).toHaveValue("Release checklist 日本語");
  await expect(page.locator(".rich-editor-content")).toContainText("日本語も保存する。");
  await expect(page.getByRole("button", { name: "Unwatch" })).toBeVisible();
  await page.getByRole("button", { name: "Unwatch" }).click();
  await expect(page.getByRole("button", { name: "Watch" })).toBeVisible();

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(
    accessibility.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    ),
  ).toEqual([]);

  await page.getByRole("button", { name: "Toggle theme" }).click();
  await page.waitForTimeout(400);
  const darkAccessibility = await new AxeBuilder({ page }).analyze();
  expect(
    darkAccessibility.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    ),
  ).toEqual([]);
  await page.getByRole("button", { name: "Toggle theme" }).click();

  await page.getByLabel("Add a comment").fill("Reviewed in Japanese: 確認しました。");
  await page.getByRole("button", { name: "Post" }).click();
  await expect(page.getByText("Reviewed in Japanese: 確認しました。")).toBeVisible();

  await page.getByRole("button", { name: "Save version" }).click();
  await page.getByRole("button", { name: "History" }).click();
  await page.getByRole("button", { name: "View" }).click();
  await expect(
    page.getByRole("heading", { name: /v\d+ · Release checklist 日本語/ }),
  ).toBeVisible();

  await page.getByLabel("Upload file").setInputFiles({
    name: "note-日本語.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("attachment body"),
  });
  await expect(page.getByRole("link", { name: /note-日本語\.txt/ })).toBeVisible();

  await page.getByRole("button", { name: "Delete page" }).click();
  await expect(page).toHaveURL(new RegExp(`/s/${key}$`));

  await page.getByRole("button", { name: /Trash \(1\)/ }).click();
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByRole("link", { name: /Release checklist 日本語/ })).toBeVisible();

  await page.locator("#main").getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("Name").fill(`${spaceName} updated`);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible();

  const exported = await page.request.get(`/api/spaces/${key}/export`);
  expect(exported.ok()).toBeTruthy();
  expect(exported.headers()["content-type"]).toContain("application/zip");
  const zip = await exported.body();
  expect(zip.subarray(0, 2).toString()).toBe("PK");
  expect(zip.toString("utf8")).toContain("note-日本語.txt");
  expect(zip.toString("utf8")).toContain("manifest.json");
});

test("the page tree can nest a child page", async ({ page, request }) => {
  await signIn(page, request);

  const suffix = uniqueSuffix();
  const key = `T${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  await page.goto("/spaces");
  await page.getByRole("button", { name: "New space" }).click();
  await page.getByLabel("Name").fill(`Tree ${suffix}`);
  await page.getByLabel("Key").fill(key);
  await page.getByRole("button", { name: "Create space" }).click();
  await page.getByRole("link", { name: new RegExp(`Tree ${suffix}`) }).click();

  await page.getByRole("button", { name: "New page" }).click();
  await page.getByLabel("Page title").fill("Parent");
  await page.waitForTimeout(3_500);

  await page.goto(`/s/${key}`);
  await page.getByRole("button", { name: "New page: Parent" }).click();
  await page.getByLabel("Page title").fill("Child");
  await page.waitForTimeout(3_500);

  await page.goto(`/s/${key}`);
  await expect(page.getByRole("link", { name: "Parent" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Child" })).toBeVisible();
});

test("search finds Japanese pages and reports the one-character hint", async ({
  page,
  request,
}) => {
  await signIn(page, request);

  const suffix = uniqueSuffix();
  const key = `S${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const title = `システム設計書の更新 ${suffix}`;

  await page.goto("/spaces");
  await page.getByRole("button", { name: "New space" }).click();
  await page.getByLabel("Name").fill(`Search space ${suffix}`);
  await page.getByLabel("Key").fill(key);
  await page.getByRole("button", { name: "Create space" }).click();
  await page.getByRole("link", { name: new RegExp(`Search space ${suffix}`) }).click();

  await page.getByRole("button", { name: "New page" }).click();
  await page.getByLabel("Page title").fill(title);
  await page.locator(".rich-editor-content").fill("設計方針とシステム境界のメモ。");
  await page.waitForTimeout(3_500);

  await page.goto(`/search?q=${encodeURIComponent("設計")}`);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  await page.getByLabel("Search query").fill("ｼｽﾃﾑ");
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  await page.getByLabel("Search query").fill("設書");
  await expect(page.getByText("No matches")).toBeVisible();

  await page.getByLabel("Search query").fill("設");
  await expect(page.getByText(/single Japanese character/)).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(
    accessibility.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    ),
  ).toEqual([]);

  await page.keyboard.press("Control+k");
  const paletteInput = page.getByPlaceholder(/Search or jump to/);
  await paletteInput.fill("設計");
  await expect(page.getByText(new RegExp(title)).first()).toBeVisible();
});

test("notification preferences can be changed and survive a reload", async ({ page, request }) => {
  await signIn(page, request);

  await page.goto("/settings/profile");
  const inApp = page.getByLabel("In-app: Comments");
  await inApp.uncheck();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByText("Notification preferences saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("In-app: Comments")).not.toBeChecked();
});

test("unauthenticated users are redirected to the landing page", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/landing$/);
  await expect(
    page.getByRole("heading", { name: /Plan the work. Write it down. Find it later./ }),
  ).toBeVisible();

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(
    accessibility.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    ),
  ).toEqual([]);

  await page.goto("/projects");
  await expect(page).toHaveURL(/\/landing$/);

  await page.getByRole("link", { name: "Open the workspace" }).first().click();
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, request);
  await page.goto("/landing");
  await expect(page).toHaveURL(/\/$/);
});

test("admin pages are hidden from non-admins", async ({ page, request }) => {
  await signIn(page, request);
  await page.goto("/admin/imports");
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  await page.goto("/admin/users");
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
});
