# SEO Method Kit for React Projects

A portable folder you can drop into any React project. It contains the full
SEO method (prerendered public HTML, head management, structured data,
hreflang, sitemap, share cards, validation) as templates plus a ready-to-send
AI agent prompt.

- Repository: https://github.com/ELMACHHOUNE/seo-method-with-react
- License: MIT — see [`LICENSE`](./LICENSE)

## Contents

| File | Purpose |
| --- | --- |
| `AI_AGENT_PROMPT.md` | Copy-paste prompt to make an AI coding agent apply the method to a project |
| `METHOD.md` | Complete explanation of the method, rules, checklists and porting steps |
| `LICENSE` | MIT license |
| `templates/index.html` | Static fallback for `/` with managed metadata |
| `templates/package.scripts.json` | `build`, `seo:check`, `preview` scripts to merge into `package.json` |
| `templates/vercel.json` | Optional clean-URL/caching config for Vercel |
| `templates/vite.config.snippet.ts` | Preview define, preview MPA mode, SSR `copyPublicDir` |
| `templates/public/robots.txt` | Robots file pointing to the production sitemap |
| `templates/src/main.tsx` | Hydrate prerendered shell, then mount the interactive app |
| `templates/src/seo/pages.ts` | Site config + typed `page()` + `routes` (single source of truth) |
| `templates/src/seo/head.ts` | DOM-based head writer: titles, OG/Twitter, canonical, hreflang, JSON-LD |
| `templates/src/seo/Guide.tsx` | Deterministic, crawlable `PublicShell` + directory |
| `templates/src/seo/static.tsx` | Vite SSR entry exporting `render()` and page helpers |
| `templates/src/seo/useSeoHead.ts` | Client-side head sync hook for route/language changes |
| `templates/src/seo/keywords.example.ts` | Editorial-only keyword seed pattern (never bundled) |
| `templates/scripts/prerender.mjs` | Writes dot-html for every public route, `404.html`, `sitemap.xml`, OG cards |
| `templates/scripts/check.mjs` | Fails on critical SEO errors in the production build |

## How to use in any React project

1. **Copy this whole folder** into the root of the target React project
   (`<project>/seo-method-kit/`).
2. **Send `AI_AGENT_PROMPT.md`** to your AI coding agent (the prompt already
   points to `seo-method-kit/METHOD.md` and `seo-method-kit/templates/`).
   Optionally fill in the small config block at the top of the prompt; anything
   left blank the agent infers from the repository or asks you about.
3. Or do it manually: follow `METHOD.md` and copy `templates/` files to their
   matching paths, replacing every `__PLACEHOLDER__` and `TODO(kit)` marker.
4. Run the verification sequence:

```sh
npm install -D jsdom sharp     # or pnpm/yarn equivalent, if not already present
npm run typecheck
npm run lint
npm run build
npm run seo:check
npm run preview
```

## Requirements / assumptions

- React 18 or 19 + TypeScript + Vite (the templates use `react-dom/server`,
  `hydrateRoot` and a second Vite SSR build).
- Routes are real paths (history API or router), not hash routes.
- A production domain and real metadata values exist (or are provided to the
  agent).
- `jsdom` and `sharp` are devDependencies only.

If the target project uses Next.js, Remix or Astro, skip the Vite prerender
script and use the framework's metadata/SSG features with the same principles
(see `METHOD.md` §13).

## Notes

- `templates/` files are **templates**: they intentionally contain placeholders
  and `TODO(kit)` markers. `check.mjs` fails if any `__PLACEHOLDER__` survives
  into the production output.
- Never copy keyword seeds into HTML or client code; they are editorial
  guidance only.
- Never invent ratings, reviews, prices, addresses, hours, coordinates or search
  volumes to fill metadata or schema.
- Test preview and development builds are always `noindex`; validate only
  production builds.
- After applying the method to a project, keep the project-specific guide in
  `docs/SEO.md` (routes, locales, copy maintenance, limitations).

See `METHOD.md` for the full rules, verification steps and post-deploy checks.

## License

MIT © 2026 ELMACHHOUNE. See [`LICENSE`](./LICENSE).
