import { defineConfig } from "vitepress";

const repository = "https://github.com/SAR-dev/Vectorize";
const base = (process.env.DOCS_BASE ?? "/").replace(/\/?$/, "/");
const asset = (path: string) => `${base}${path.replace(/^\/+/, "")}`;

export default defineConfig({
  title: "Vectorize",
  description: "Calm, document-first issue tracking and knowledge base for small teams.",
  lang: "en-US",
  cleanUrls: true,
  lastUpdated: true,
  base,
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: asset("vectorize-icon.svg") }],
    ["link", { rel: "icon", type: "image/png", sizes: "32x32", href: asset("icons/icon-32.png") }],
    [
      "link",
      { rel: "apple-touch-icon", sizes: "180x180", href: asset("icons/apple-touch-icon.png") },
    ],
  ],
  themeConfig: {
    logo: { src: "/vectorize-icon.svg", alt: "Vectorize", width: 24, height: 24 },
    nav: [
      { text: "Home", link: "/" },
      { text: "Features", link: "/features" },
      { text: "Plan", link: "/plan/" },
      { text: "Deploy", link: "/deploy/docker" },
      { text: "Future", link: "/future-features" },
    ],
    sidebar: [
      {
        text: "Overview",
        items: [
          { text: "Home", link: "/" },
          { text: "Features", link: "/features" },
          { text: "Feature roadmap (gaps)", link: "/roadmap" },
          { text: "Architecture", link: "/architecture" },
          { text: "Mock server", link: "/mock-server" },
          { text: "Pages", link: "/pages" },
          { text: "Limitations", link: "/limitations" },
          { text: "Future features", link: "/future-features" },
          { text: "Release guide", link: "/release" },
          { text: "Contributing", link: "/contributing" },
        ],
      },
      {
        text: "Deploy",
        items: [
          { text: "Environment variables", link: "/env" },
          { text: "Docker", link: "/deploy/docker" },
          { text: "Vercel", link: "/deploy/vercel" },
          { text: "Confluence migration", link: "/deploy/confluence-migration" },
          { text: "Confluence: not imported", link: "/deploy/confluence-not-imported" },
          { text: "Confluence 移行（日本語）", link: "/ja/confluence-migration" },
        ],
      },
      {
        text: "Design and UI",
        items: [
          { text: "UI guide", link: "/ui-guide" },
          { text: "Design system", link: "/plan/08-design-system" },
          { text: "UI layouts", link: "/plan/08a-ui-layouts" },
        ],
      },
      {
        text: "Product plan",
        collapsed: true,
        items: [
          { text: "Plan index", link: "/plan/" },
          { text: "Foundations", link: "/plan/00-foundations" },
          { text: "Feature specifications", link: "/plan/06-feature-specifications" },
          { text: "Importers", link: "/plan/07-importers" },
          { text: "Roadmap", link: "/plan/09-roadmap" },
          { text: "Phase roadmap", link: "/plan/09a-phase-roadmap" },
          { text: "Ways of working", link: "/plan/10-ways-of-working" },
          { text: "Open-source setup", link: "/plan/11-open-source-setup" },
          { text: "Risks", link: "/plan/12-risks" },
          { text: "Week 0 / day 1", link: "/plan/13-week0-day1" },
          { text: "Appendices", link: "/plan/14-appendices" },
          { text: "AI tooling", link: "/plan/15-ai-tooling" },
          { text: "Post-v1 plan", link: "/plan/16-post-v1" },
        ],
      },
      {
        text: "Operations",
        collapsed: true,
        items: [
          { text: "Codebase audit", link: "/audit/2026-12-03-codebase-audit" },
          { text: "Sprint 1 retro", link: "/retro/sprint-1" },
          { text: "Sprint 2 retro", link: "/retro/sprint-2" },
          { text: "Sprint 3 retro", link: "/retro/sprint-3" },
          { text: "Sprint 4 retro", link: "/retro/sprint-4" },
          { text: "Sprint 5 retro", link: "/retro/sprint-5" },
          { text: "Sprint 6 retro", link: "/retro/sprint-6" },
          { text: "Sprint 7 retro", link: "/retro/sprint-7" },
          { text: "Sprint 9 retro", link: "/retro/sprint-9" },
          { text: "M2 hardening retro", link: "/retro/m2-hardening" },
        ],
      },
    ],
    socialLinks: [{ icon: "github", link: repository }],
    search: { provider: "local" },
    editLink: {
      pattern: `${repository}/edit/develop/docs/:path`,
      text: "Edit this page on GitHub",
    },
    footer: {
      message: "Released under the AGPL-3.0-only license.",
      copyright: "Vectorize",
    },
    outline: { level: [2, 3] },
  },
});
