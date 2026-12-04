import { expect, test } from "@playwright/test";

test("mock mode renders the workspace, authenticates, and streams SSE without Postgres", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Good (morning|afternoon|evening), Admin/ }),
  ).toBeVisible();
  await expect(page.getByText("DEMO", { exact: true }).first()).toBeVisible();

  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByText("Mock mode: use 000000 to sign in.")).toBeVisible();

  const otp = page.getByRole("group", { name: "Six-digit code" });
  await otp.locator("input").first().click();
  await page.keyboard.type("000000");
  await page.waitForURL((url) => url.pathname === "/");

  await page.goto("/projects");
  await page.getByRole("link", { name: /Demo project/ }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/p/DEMO");
  await expect(page.getByRole("heading", { name: "Demo project" })).toBeVisible();

  await page.getByRole("link", { name: "List", exact: true }).click();
  await expect(page.getByText("請求書エクスポートの改善")).toBeVisible();

  const mockIssueTitle = `Mock issue ${Date.now()}`;
  const quickAdd = page.getByLabel("Quick add an issue…");
  await quickAdd.fill(mockIssueTitle);
  await quickAdd.press("Enter");
  await expect(page.getByText(mockIssueTitle, { exact: true })).toBeVisible();

  await page.goto("/p/DEMO/board");
  await expect(page.locator(".board-card").filter({ hasText: mockIssueTitle })).toBeVisible();

  await page.goto("/p/DEMO/backlog");
  await expect(page.getByText(mockIssueTitle, { exact: true })).toBeVisible();

  await page.goto("/p/DEMO/timeline");
  await expect(page.getByRole("heading", { name: "Timeline" })).toBeVisible();

  await page.goto("/search");
  await page.getByLabel("Search query").fill("システム");
  await expect(page.getByText("システム設計書の更新", { exact: false }).first()).toBeVisible();

  await page.goto("/notifications");
  await expect(page.getByRole("heading", { name: "Notifications" })).toBeVisible();

  await page.goto("/settings/profile");
  await expect(page.getByRole("heading", { name: "Profile and preferences" })).toBeVisible();

  await page.goto("/admin/imports");
  await expect(page.getByRole("heading", { name: "Imports" })).toBeVisible();

  await page.goto("/spaces");
  await page.getByRole("link", { name: /Documentation/ }).click();
  await expect(page.getByText("システム設計書の更新")).toBeVisible();
  await page.getByRole("link", { name: /Welcome to Vectorize/ }).click();
  await expect(page.getByLabel("Page title")).toHaveValue("Welcome to Vectorize");

  const stream = await page.evaluate(async () => {
    const controller = new AbortController();
    const response = await fetch("/api/events", { signal: controller.signal });
    const reader = response.body?.getReader();
    const first = await reader?.read();
    controller.abort();
    return first?.value ? new TextDecoder().decode(first.value) : "";
  });

  expect(stream).toContain("retry: 3000");
  expect(stream).toContain("event: project");
});
