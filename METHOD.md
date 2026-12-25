# Global SEO Method for React Projects

A portable, framework-light SEO architecture for React SPAs (Vite reference).
This folder is a **kit**: copy `seo-method-kit/` into the root of any React
project, send `AI_AGENT_PROMPT.md` to an AI coding agent (or follow this file
manually), and adapt the files under `templates/` to that project.

The kit is provider-agnostic. It assumes React 18/19, TypeScript, Vite and a
client-side router or history-based navigation, but the principles apply to any
React setup (adapt the prerender step for Next.js/Remix/Astro — see §13).

> Reference implementation: this kit was extracted from a production
> React + TypeScript + Vite project (multilingual travel guide, 25 destinations,
> 4 locales, 360° WebXR scenes). The portable parts are reproduced in
> `templates/`.

---

## 1. Principles

1. **One source of truth per page.** Every URL, title, canonical and canonical
   path is derived from a typed `page()` function, never hand-written twice.
2. **Crawlers must see real HTML before JavaScript runs.** Public pages are
   prerendered at build time; the SPA still hydrates and works normally.
3. **The shell and the app must show the same content.** No crawler-only text,
   no cloaking, no hidden keyword blocks.
4. **No invented facts.** Never fabricate ratings, reviews, prices, addresses,
   coordinates, opening hours, or search volumes.
5. **Canonicals, hreflang, sitemap and internal links all come from the same
   route list.** If they disagree, search engines pick for you.
6. **Fail validation on critical errors only.** Length limits and optional
   metadata are warnings, not build blockers.
7. **Preview and development builds are always `noindex`.**
8. **SEO-critical metadata is set in HTML, not only via client-side JS.**
9. **Keep runtime features intact** (WebGL, chat, voice, maps) by moving them
   behind lazy boundaries instead of removing them.

---

## 2. Kit layout and target project layout

What ships in this folder:

```
seo-method-kit/
├── README.md                  # how to use the kit
├── AI_AGENT_PROMPT.md         # copy-paste prompt for an AI coding agent
├── METHOD.md                  # this document
└── templates/
    ├── index.html             # static home fallback (managed tags)
    ├── package.scripts.json   # scripts to merge into package.json
    ├── vercel.json            # clean URLs + immutable asset caching (optional)
    ├── vite.config.snippet.ts # preview define, appType, SSR copyPublicDir
    ├── public/robots.txt
    ├── src/main.tsx           # hydrate shell, then mount interactive app
    ├── src/seo/
    │   ├── pages.ts           # site config + typed page() + routes
    │   ├── head.ts            # title/meta/canonical/hreflang/JSON-LD writer
    │   ├── Guide.tsx          # deterministic PublicShell + crawlable directory
    │   ├── static.tsx         # SSR entry: exports render() + page helpers
    │   ├── useSeoHead.ts      # client-side head sync hook
    │   └── keywords.example.ts# editorial-only keyword seed pattern
    └── scripts/
        ├── prerender.mjs      # writes HTML, 404, sitemap, OG cards
        └── check.mjs          # validates the generated production output
```

When applied to a project (paths assume `frontend/` as the Vite root):

```
frontend/
├── index.html
├── vite.config.ts
├── package.json
├── public/robots.txt
├── scripts/{prerender.mjs,check.mjs}
└── src/
    ├── main.tsx
    ├── App.tsx                # existing app, calls useSeoHead(pathname)
    └── seo/{pages.ts,head.ts,Guide.tsx,static.tsx,useSeoHead.ts}
```

Required dev dependencies for the reference method: `jsdom` and `sharp`
(`npm install -D jsdom sharp`, or the project's package manager). Both are
build/validation-only and never ship in the client bundle.

Placeholders used across `templates/`:

| Placeholder | Meaning |
| --- | --- |
| `__BRAND__` | Public brand name |
| `__DOMAIN__` | Production origin host, no protocol (e.g. `example.com`) |
| `__PUBLISHER__` / `__PUBLISHER_DOMAIN__` | Publishing organization and its site |
| `__HOME_TITLE__` / `__HOME_DESCRIPTION__` / `__HOME_H1__` | Home copy (and `_FR_` / `_AR_` variants) |
| `__ABOUT_*__` | About page copy |
| `__*_KEYWORD__` | Editorial-only keyword seeds (never rendered) |
| `TODO(kit)` | Code that must be adapted to the project |
| `__[A-Z][A-Z0-9_]*__` | Any unresolved placeholder (check.mjs fails if found in dist) |

Scripts to add in `package.json`:

```json
{
  "build": "tsc --noEmit && vite build && vite build --ssr src/seo/static.tsx --outDir node_modules/.cache/seo-ssg && node scripts/prerender.mjs",
  "seo:check": "node scripts/check.mjs",
  "preview": "vite preview"
}
```

Keep any existing steps (tests, additional builds) in `build` around these.

---

## 3. Step 1 — Central site config and page model (`src/seo/pages.ts`)

One file owns:

- site identity (`brand`, production `origin`, `publisher`, `company`),
- supported locales and their HTML/BCP 47 codes,
- URL scheme (`href`, `route`),
- public data entries (destinations/products/posts/...),
- per-page copy (`title`, `description`, `h1`, alt, social image),
- the public `routes` list.

Key rules:

- **Title/description must be unique per page and locale.**
  Destination pattern in the reference: `<Name> — Guide & Highlights | <Brand>`
  (localized per language).
- **Descriptions** = a real tagline + one natural sentence, optionally naming
  a real landmark. Never keyword-stuff.
- **`url = site.origin + href(l, slug)`** — always absolute.
- **`missing`** is true for unknown slugs → page becomes 404/noindex.
- **`kind`** (`"home" | "about" | "entry" | "missing"`) drives schema types and
  validation so they cannot drift apart.
- **Do not duplicate slug lists.** If catalog data already exists (JSON, CMS,
  backend catalog), import it or inject it at build time via a Vite `define`;
  template `entries` is a placeholder for that single source.
- **URL scheme is decided once.** Default: default locale unprefixed (`/`),
  other locales prefixed (`/fr/...`). If the project already prefixes all
  locales (`/en/...`), change `href()` only; never create both.
- **Existing IDs stay stable.** If a catalog ID contains `_` and URLs use `-`
  (e.g. `el_jadida` → `el-jadida`), normalize at the URL boundary only.
- **Private/noindex views** (launchers, previews, app screens) are not part of
  `routes`; they get metadata via `page()` with `privateView` or are not
  prerendered at all. No hash URLs for indexable pages.
- **No meta keywords** in the model. Keyword planning belongs in a separate,
  non-imported editorial file (`keywords.example.ts`), never in the HTML.

---

## 4. Step 2 — Head writer (`src/seo/head.ts`)

Write head tags with DOM APIs so the exact same function runs in the browser,
in jsdom tests, and in the Node prerender. Never build head HTML by string
concatenation, never inject unsanitized/AI/user HTML.

Managed tags (all removed before rewriting, so stale or duplicate tags cannot
survive route/language changes):

```
title, meta[name="description"], meta[name="robots"],
meta[property^="og:"], meta[name^="twitter:"],
link[rel="canonical"], link[hreflang], script[type="application/ld+json"]
```

Order of operations in `updateHead(doc, p, opts)`:

1. Set `<html lang>` to the locale's code and `<html dir>` to `p.dir`
   (`rtl` for Arabic-script locales, `ltr` otherwise).
2. Remove all managed tags.
3. Set `doc.title`.
4. Add `og:*`: `title`, `description`, `image`, `image:alt`, `type=website`,
   `site_name`, `url`, `locale` (e.g. `en_US`), `image:width=1200`,
   `image:height=630`, `image:type=image/jpeg`, `image:secure_url`.
5. Add `twitter:*`: `title`, `description`, `image`, `image:alt`, and
   `card=summary_large_image` (only when a real 1200x630 landscape card exists).
6. Add `meta[name="description"]`.
7. Add `meta[name="robots"]`:
   `preview || p.missing || privateView ? "noindex, follow" : site.robots`.
8. If `p.missing`: stop (no canonical, no hreflang, no JSON-LD).
9. Add `rel="canonical"` with the absolute self-referencing URL.
10. If `privateView`: stop.
11. Add hreflang alternates **only when** the current locale is itself a valid
    hreflang target: every hreflang locale's alternate URL + `x-default`.
    Codes must be valid Google hreflang values (ISO 639-1 language codes, e.g.
    `en`, `fr`, `ar`, optionally with region). Do not emit codes Google does
    not support. A dialect locale can remain valid as HTML `lang` and stay
    discoverable via links/sitemap while being excluded from hreflang.
12. Add JSON-LD with `<` escaped before serialization:

```ts
add("script", { type: "application/ld+json" }).textContent =
  JSON.stringify(schema(p)).replaceAll("<", "\\u003c");
```

`updateHead` receives `{ preview, privateView }`; `preview` defaults to the
build-time `__PREVIEW__` constant (see §7). In the browser, call it from
`useSeoHead(pathname)` on every route/language change.

### Structured data (JSON-LD)

Use one `@graph` with stable `@id` values so nodes reference each other:

- `Organization` — `<publisher-origin>/#organization`
- `WebSite` — `<domain>/#website`
- `WebPage` — `<url>#page`, with `inLanguage`, `isPartOf`, `publisher`
  (`AboutPage` for an About page)
- `WebApplication` — only on the home page (`<domain>/#webapp`)
- Entry pages: entity type (`TouristDestination` in the reference — change to
  `Place`, `Product`, `Article`, `LocalBusiness`, ... as fits the domain) with
  `@id` `<url>#entity`, plus `BreadcrumbList` (`<url>#breadcrumb`) linking home
  and the entry.
- Add extra types (`TouristAttraction`, `ImageObject`, ...) only when the page
  visibly supports them with real data.

Never invent ratings, reviews, prices, hours, coordinates, awards or social
accounts. Schema markup never guarantees rich results; validate it, don't
promise it. Do not add `FAQPage` purely to chase rich results.

---

## 5. Step 3 — Static fallback (`index.html`) and `robots.txt`

`index.html` holds a minimal fallback for `/` matching `page(defaultLanguage, "")`
exactly (title, description, robots, canonical, home OG image). Keep existing
favicons, theme-color tags, preconnect hints and the theme initialization
script. Remove obsolete/redundant tags (`<meta name="keywords">`, duplicate
`googlebot` directives repeating `robots`).

`public/robots.txt`:

```
User-agent: *
Allow: /

Sitemap: https://<domain>/sitemap.xml
```

Do not block JS, CSS, public images or public pages. Dev server responses send
`X-Robots-Tag: noindex`; preview builds emit `noindex` metadata and an empty
sitemap.

---

## 6. Step 4 — Build-time prerendering

### 6.1 SSR entry (`src/seo/static.tsx`)

```tsx
import { renderToString } from "react-dom/server";
import { PublicShell } from "./Guide";
import type { Page } from "./pages";

export { code, entries, href, languages, page, route, routes, site, ... } from "./pages";
export { updateHead } from "./head";

export const render = (p: Page) => renderToString(<PublicShell p={p} />);
```

Built with a second Vite pass:

```sh
vite build --ssr src/seo/static.tsx --outDir node_modules/.cache/seo-ssg
```

`vite.config.ts` sets `build.copyPublicDir: !process.argv.includes("--ssr")` so
the SSR pass never overwrites `dist/`.

### 6.2 Deterministic public shell (`src/seo/Guide.tsx`)

`PublicShell` renders only crawler-visible, deterministic markup:

- brand link, one primary `<h1>`, visible description paragraph,
- optional responsive hero image with `width`, `height`, `srcSet`, `fetchPriority="high"`, descriptive `alt`,
- a visible `<nav>` directory of **all** public entries using real
  `<a href>` links, plus home/about and language links.

It must not fetch, start WebGL/Three.js, access `window`/`localStorage`, or
request microphone/camera permissions. Do not add hidden SEO text. Users and
crawlers see the same content.

### 6.3 Prerender script (`scripts/prerender.mjs`)

Runs from the frontend root after both builds:

1. Read `dist/index.html` as the template.
2. For each path in `routes`: create a JSDOM from the template, call
   `updateHead(doc, page(...), { preview })`, set `#root` to
   `render(page)`, write `dist/<path>.html` (root → `dist/index.html`).
3. Optional private launchers: render with `privateView = true` (noindex,
   canonical to the public page, no crawlable body).
4. Write `dist/404.html` from the missing page (host must serve it with HTTP 404).
5. Write `dist/sitemap.xml` from the same `routes` array (see §8).
6. Generate 1200x630 JPEG share cards in `dist/images/og/` with `sharp` (see §9).

Why JSDOM: the same `updateHead()` runs in tests, browser and prerender, so
metadata cannot drift between environments.

### 6.4 Hydration (`src/main.tsx`)

```tsx
const interactive = <StrictMode>{/* providers + existing <App /> */}</StrictMode>;

function Bootstrap() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const { language, slug } = route(location.pathname);
  return ready ? interactive : <PublicShell p={page(language, slug)} />;
}

if (container.hasChildNodes()) hydrateRoot(container, <Bootstrap />);
else createRoot(container).render(interactive);
```

- First client render equals prerendered HTML → no hydration mismatch.
- Browser-only features mount only after hydration (effect sets `ready`).
- The live app calls `useSeoHead(pathname)` (or `updateHead` in an effect) so
  metadata follows pushState navigation, back/forward and language switches.
  Back/forward must update metadata; language switches must navigate to the
  localized URL so the URL stays authoritative.
- Heavy features stay lazy (`React.lazy`, dynamic imports): 360°/WebXR scene,
  chat drawer, voice, noncritical images. Never preload every panorama/image on
  the homepage. Dispose Three.js textures/resources on unmount.
- No AI/API calls, camera/mic permissions, storage reads or private data during
  prerender.
- 404: unknown public routes must render a not-found state and return a real
  HTTP 404 via the host; never a soft-404 indexable page.

---

## 7. Step 5 — Routing, locales and hreflang

- Indexable URLs are real paths, never hash routes. Direct load and refresh
  must work for every route.
- One URL scheme per locale; never index both `/` and `/en/` for the same
  content.
- Language switching preserves the current slug (`/fr/rabat` → `/ar/rabat`).
- `route(path)` lives in `pages.ts` and is shared by prerender, bootstrap,
  `useSeoHead`, tests and validation.
- Supported HTML codes: for the reference `en`, `fr`, `ar`, `ary` (Darija).
  Only codes Google documents for hreflang are emitted as alternates
  (ISO 639-1: `en`, `fr`, `ar` here); `ary` remains valid HTML `lang`, has
  `dir="rtl"`, and stays crawlable via links/sitemap, but gets no hreflang
  links and appears only if it has real published pages. Verify current Google
  guidance before adding exotic codes.
- `x-default` points at the default locale URL for the same slug.
- Don't redirect crawlers by IP/language; keep all localized versions reachable.
- Don't emit indexable localized pages for locales that are not actually
  translated.

---

## 8. Step 6 — Sitemap and robots

Generated by `prerender.mjs` from `routes`:

- Home + localized homes, all published entries per published locale, other
  real public pages.
- Exclude: API routes, admin/auth, chat sessions, search/filter combinations,
  redirects, 404, noindex pages, private launchers, duplicates, noncanonical
  URLs. Empty in preview builds.
- Absolute HTTPS URLs, XML-escaped, valid sitemap namespace, no duplicates.
- `lastmod` only from a genuine modification date — never "today" for all.
- Never hardcode the list a second time; never hand-edit `dist/sitemap.xml`.

---

## 9. Step 7 — Open Graph and social cards

- 1200x630 JPEG per indexable page group (home + each entry), written to
  `dist/images/og/`; `page().image` points at those exact paths.
- Compose existing real artwork (scene/hero, portrait, logo) on a brand
  background with `sharp`; do not upscale low-res assets; skip missing optional
  artwork with a plain brand card so links never 404.
- Meta: `og:image`, `og:image:width=1200`, `og:image:height=630`,
  `og:image:type=image/jpeg`, `og:image:alt`, absolute `og:image:secure_url`,
  `twitter:image`, `twitter:image:alt`, `twitter:card=summary_large_image`.
- Share images are public assets; verify they return 200 in production.
- If you cannot generate real artwork, keep a valid existing image and document
  the remaining work.

---

## 10. Step 8 — Automated validation (`npm run seo:check`)

`scripts/check.mjs` parses generated HTML/XML and fails on critical issues:

- sitemap: namespace, count equals routes, unique, absolute production URLs;
- `dist/robots.txt` references the production sitemap;
- for every route: file exists, no unresolved `__PLACEHOLDER__`;
- unique title + description matching `page()`; canonical equals `p.url`;
- `<html lang>`/`dir` match the locale; one primary `<h1>` matching `page().h1`;
- exactly one `meta[name=robots]` equal to production directive; no
  `meta keywords` / duplicate `googlebot`; no duplicate managed metadata;
- all `og:*` / `twitter:*` fields present; image URLs match `page().image`;
- hreflang count and URLs match the computed alternates (reciprocal + self +
  `x-default`, none for non-hreflang locales);
- visible shell paragraph present; directory has crawlable links to entries;
- every internal `<a>` resolves to a generated file and has text;
- every `<img>` has alt, existing file, existing `srcset` candidates;
- share image file exists and is 1200x630 JPEG;
- JSON-LD parses; graph has expected types for the page kind, unique `@id`s,
  and a node with the page URL and language.

Warnings: title/description length review, optional metadata. Exit non-zero
only on errors.

Also verify manually / with Playwright e2e:

- page source with JS disabled shows real content;
- refresh and direct load for every route type;
- language switch, back/forward, reload — canonical, hreflang, `<html lang/dir>`
  all update;
- 404 returns HTTP 404;
- homepage does not download heavy scene assets before interaction;
- browser console clean.

---

## 11. Step 9 — Deployment

Reference (Vercel, `templates/vercel.json`):

- `cleanUrls: true`, `trailingSlash: false` → `fr/rabat.html` served at `/fr/rabat`.
- No universal SPA rewrite; prerendered files take priority; `404.html` is used
  for unknown paths with HTTP 404.
- Hashed assets get `Cache-Control: public, max-age=31536000, immutable`; HTML
  is not long-cached.
- Preview environment (`VERCEL_ENV=preview` or `SEO_PREVIEW=1`) is `noindex`
  and ships an empty sitemap. Validate only production builds.
- Other hosts: use equivalent clean-URL/static serving so generated files are
  served before SPA fallback, and make missing routes return 404 (Netlify
  `_redirects`/`netlify.toml`, nginx `try_files` with `=404`, Cloudflare Pages
  `_redirects`). Never rewrite everything to `/index.html`.

Environment variables: never expose private keys or tokens in client code;
only public config belongs in `VITE_*`. Build output is generated — never edit
`dist/` by hand; rebuild when content/data changes.

---

## 12. Step 10 — QA and post-deploy checks

Commands (from the frontend root, using the project's package manager):

```sh
npm ci
npm run typecheck
npm run lint
npm test          # if the project has unit tests
npm run build
npm run seo:check
npm run preview   # then test with a browser / curl
```

Post-deploy:

1. `https://<domain>/robots.txt` and `https://<domain>/sitemap.xml`: HTTP 200,
   production URLs, no preview directives.
2. Direct-load `/`, localized home, a translated entry, an about page, a
   nonexistent path (404), and a private launcher if present (noindex, canonical).
3. [Google Search Console](https://search.google.com/search-console): add the
   domain property, verify via DNS TXT, submit the sitemap, use URL Inspection
   and Test Live URL for representative pages; compare declared vs selected
   canonical and indexing status; review Pages and Performance after recrawling.
4. [Schema.org Validator](https://validator.schema.org/) and
   [Rich Results Test](https://search.google.com/test/rich-results) on home and
   entry pages. Local graph checks do not establish Google eligibility.
5. [PageSpeed Insights](https://pagespeed.web.dev/) and Search Console Core Web
   Vitals. Targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 — these are targets;
   only field data can confirm them. Local lab numbers are not field metrics.
6. Check social share previews and that `og:image` URLs return 200 with the
   right dimensions/type.
7. For heavy/interactive features (WebGL, VR, mic, chat), verify separately
   that no 8K assets load before entering the experience, permissions are only
   requested on user action, and report anything requiring real hardware or
   credentials as unverified.

---

## 13. Porting to another React project

Checklist for the implementing agent:

1. Copy `templates/` files into the project (`src/seo/`, `scripts/`,
   `public/robots.txt`, update `index.html`, `main.tsx`, `vite.config.ts`,
   `package.json` scripts). Install `jsdom` and `sharp` as devDependencies with
   the project's package manager.
2. Fill the placeholders table (§2): brand, production domain, publisher,
   default locale, locales, home/about copy, hreflang-valid locales.
3. Decide the URL scheme and keep `href()`/`route()` as the only URL builder.
4. Wire `entries` to the project's real data source (import or build-time
   injection); never keep two lists.
5. Rewrite `entries`/`landmarks` metadata with real, unique, factual copy in
   every locale. Only claim translations that exist.
6. Adapt `PublicShell` (`Guide.tsx`) to the project's real deterministic
   content, keeping one `<h1>`, visible copy, hero image (if any) and a
   crawlable `<nav>` directory to every entry.
7. Adapt `schema()`/`head.ts` entity types to the project's domain; keep stable
   `@id`s and `<` escaping.
8. Adapt `main.tsx`: keep existing providers around `<App />`; hydrate the
   shell first, mount interactive app after hydration; add `useSeoHead(pathname)`
   in the app root; ensure language switching navigates to localized URLs and
   history navigation updates metadata.
9. Update `prerender.mjs` for the project's launchers/private views if any;
   point OG card artwork at real files; keep the sitemap derived from `routes`.
10. Update `check.mjs` expected schema types and directory link thresholds to
    match the project.
11. Verify: typecheck, lint, tests, build, `seo:check`, preview + direct URL
    checks, JS-disabled page source, back/forward, language switch, 404, no
    preview indexing.
12. Document project specifics in `docs/SEO.md` (identity, routes, locales,
    how to add an entry/language, how to update copy, known limitations).

**If the project uses Next.js / Remix / Astro:** prefer the framework's
built-in metadata and SSG/SSR instead of the Node prerender script, but keep
the same method: one typed page model, one URL/canonical/hreflang/sitemap
source, deterministic HTML, factual JSON-LD, noindex previews, validation.

**Common stack variations:**

- React Router / TanStack Router: derive `pathname` from the router location
  for `useSeoHead`, and make internal links use the router's `<Link>` while
  still rendering real `href`s in the shell (plain `<a>` is fine for the
  prerendered shell before hydration).
- Existing i18n: map the project's locale type to `Language`/`code`; reuse its
  RTL helper; keep all four dictionary entries in sync.
- No `about` page: remove `"about"` from `routes`, the `page()` branch, the
  `Directory` link, and the `AboutPage` branches in `head.ts` / `check.mjs`.
- Multiple static page types: extend `kind` and the matching branches; keep
  title/description/schema/check aligned through `kind`.

---

## 14. Anti-patterns

- `<meta name="keywords">` or hidden keyword-stuffed text.
- Client-only `document.title` with no prerendered HTML on public pages.
- Duplicate canonical/title/meta tags left behind after navigation.
- Hreflang locales pointing to untranslated/identical pages or invalid codes.
- Duplicated route lists between router, sitemap and prerender.
- Indexing preview/dev deployments or shipping an empty sitemap.
- Fake ratings, reviews, coordinates, opening hours, awards, or traffic numbers.
- Preloading every 8K/VR asset on first paint.
- Hardcoding today's date as `lastmod`.
- Claiming rankings or rich results because schema was added.
- Editing `dist/` output by hand instead of fixing the generator.
