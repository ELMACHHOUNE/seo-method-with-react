import { useEffect } from "react";
import { updateHead } from "./head";
import { page, route } from "./pages";

// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - keep head tags in sync in the live app.
// Call once from the app root with the current pathname. Language switches
// must navigate to the localized URL (href(lang, slug)) so the URL stays the
// source of truth for canonical, hreflang and sitemap consistency.
// ---------------------------------------------------------------------------
export function useSeoHead(pathname: string, privateView = false) {
  useEffect(() => {
    const { language, slug } = route(pathname);
    updateHead(document, page(language, slug), { privateView });
  }, [pathname, privateView]);
}
