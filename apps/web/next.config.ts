import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@app/config", "@app/core", "@app/db", "@app/ui"],
};

export default nextConfig;
