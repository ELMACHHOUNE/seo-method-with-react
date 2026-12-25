# AI Agent Prompt — Apply the Global SEO Method

Copy everything below the line into an AI coding agent working inside the target
React project. Optionally fill the config block first; leave anything unknown
blank and the agent will infer it from the repository or ask you.

---

Act as a senior SEO engineer, React/TypeScript architect and technical SEO
specialist. Your mission is to **implement** the SEO method described in this
repository into the current React project — modify the actual project files and
verify the result. Do not stop at recommendations.

## Config (optional — leave blank to infer from the repo)

- Brand:
- Production domain (origin, e.g. https://example.com):
- Publisher / company + publisher URL:
- Default language:
- Languages and HTML codes:
- Public page types (e.g. home, about, entry pages):
- Data source for entries (catalog/CMS/JSON):
- Existing routing/navigation approach:
- Deployment platform:

## Kit location

The method kit is in `seo-method-kit/` at the repository root. Before touching
any file, read:

1. `seo-method-kit/METHOD.md` — the full method, rules and porting checklist.
2. `seo-method-kit/README.md` — file map and setup commands.
3. Every file under `seo-method-kit/templates/` — these are the reference
   implementations you will adapt. Do not copy them blindly; replace every
   `__PLACEHOLDER__` and every `TODO(kit)` with real project values.

Then inspect the project itself:

- package.json (package manager, scripts, React/Vite versions, existing deps)
- project instructions (AGENTS.md / CONTRIBUTING / README) and obey them
- index.html, src/main.tsx, src/App.tsx and the routing/navigation code
- i18n dictionaries and locale type, existing RTL helper
- existing page/data sources and any existing SEO code, sitemap or robots.txt
- deployment config (vercel.json, netlify.toml, nginx.conf, Dockerfile, etc.)
- git status — preserve unrelated user changes

## Hard constraints

- Implement the method; do not just produce a plan or sample snippets.
- Preserve the existing UI, design system, animations, routing/navigation,
  state, API integrations, auth, dark/light mode and responsive behavior.
- Do not migrate frameworks (no Next.js rewrite). Stay on the project's stack.
- Do not add private keys or server secrets to client code.
- Do not commit, push or deploy.
- Do not install unnecessary dependencies. You will need `jsdom` and `sharp` as
  devDependencies for prerender/validation; install them with the project's
  existing package manager if missing.
- Never fabricate facts: no invented ratings, reviews, prices, addresses,
  coordinates, opening hours, awards, social accounts or search volumes.
- Never emit `<meta name="keywords">` or hidden keyword-stuffed text. Keyword
  research belongs in an editorial-only file that is never imported by app code.
- No crawler-only content or cloaking; the HTML shown to crawlers must match
  what users see.
- Keep the kit folder out of `public/` and `src/`; it must not be bundled.
- Follow the repository's existing code conventions and formatting.

## Implementation steps

1. **Resolve project values.** Determine brand, production origin, publisher,
   default locale, locales + codes, URL scheme, public routes and the real data
   source for entries. If anything critical (especially production domain or
   brand) cannot be found, ask the user before finalizing metadata. Never guess
   a domain silently.
2. **Create `src/seo/pages.ts`** from the template:
   - single source of truth for site identity, locales, `code()`, `hreflangLocales`,
     `href()`, `route()`, entries, unique metadata, `page()` (with `kind`,
     `missing`, absolute `url`, absolute `image`, `dir`), `Page` type and `routes`;
   - wire entries to the project's real data source (import or build-time
     injection); do not keep two hand-maintained lists;
   - write unique, factual, natural titles/descriptions/H1s for every public
     page in every published language;
   - choose one URL scheme (default locale unprefixed or all prefixed) and make
     every URL derive from `href()`;
   - only include locales that have real published page content; hreflang codes
     must be valid Google-supported codes (a dialect may stay valid HTML lang
     and stay in the sitemap while excluded from hreflang).
3. **Create `src/seo/head.ts`** from the template: DOM-based `updateHead(doc, p,
   opts)` that clears all managed tags then writes title, description, robots
   (`noindex, follow` for preview / missing / private views), OG, Twitter,
   self-referencing absolute canonical, hreflang alternates (+ self +
   `x-default`, only when the current locale is hreflang-eligible) and JSON-LD
   (`@graph` with stable `@id`s, `<` escaped). Adapt Schema.org entity types to
   the project's domain; include only facts visible on the page.
4. **Create `src/seo/Guide.tsx`**: deterministic `PublicShell` rendered in both
   prerender and first client render. Include one `<h1>`, visible description
   copy, optional responsive hero image with dimensions/alt and
   `fetchPriority="high"`, and a crawlable `<nav>` directory of every public
   entry plus home/about/language links using real `<a href>`. No fetch, WebGL,
   `window`/`localStorage`, media permissions or client-only state. No hidden
   text.
5. **Create `src/seo/static.tsx`** (SSR entry exporting `render`, page helpers
   and `updateHead`) and **`src/seo/useSeoHead.ts`** (client hook syncing head on
   pathname/private-view changes).
6. **Update `src/main.tsx`** to hydrate the prerendered `PublicShell` first and
   mount the existing interactive app after hydration (keep all existing
   providers). Wire `useSeoHead(pathname)` in the app root; ensure language
   switching navigates to the localized URL and back/forward updates head tags.
   Ensure unknown routes show the not-found state and the host can serve HTTP 404.
   Keep heavy features lazy (3D/WebGL/VR, chat, voice, big images); never
   preload every large asset on the homepage.
7. **Add `scripts/prerender.mjs`** adapted from the template: after the client
   build and the SSR build, write HTML for every route, optional private noindex
   launchers mapped to their canonical public page, `dist/404.html`,
   `dist/sitemap.xml` derived from `routes` (no duplicates, no synthetic dates,
   empty on preview builds), and 1200x630 JPEG share cards under
   `dist/images/og/` using real artwork (plain brand card if artwork is missing).
8. **Add `scripts/check.mjs`** adapted from the template and make it fail on
   critical errors (missing/duplicate/unresolved metadata, wrong canonical,
   hreflang mismatch, missing hreflang/RTL attributes, missing H1/visible copy,
   broken internal links/images, invalid JSON-LD, missing/oversized share image,
   sitemap/robots mismatch, unresolved `__PLACEHOLDER__`, unexpected `noindex`,
   obsolete meta keywords). Length issues are warnings.
9. **Update config and static files**:
   - `vite.config.ts`: add the `__PREVIEW__` define, `appType` MPA for preview,
     `copyPublicDir: !process.argv.includes("--ssr")`, dev `X-Robots-Tag: noindex`
     (preserve existing plugins/aliases/proxy/test config);
   - `package.json`: update `build`, add `seo:check`, keep `preview` working;
   - `index.html`: clean fallback for `/` matching the default-locale home page;
     remove obsolete tags; keep existing icons/theme/preconnect/theme script;
   - `public/robots.txt`: allow public pages, point to the production sitemap;
   - hosting config: make prerendered files win over SPA fallback, clean URLs if
     supported, 404 handling, immutable caching for hashed assets only, preview
     builds noindex.
10. **Create `scripts/validate-seo` equivalents only from the template** — do not
    invent extra scripts. Update project docs (`docs/SEO.md` or equivalent) with
    identity, routes, locales, how to add/edit entries, how to update metadata,
    keyword research rules, prerender/sitemap/OG workflow, validation command,
    Search Console/PageSpeed/Rich Results URLs and known limitations.

## Verification (run, don't assume)

Using the project's package manager, run in order: typecheck, lint, existing unit
tests, production `build`, then `seo:check`. Fix every error introduced by the
work. Then run the preview server and verify:

1. Production HTML contains real content and metadata before JS runs (inspect
   `dist/**.html` / view source with JS disabled).
2. Direct load and refresh for `/`, each locale home, an entry page, about (if
   present), private launcher (if present), and an unknown path (404 status).
3. Language switch, back/forward, reload: `<html lang/dir>`, canonical, hreflang
   (count, self, reciprocal, `x-default`), title, description, JSON-LD update
   with no duplicate tags.
4. `robots.txt` and `sitemap.xml` match production routes; no preview directives
   in the production build.
5. Internal links resolve to generated files; images and `srcset` exist; share
   image is 1200x630 JPEG; OG/Twitter tags present.
6. No console errors; homepage does not load heavy scene assets before entering
   the experience.
7. Existing app features still work (navigation, language switching, main
   interactive surfaces).

Do not claim a check passed without running it. Report anything requiring real
credentials, external services or specialized hardware as unverified.

## Final report

Return a concise report with:

1. Values resolved (brand, origin, locales, URL scheme, page types).
2. Files created and files modified.
3. Dependencies added and why.
4. Number of prerendered pages, sitemap URLs and share cards.
5. Validation and build results (with real output status).
6. What was verified in the browser and what remains unverified/limited.
7. Any manual post-deploy steps (Search Console verification + sitemap submit,
   platform env vars, etc.).
