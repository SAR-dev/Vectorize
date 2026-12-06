import { expect, type Page, test } from "@playwright/test";
import { clearRateLimits } from "./db";
import { signIn } from "./utils";

const adminEmail = process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";

test.beforeEach(async () => {
  await clearRateLimits();
});

/** A long Japanese name that stresses wrapping far harder than the short form. */
const LONG_JA_TITLE =
  "非常に長い日本語のタイトルで折り返しやレイアウトの崩れを検証するための確認用テスト課題";
const LONG_JA_SPACE = "日本語のスペース名がとても長い場合のレイアウト確認用ワークスペース";

/**
 * Asserts the page does not scroll horizontally and that no element sticks out
 * past the viewport — the two ways Japanese text usually breaks a layout.
 */
async function expectNoClipping(page: Page, label: string): Promise<void> {
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const overflow = doc.scrollWidth - window.innerWidth;
    const offenders: string[] = [];

    // An element inside a horizontally scrollable or clipping ancestor is
    // contained by design (the issue list scrolls sideways on narrow screens).
    const isContained = (el: Element): boolean => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const ox = getComputedStyle(node).overflowX;
        if (ox === "auto" || ox === "scroll" || ox === "hidden" || ox === "clip") {
          return true;
        }
      }
      return false;
    };

    for (const el of Array.from(document.querySelectorAll("body *"))) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        continue;
      }
      const style = getComputedStyle(el);
      // Screen-reader-only text is clipped to 1px on purpose.
      if (style.clip !== "none" || style.clipPath !== "none") {
        continue;
      }
      if (isContained(el)) {
        continue;
      }
      // Only flag elements that start on-screen and run past the right edge.
      // Anything parked entirely to the left is a closed off-canvas drawer.
      const startsOnScreen = rect.left < window.innerWidth && rect.right > 0;
      const runsPastRight = rect.right > window.innerWidth + 1;
      if (startsOnScreen && runsPastRight) {
        offenders.push(
          `${el.tagName.toLowerCase()}.${(el.className || "").toString().split(" ")[0]} right=${Math.round(rect.right)}`,
        );
      }
    }
    return { overflow, offenders: offenders.slice(0, 6), inner: window.innerWidth };
  });

  expect(
    result.overflow,
    `${label}: horizontal overflow of ${result.overflow}px`,
  ).toBeLessThanOrEqual(1);
  expect(result.offenders, `${label}: elements past the viewport`).toEqual([]);
}

/** Text must actually wrap rather than being cut off mid-character. */
async function expectNoTruncatedText(page: Page, label: string): Promise<void> {
  const clipped = await page.evaluate(() => {
    const offenders: string[] = [];
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      if (el.children.length > 0) {
        continue;
      }
      const text = (el.textContent ?? "").trim();
      if (!text || !/[\u3040-\u30ff\u4e00-\u9fff]/.test(text)) {
        continue;
      }
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      // Screen-reader-only text is clipped to 1px on purpose.
      if (
        style.clip !== "none" ||
        style.clipPath !== "none" ||
        (rect.width <= 1 && rect.height <= 1)
      ) {
        continue;
      }
      const clippedX = style.overflowX === "hidden" || style.overflowX === "clip";
      const clippedY = style.overflowY === "hidden" || style.overflowY === "clip";
      if ((clippedX || clippedY) && el.scrollWidth > el.clientWidth + 1) {
        offenders.push(`${el.tagName.toLowerCase()}: ${text.slice(0, 30)}…`);
      }
    }
    return offenders.slice(0, 6);
  });
  expect(clipped, `${label}: Japanese text clipped without wrapping`).toEqual([]);
}

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "mobile", width: 390, height: 844 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`Japanese text does not overflow or clip at ${viewport.name}`, async ({ page, request }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await signIn(page, request, adminEmail);

    for (const [label, path] of [
      ["home", "/"],
      ["projects", "/projects"],
      ["list view", "/p/DEMO/list"],
      ["board view", "/p/DEMO/board"],
      ["backlog view", "/p/DEMO/backlog"],
      ["timeline view", "/p/DEMO/timeline"],
      ["reports", "/p/DEMO/reports"],
      ["spaces", "/spaces"],
      ["search", "/search"],
      ["notifications", "/notifications"],
      ["profile settings", "/settings/profile"],
    ] as const) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expectNoClipping(page, `${label} @${viewport.name}`);
      await expectNoTruncatedText(page, `${label} @${viewport.name}`);
    }
  });
}

test("a long Japanese project name wraps instead of overflowing", async ({ page, request }) => {
  await signIn(page, request, adminEmail);
  await page.goto("/projects", { waitUntil: "networkidle" });

  await page.getByRole("button", { name: "New project" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  const name = `${LONG_JA_TITLE}${Date.now().toString(36)}`;
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Key").fill(`JA${Date.now().toString(36).slice(-4).toUpperCase()}`);
  await dialog
    .getByRole("button", { name: /Create/ })
    .last()
    .click();
  await expect(dialog).toBeHidden({ timeout: 15_000 });

  // Match the unique suffix: earlier runs leave projects with the same prefix.
  const created = page.getByRole("link", { name: new RegExp(`${name.slice(-8)}$`) });
  await expect(created).toBeVisible();

  // The row must wrap the long title, not push the table sideways.
  await expectNoClipping(page, "projects with long Japanese name @desktop");
});

test("a long Japanese space name wraps instead of overflowing", async ({ page, request }) => {
  await signIn(page, request, adminEmail);
  await page.goto("/spaces", { waitUntil: "networkidle" });

  await page.getByRole("button", { name: "New space" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  const spaceName = `${LONG_JA_SPACE}${Date.now().toString(36)}`;
  await page.getByLabel("Name").fill(spaceName);
  await page.getByLabel("Key").fill(`J${Date.now().toString(36).slice(-5).toUpperCase()}`);
  await page.getByLabel("Default access").selectOption("view");
  await dialog
    .getByRole("button", { name: /Create/ })
    .last()
    .click();

  const link = page.getByRole("link", { name: new RegExp(spaceName.slice(0, 12)) });
  await expect(link).toBeVisible();
  await expectNoClipping(page, "spaces with long Japanese name @desktop");
});

test("a long Japanese issue title is readable in list and detail", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, request, adminEmail);
  await page.goto("/p/DEMO/list", { waitUntil: "networkidle" });

  // Unique per run so repeated runs do not match a leftover duplicate.
  const title = `${LONG_JA_TITLE}${Date.now().toString(36)}`;
  const quickAdd = page.getByLabel("Quick add an issue…");
  await quickAdd.fill(title);
  await quickAdd.press("Enter");

  const created = page.getByRole("button", { name: title });
  await expect(created).toBeVisible();
  await expectNoClipping(page, "list with long Japanese issue @mobile");
  await expectNoTruncatedText(page, "list with long Japanese issue @mobile");

  // Opening the detail panel must not overflow the narrow viewport either.
  await created.click();
  await expect(page.locator(".side-panel")).toBeVisible();
  await expectNoClipping(page, "detail panel with long Japanese issue @mobile");

  // The panel keeps the full title in its summary input even when the row
  // truncates the text visually.
  const summary = page.locator(".side-panel").getByLabel("Summary");
  await expect(summary).toHaveValue(title);
});

test("Japanese text renders in the UI when the locale is Japanese", async ({ page, request }) => {
  await signIn(page, request, adminEmail);

  // Always restore English afterwards: the account locale persists in the
  // database and would silently break every other test's English selectors.
  try {
    await page.goto("/settings/profile", { waitUntil: "networkidle" });

    const localeSelect = page.locator("#locale-select");
    if ((await localeSelect.count()) === 0) {
      test.skip(true, "locale selector not present");
    }
    await localeSelect.selectOption("ja");
    await page.waitForTimeout(700);

    // The chrome itself must actually render in Japanese.
    await page.goto("/p/DEMO/list", { waitUntil: "networkidle" });
    const bodyText = (await page.locator("#main").textContent()) ?? "";
    expect(
      /[\u3040-\u30ff\u4e00-\u9fff]/.test(bodyText),
      "no Japanese text rendered after switching locale",
    ).toBe(true);

    // A Japanese locale must not break layout on the densest page.
    await expectNoClipping(page, "list view in Japanese locale @desktop");
    await expectNoTruncatedText(page, "list view in Japanese locale @desktop");
  } finally {
    await page.goto("/settings/profile", { waitUntil: "networkidle" });
    const localeSelect = page.locator("#locale-select");
    if ((await localeSelect.count()) > 0) {
      await localeSelect.selectOption("en");
      await page.waitForTimeout(500);
    }
  }
});
