import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const hasExternalServer = Boolean(process.env.E2E_BASE_URL);

const mockMode = process.env.MOCK_MODE === "true" || process.env.MOCK_MODE === "1";

export default defineConfig({
  testDir: "./e2e",
  testIgnore: mockMode ? undefined : "**/mock.spec.ts",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: process.env.CI ? [["github"], ["list"]] : [["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: hasExternalServer
    ? undefined
    : {
        command: "pnpm --filter @app/web exec next dev -p 3100",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          APP_URL: baseURL,
          MAIL_DEV_LOG: "false",
          ALLOWED_EMAIL_DOMAINS: "example.com",
        },
      },
});
