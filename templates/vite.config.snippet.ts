// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - merge these pieces into the project's existing
// vite.config.ts. Keep existing plugins, aliases, proxy, test config, etc.
// Requires devDependencies: jsdom, sharp. Works with Vite 5+ (reference: Vite 8).
// ---------------------------------------------------------------------------
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const preview =
  process.env.SEO_PREVIEW === "1" ||
  process.env.VERCEL_ENV === "preview" ||
  process.env.CONTEXT === "deploy-preview";

export default defineConfig(() => ({
  plugins: [react()],
  // "mpa" makes `vite preview` serve the generated .html files directly;
  // keep "spa" for dev and the client build.
  appType: process.argv.includes("preview") ? "mpa" : "spa",
  define: {
    // Consumed by src/seo/head.ts to force noindex on preview builds.
    __PREVIEW__: JSON.stringify(preview),
  },
  build: {
    // The SSR pass (vite build --ssr ...) must not copy public/ again.
    copyPublicDir: !process.argv.includes("--ssr"),
  },
  server: {
    // Local development responses must never be indexed.
    headers: { "X-Robots-Tag": "noindex" },
  },
}));
