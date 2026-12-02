import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Testcontainers needs time to pull and boot Postgres on a cold machine.
    hookTimeout: 180_000,
    testTimeout: 30_000,
  },
});
