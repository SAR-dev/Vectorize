import { expect, test } from "@playwright/test";
import { clearRateLimits, createTestUser } from "./db";
import { signIn, uniqueEmail } from "./utils";

const onePixelPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64",
);

test.beforeEach(async () => {
  await clearRateLimits();
});

test("attachments show thumbnails and preview images and text", async ({ page, request }) => {
  const email = uniqueEmail("attach");
  await createTestUser(email);
  await signIn(page, request, email);

  const suffix = Date.now().toString(36).toUpperCase().slice(-5);
  const key = `ATT${suffix}`;
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill(`Attachment project ${suffix}`);
  await page.getByLabel("Key").fill(key);
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();

  await page.goto(`/p/${key}/list`);
  await page.getByLabel("Quick add an issue…").fill("Attachment issue");
  await page.getByLabel("Quick add an issue…").press("Enter");
  await page.getByText("Attachment issue", { exact: true }).click();

  const panel = page.locator(".side-panel");
  await expect(panel).toBeVisible();
  const upload = panel.locator('input[type="file"]:not([aria-label])').last();

  await upload.setInputFiles({
    buffer: onePixelPng,
    mimeType: "image/png",
    name: "diagram.png",
  });
  await expect(panel.getByText("diagram.png")).toBeVisible();
  await expect(panel.locator('img.attachment-thumb[src*="/api/files/"]')).toBeVisible();

  const imageRow = panel.locator(".attachment-item").filter({ hasText: "diagram.png" });
  await imageRow.getByRole("button", { name: "Preview" }).click();
  const imageDialog = page.getByRole("dialog").filter({ hasText: "diagram.png" }).last();
  await expect(imageDialog.locator("img.attachment-preview-image")).toBeVisible();
  await imageDialog.getByRole("button", { name: "Close" }).click();

  await upload.setInputFiles({
    buffer: Buffer.from("設計メモ: API boundary\n"),
    mimeType: "text/plain",
    name: "notes.txt",
  });
  await expect(panel.getByText("notes.txt")).toBeVisible();

  const textRow = panel.locator(".attachment-item").filter({ hasText: "notes.txt" });
  await textRow.getByRole("button", { name: "Preview" }).click();
  const textDialog = page.getByRole("dialog").filter({ hasText: "notes.txt" }).last();
  await expect(textDialog.getByText(/設計メモ: API boundary/)).toBeVisible();
});
