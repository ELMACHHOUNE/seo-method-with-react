import { renderToString } from "react-dom/server";
import { PublicShell } from "./Guide";
import type { Page } from "./pages";

// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - Vite SSR entry. Built with:
//   vite build --ssr src/seo/static.tsx --outDir node_modules/.cache/seo-ssg
// Set copyPublicDir: false for this pass so it never overwrites dist/.
// Keep this module free of browser-only imports.
// ---------------------------------------------------------------------------

export {
  code,
  defaultHreflang,
  entries,
  hreflangLocales,
  href,
  languages,
  page,
  route,
  routes,
  site,
  ui,
} from "./pages";
export { updateHead } from "./head";

export const render = (p: Page) => renderToString(<PublicShell p={p} />);
