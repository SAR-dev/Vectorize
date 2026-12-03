import { expect, test } from "@playwright/test";

test("the landing page presents the product tour", async ({ page }) => {
  await page.goto("/landing");

  await expect(page.getByRole("heading", { level: 1, name: /Plan the work/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();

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
