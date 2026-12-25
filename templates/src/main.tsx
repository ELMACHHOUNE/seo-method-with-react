import { StrictMode, useEffect, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";

import { PublicShell } from "@/seo/Guide";
import { page, route } from "@/seo/pages";
import App from "@/App";
import "@/index.css";

// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - replace the project's src/main.tsx entry with this
// hydration flow. Keep the project's existing providers around <App />.
//
// In the live app, call useSeoHead(pathname) from "@/seo/useSeoHead" at the
// app root (or call updateHead on route/language change) so metadata follows
// client-side navigation, history and language switches.
// ---------------------------------------------------------------------------

const container = document.getElementById("root");
if (!container) throw new Error("Root element not found");

const interactive = (
  <StrictMode>
    {/* TODO(kit): wrap <App /> with the existing providers (theme, i18n, ...). */}
    <App />
  </StrictMode>
);

// First render = the deterministic PublicShell that matches the prerendered
// HTML. Browser-only features mount only after hydration so device state,
// storage and API responses cannot change the first markup.
function Bootstrap() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const { language, slug } = route(location.pathname);
  return ready ? interactive : <PublicShell p={page(language, slug)} />;
}

if (container.hasChildNodes()) hydrateRoot(container, <Bootstrap />);
else createRoot(container).render(interactive);
