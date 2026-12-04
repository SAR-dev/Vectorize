import { expect, test } from "@playwright/test";

test("the landing page presents the product tour", async ({ page }) => {
  await page.goto("/landing");

  await expect(page.getByRole("heading", { level: 1, name: /Plan the work/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("link", { name: "View on GitHub" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Replace the tab-switching/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /From first project/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Your data, your infrastructure/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Questions teams ask/ })).toBeVisible();
  await expect(page.getByText("Jira for issues, Confluence for docs")).toBeVisible();

  await page.getByText("Is Vectorize free?").click();
  await expect(page.getByText(/AGPL-3.0 open source/).first()).toBeVisible();

  await page.getByRole("tab", { name: "Board" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Move work when it changes");

  await page.getByRole("tab", { name: "Timeline" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("See the shape of the quarter");
});

test("the landing page has no horizontal overflow on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/landing");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
