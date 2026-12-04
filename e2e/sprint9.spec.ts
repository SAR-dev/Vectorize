import { expect, test } from "@playwright/test";
import { clearRateLimits, createTestUser } from "./db";
import { beginLogin, hasMailFor, signIn, totpCode, uniqueEmail } from "./utils";

const adminEmail = process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";

test.beforeEach(async () => {
  await clearRateLimits();
});

test("only invited addresses can sign in", async ({ page, request }) => {
  await signIn(page, request, adminEmail);

  const inviteEmail = uniqueEmail("invited");
  await page.goto("/admin/users");
  await page.getByLabel("Email").first().fill(inviteEmail);
  await page.getByLabel("Name (optional)").fill("Invited Person");
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByText("Invitation sent.")).toBeVisible();
  await expect(page.getByText(inviteEmail)).toBeVisible();

  const strangerEmail = uniqueEmail("stranger");
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("Email").fill(strangerEmail);
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByText("If this address can sign in, we sent you an email.")).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(await hasMailFor(request, strangerEmail)).toBe(false);

  await signIn(page, request, inviteEmail);
  await page.goto("/admin/users");
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
});

test("a project admin can add, change, and remove members", async ({ page, request }) => {
  await signIn(page, request, adminEmail);

  const suffix = Date.now().toString(36).toUpperCase().slice(-5);
  const key = `MEM${suffix}`;
  const name = `Member project ${suffix}`;
  const memberEmail = uniqueEmail("member");
  await createTestUser(memberEmail);

  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Key").fill(key);
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();

  await page.goto(`/p/${key}/settings/members`);
  await page.getByLabel("Email").fill(memberEmail);
  await page.locator("#member-role").selectOption("viewer");
  await page.getByRole("button", { name: "Add member" }).click();
  await expect(page.getByText("Member added.")).toBeVisible();

  const memberRow = page.locator(".list-row").filter({ hasText: memberEmail });
  await expect(memberRow).toContainText("Viewer");
  await memberRow.getByRole("combobox").selectOption("editor");
  await expect(page.getByText("Role saved.")).toBeVisible();
  await expect(memberRow).toContainText("Editor");

  page.once("dialog", (dialog) => dialog.accept());
  await memberRow.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Member removed.")).toBeVisible();
  await expect(page.getByText(memberEmail)).toHaveCount(0);
});

test("a project cannot lose its last admin", async ({ page, request }) => {
  await signIn(page, request, adminEmail);

  const suffix = Date.now().toString(36).toUpperCase().slice(-5);
  const key = `ADM${suffix}`;
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill(`Admin project ${suffix}`);
  await page.getByLabel("Key").fill(key);
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();

  await page.goto(`/p/${key}/settings/members`);
  const adminRow = page.locator(".list-row").filter({ hasText: adminEmail });
  page.once("dialog", (dialog) => dialog.accept());
  await adminRow.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText(/needs at least one admin/)).toBeVisible();
});

test("two-factor authentication is required at sign-in", async ({ page, request }) => {
  const email = uniqueEmail("totp");
  await createTestUser(email);
  await signIn(page, request, email);

  await page.goto("/settings/profile");
  await page.getByRole("button", { name: "Set up authenticator" }).click();
  const secret = (await page.locator("code.mono").first().textContent())?.trim();
  if (!secret) {
    throw new Error("TOTP secret missing");
  }

  await page.locator("#totp-enable-code").fill(totpCode(secret));
  await page.getByRole("button", { name: "Enable two-factor" }).click();
  await expect(page.getByText("Two-factor authentication enabled.")).toBeVisible();

  await page.context().clearCookies();
  const login = await beginLogin(page, request, email);
  await page.getByLabel("Six-digit code").fill(login.code);
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL((url) => url.pathname === "/login/2fa");

  // Use the next time step so the enable code cannot be replayed.
  await page.locator("#totp-code").fill(totpCode(secret, Date.now() + 30_000));
  await page.getByRole("button", { name: "Verify code" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/");
});

test("the PWA manifest and offline fallback are served", async ({ request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const data = (await manifest.json()) as { name: string; start_url: string; icons: unknown[] };
  expect(data.name).toBe("Vectorize");
  expect(data.start_url).toBe("/");
  expect(data.icons.length).toBeGreaterThan(2);

  const worker = await request.get("/sw.js");
  expect(worker.ok()).toBe(true);
  expect(await worker.text()).toContain("vectorize-static-v1");

  const offline = await request.get("/offline.html");
  expect(offline.ok()).toBe(true);
  expect(await offline.text()).toContain("You are offline");
});
