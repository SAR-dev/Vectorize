import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const hasExternalServer = Boolean(process.env.E2E_BASE_URL);
const mockMode = process.env.MOCK_MODE === "true" || process.env.MOCK_MODE === "1";
const mockEnv = mockMode
  ? {
      MOCK_MODE: "true",
      DATABASE_URL: "postgres://mock/vectorize",
      APP_SECRET: "mock-only-secret-0123456789abcdef0123456789",
      MAIL_FROM: "Vectorize <noreply@example.com>",
      MAIL_DEV_LOG: "true",
      ALLOWED_EMAIL_DOMAINS: "example.com",
      STORAGE_DRIVER: "local",
      STORAGE_LOCAL_PATH: ".mock-files",
    }
  : {};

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
          ...mockEnv,
          APP_URL: baseURL,
          MAIL_DEV_LOG: mockMode ? "true" : "false",
          ALLOWED_EMAIL_DOMAINS: "example.com",
        },
      },
});
