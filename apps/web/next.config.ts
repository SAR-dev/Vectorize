import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// The workspace keeps one .env at the repository root. Next only reads apps/web by default.
loadEnv({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
  quiet: true,
});

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
const rootPackage = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../package.json", import.meta.url)), "utf8"),
) as { version: string };

const nextConfig: NextConfig = {
  output: "standalone",
  devIndicators: false,
  env: { NEXT_PUBLIC_APP_VERSION: rootPackage.version },
  outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
  serverExternalPackages: ["@electric-sql/pglite"],
  transpilePackages: [
    "@app/config",
    "@app/core",
    "@app/db",
    "@app/mock-db",
    "@app/storage",
    "@app/ui",
  ],
  async headers() {
    const authHeaders = [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ];

    return [
      { source: "/login", headers: authHeaders },
      { source: "/login/:path*", headers: authHeaders },
    ];
  },
};

export default withNextIntl(nextConfig);
