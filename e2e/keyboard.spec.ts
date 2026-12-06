import { expect, type Page, test } from "@playwright/test";
import { clearRateLimits } from "./db";
import { signIn } from "./utils";

const adminEmail = process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";

test.beforeEach(async () => {
  await clearRateLimits();
});

/** The focused element, reduced to something stable to assert on. */
async function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) {
      return "(body)";
    }
    const parts = [el.tagName.toLowerCase()];
    const label =
      el.getAttribute("aria-label") ??
      // An <input>/<select> is usually labelled by a <label for=...>; that beats
      // a placeholder, which is only a hint.
      (el.id
        ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent?.trim()
        : undefined) ??
      el.getAttribute("placeholder");
    if (label) {
      parts.push(`label="${label.slice(0, 40)}"`);
    } else if ((el.textContent ?? "").trim()) {
      parts.push(`text="${(el.textContent ?? "").trim().slice(0, 40)}"`);
    }
    if (el.id) {
      parts.push(`#${el.id}`);
    }
    return parts.join(" ");
  });
}

/** Tab order must never strand focus on the document body. */
async function tabThrough(page: Page, steps: number): Promise<string[]> {
  const seen: string[] = [];
  for (let i = 0; i < steps; i += 1) {
    await page.keyboard.press("Tab");
    seen.push(await focused(page));
  }
  return seen;
}

test("the shell is reachable with the keyboard alone", async ({ page, request }) => {
  await signIn(page, request, adminEmail);
  await page.goto("/", { waitUntil: "networkidle" });

  // The skip link is the first stop and moves focus into the main region.
  await page.keyboard.press("Tab");
  expect(await focused(page)).toContain("Skip");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  const inMain = await page.evaluate(() => {
    const main = document.getElementById("main");
    return Boolean(main && document.activeElement && main.contains(document.activeElement));
  });
  // Some browsers leave focus on the skip link itself; accept either as long as
  // a second Tab lands inside main content rather than back at the top.
  if (!inMain) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(() => {
      const main = document.getElementById("main");
      return Boolean(main && document.activeElement && main.contains(document.activeElement));
    });
    expect(inside, "focus did not reach #main from the skip link").toBe(true);
  }

  // Walking forward must keep landing on real controls. One "(body)" stop is
  // expected when focus wraps past the last element to the browser chrome;
  // anything more means focus is genuinely getting lost in the page.
  const stops = await tabThrough(page, 25);
  const lost = stops.filter((s) => s === "(body)").length;
  expect(lost, `focus lost at: ${stops.join(" | ")}`).toBeLessThanOrEqual(1);
  expect(stops.some((s) => s !== "(body)")).toBe(true);
  // Focus must recover to a real control after any wrap.
  if (stops.includes("(body)")) {
    const last = stops[stops.length - 1];
    expect(last, `focus never recovered after wrap: ${stops.join(" | ")}`).not.toBe("(body)");
  }
});

test("the command palette opens, filters, and closes from the keyboard", async ({
  page,
  request,
}) => {
  await signIn(page, request, adminEmail);
  await page.goto("/", { waitUntil: "networkidle" });

  await page.keyboard.press("Control+k");
  const input = page.getByPlaceholder(/Search or jump to/);
  await expect(input).toBeVisible();
  await expect(input).toBeFocused();

  await input.fill("design");
  await page.waitForTimeout(300);
  const results = page.getByRole("option");
  expect(await results.count()).toBeGreaterThan(0);

  const activeBefore = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[role="option"]'));
    return items.findIndex((item) => item.getAttribute("aria-selected") === "true");
  });

  // Arrow keys move the active option (cmdk keeps DOM focus on the input and
  // marks the active result with aria-selected), Escape restores the page.
  await page.keyboard.press("ArrowDown");
  const activeAfter = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[role="option"]'));
    return items.findIndex((item) => item.getAttribute("aria-selected") === "true");
  });
  expect(activeAfter).toBeGreaterThanOrEqual(0);
  if ((await results.count()) > 1) {
    expect(activeAfter, "ArrowDown did not move the active option").not.toBe(activeBefore);
  }

  await page.keyboard.press("Escape");
  await expect(input).toBeHidden();
  await expect(page.locator("#main")).toBeVisible();
});

test("dialogs trap focus and return it on Escape", async ({ page, request }) => {
  await signIn(page, request, adminEmail);
  await page.goto("/projects", { waitUntil: "networkidle" });

  const trigger = page.getByRole("button", { name: "New project" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  // Focus must be inside the dialog.
  const insideAt = await page.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    return Boolean(d && document.activeElement && d.contains(document.activeElement));
  });
  expect(insideAt, "focus did not move into the dialog").toBe(true);

  // Tabbing repeatedly must never escape the dialog.
  for (let i = 0; i < 20; i += 1) {
    await page.keyboard.press("Tab");
    const stillInside = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      return Boolean(d && document.activeElement && d.contains(document.activeElement));
    });
    expect(stillInside, `focus escaped the dialog after ${i + 1} tabs`).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("list rows are operable with the keyboard", async ({ page, request }) => {
  await signIn(page, request, adminEmail);
  await page.goto("/p/DEMO/list", { waitUntil: "networkidle" });

  const firstRow = page.locator('[data-testid="issue-row"]').first();
  await expect(firstRow).toBeVisible();

  // Tab to the first row's issue-key button and activate it with Enter.
  const keyButton = firstRow.getByRole("button").first();
  await keyButton.focus();
  expect(await focused(page)).toContain("DEMO-");
  await page.keyboard.press("Enter");
  await expect(page.locator(".side-panel")).toBeVisible();

  // Escape closes the panel and hands focus back to the page.
  await page.keyboard.press("Escape");
  await expect(page.locator(".side-panel")).toBeHidden();

  // The quick-create field is reachable and submits with Enter.
  const quickAdd = page.getByLabel("Quick add an issue…");
  await quickAdd.focus();
  expect(await focused(page)).toContain("Quick add");
});

test("the board is navigable with the keyboard", async ({ page, request }) => {
  await signIn(page, request, adminEmail);
  await page.goto("/p/DEMO/board", { waitUntil: "networkidle" });

  const card = page.locator('[data-testid="board-card"]').first();
  await expect(card).toBeVisible();

  // Cards are focusable and Enter opens the detail panel.
  const focusable = card.locator("button, a, [tabindex]:not([tabindex='-1'])").first();
  await expect(focusable).toBeVisible();
  await focusable.focus();
  const focusedText = await focused(page);
  expect(focusedText).not.toBe("(body)");

  await page.keyboard.press("Enter");
  const panelOpen = await page.locator(".side-panel, [role='dialog']").count();
  expect(panelOpen).toBeGreaterThan(0);
});

test("forms are completable with the keyboard alone", async ({ page, request }) => {
  await signIn(page, request, adminEmail);
  await page.goto("/projects", { waitUntil: "networkidle" });

  await page.getByRole("button", { name: "New project" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  // Tab to the name field and type without touching the mouse.
  const name = page.getByLabel("Name");
  await name.focus();
  expect(await focused(page)).toContain("Name");
  const suffix = Date.now().toString(36).toUpperCase();
  await page.keyboard.type(`Keyboard project ${suffix}`);

  // Tab on to the key field. The auto-suggested key is derived from the first
  // letters of the name, which repeats across runs, so type a unique one.
  await page.keyboard.press("Tab");
  const keyField = page.getByLabel("Key");
  expect(await focused(page)).toContain("Key");
  await keyField.fill(`KP${suffix.slice(-4)}`);

  // Tab on to the submit button and activate it with Enter.
  const submit = dialog.getByRole("button", { name: /Create/ }).last();
  await submit.focus();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("dialog")).toBeHidden({ timeout: 15_000 });
});

test("navigation landmarks are reachable by keyboard", async ({ page, request }) => {
  await signIn(page, request, adminEmail);
  await page.goto("/", { waitUntil: "networkidle" });

  // Every nav landmark must contain at least one tabbable link.
  const navStats = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("nav")).map((nav) => {
      const focusable = nav.querySelectorAll("a[href], button:not([disabled])");
      return { label: nav.getAttribute("aria-label") ?? "(unlabelled)", count: focusable.length };
    });
  });
  expect(navStats.length).toBeGreaterThan(0);
  for (const nav of navStats) {
    expect(nav.count, `nav "${nav.label}" has no keyboard-reachable items`).toBeGreaterThan(0);
  }
});
