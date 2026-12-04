import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Vectorize",
    short_name: "Vectorize",
    description: "Calm, document-first issue tracking and knowledge base.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    orientation: "any",
    lang: "en",
    dir: "ltr",
    categories: ["productivity", "business"],
    background_color: "#ffffff",
    theme_color: "#0369a1",
    shortcuts: [
      { name: "Projects", url: "/projects" },
      { name: "Spaces", url: "/spaces" },
      { name: "Search", url: "/search" },
    ],
    icons: [
      {
        src: "/vectorize-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
