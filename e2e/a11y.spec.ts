import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { clearRateLimits } from "./db";
import { signIn } from "./utils";

const adminEmail = process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";

test.beforeEach(async () => {
  await clearRateLimits();
});

type Violation = { id: string; impact?: string | null; nodes: number; target: string };

async function expectNoSeriousViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations
    .filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""))
    .map<Violation>((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.length,
      target: violation.nodes[0]?.target.join(" ") ?? "",
    }));
  expect(serious, `${label} has serious accessibility violations`).toEqual([]);
}

/** Every public page group: no session required. */
test("public pages have no serious accessibility violations", async ({ page }) => {
  for (const [label, path] of [
    ["landing", "/landing"],
    ["login", "/login"],
  ] as const) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expectNoSeriousViolations(page, label);
  }
});

/** The workspace shell and its top-level destinations. */
test("workspace pages have no serious accessibility violations", async ({ page, request }) => {
  await signIn(page, request, adminEmail);

  for (const [label, path] of [
    ["home", "/"],
    ["dashboards", "/dashboards"],
    ["projects", "/projects"],
    ["spaces", "/spaces"],
    ["search", "/search"],
    ["notifications", "/notifications"],
    ["profile settings", "/settings/profile"],
    ["design system gallery", "/dev/ui"],
  ] as const) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expectNoSeriousViolations(page, label);
  }
});

/** The four issue views plus the project summary and report surfaces. */
test("project views have no serious accessibility violations", async ({ page, request }) => {
  await signIn(page, request, adminEmail);

  await page.goto("/projects", { waitUntil: "networkidle" });
  const href = await page.locator('a[href^="/p/"]').first().getAttribute("href");
  const key = href?.match(/^\/p\/([^/]+)/)?.[1];
  expect(key, "seeded project is missing").toBeTruthy();

  for (const [label, path] of [
    ["project summary", `/p/${key}`],
    ["list view", `/p/${key}/list`],
    ["board view", `/p/${key}/board`],
    ["backlog view", `/p/${key}/backlog`],
    ["timeline view", `/p/${key}/timeline`],
    ["reports", `/p/${key}/reports`],
    ["time report", `/p/${key}/reports/time`],
    ["releases", `/p/${key}/releases`],
    ["trash", `/p/${key}/trash`],
  ] as const) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expectNoSeriousViolations(page, label);
  }
});

/** Project settings, space pages, and administration. */
test("settings, editor, and admin pages have no serious accessibility violations", async ({
  page,
  request,
}) => {
  await signIn(page, request, adminEmail);

  await page.goto("/projects", { waitUntil: "networkidle" });
  const projectHref = await page.locator('a[href^="/p/"]').first().getAttribute("href");
  const key = projectHref?.match(/^\/p\/([^/]+)/)?.[1];
  expect(key, "seeded project is missing").toBeTruthy();

  await page.goto("/spaces", { waitUntil: "networkidle" });
  const spaceHref = await page.locator('a[href^="/s/"]').first().getAttribute("href");
  const spaceKey = spaceHref?.match(/^\/s\/([^/]+)/)?.[1];
  expect(spaceKey, "seeded space is missing").toBeTruthy();

  for (const [label, path] of [
    ["project settings index", `/p/${key}/settings`],
    ["issue types", `/p/${key}/settings/issue-types`],
    ["custom fields", `/p/${key}/settings/custom-fields`],
    ["members", `/p/${key}/settings/members`],
    ["permissions", `/p/${key}/settings/permissions`],
    ["workflow", `/p/${key}/settings/workflow`],
    ["space settings", `/s/${spaceKey}/settings`],
    ["admin users", "/admin/users"],
    ["admin groups", "/admin/groups"],
    ["admin audit log", "/admin/audit"],
    ["admin imports", "/admin/imports"],
  ] as const) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expectNoSeriousViolations(page, label);
  }
});

/** The page editor: the richest surface (rail, comments, attachments, history). */
test("the page editor has no serious accessibility violations", async ({ page, request }) => {
  await signIn(page, request, adminEmail);

  await page.goto("/spaces", { waitUntil: "networkidle" });
  const spaceHref = await page.locator('a[href^="/s/"]').first().getAttribute("href");
  const spaceKey = spaceHref?.match(/^\/s\/([^/]+)/)?.[1];
  expect(spaceKey, "seeded space is missing").toBeTruthy();

  await page.goto(`/s/${spaceKey}`, { waitUntil: "networkidle" });
  const pageHref = await page.locator(`a[href^="/s/${spaceKey}/"]`).evaluateAll((els, key) => {
    const pattern = new RegExp(`^/s/${key}/[0-9a-f-]{36}$`);
    const match = els.find((el) => pattern.test(el.getAttribute("href") ?? ""));
    return match?.getAttribute("href") ?? null;
  }, spaceKey);
  if (pageHref) {
    await page.goto(pageHref, { waitUntil: "networkidle" });
  } else {
    await page.getByRole("button", { name: "New page", exact: true }).first().click();
    await page.waitForURL(/\/s\/[^/]+\/[^/]+/);
  }

  await expect(page.getByLabel("Page title")).toBeVisible();
  await expectNoSeriousViolations(page, "page editor");
});

/** Dialogs and overlays are checked open, since they carry their own ARIA. */
test("open dialogs have no serious accessibility violations", async ({ page, request }) => {
  await signIn(page, request, adminEmail);

  await page.goto("/projects", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "New project" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoSeriousViolations(page, "new project dialog");
  await page.keyboard.press("Escape");

  await page.goto("/spaces", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "New space" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoSeriousViolations(page, "new space dialog");
  await page.keyboard.press("Escape");

  await page.goto("/p/DEMO/list", { waitUntil: "networkidle" });
  const create = page.getByRole("button", { name: /Create issue|New issue/ }).first();
  if ((await create.count()) > 0) {
    await create.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoSeriousViolations(page, "new issue dialog");
    await page.keyboard.press("Escape");
  }

  const row = page.locator('[data-testid="issue-row"]').first();
  if ((await row.count()) > 0) {
    await row.getByRole("button").first().click();
    await expect(page.locator(".side-panel")).toBeVisible();
    await expectNoSeriousViolations(page, "issue detail panel");
    await page.keyboard.press("Escape");
  }
});
