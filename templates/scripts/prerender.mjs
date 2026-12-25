import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { JSDOM } from "jsdom";
import sharp from "sharp";

import {
  entries,
  page,
  render,
  route,
  routes,
  site,
  updateHead,
} from "../node_modules/.cache/seo-ssg/static.js";

// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - run from the frontend root AFTER:
//   1. vite build (client, produces dist/index.html)
//   2. vite build --ssr src/seo/static.tsx --outDir node_modules/.cache/seo-ssg
//
// Writes: prerendered HTML for every public route, dist/404.html,
// dist/sitemap.xml and 1200x630 JPEG share cards under dist/images/og/.
// Never edit files in dist/ by hand; rebuild instead.
// ---------------------------------------------------------------------------

// Preview builds (or explicit SEO_PREVIEW=1) are always noindex and ship an
// empty sitemap. Adjust to the platform's preview variable if different.
const preview =
  process.env.SEO_PREVIEW === "1" ||
  process.env.VERCEL_ENV === "preview" ||
  process.env.CONTEXT === "deploy-preview";

const template = readFileSync("dist/index.html", "utf8");
const defaultLanguage = route("/").language;

// 1200x630 social cards. Point these at real artwork or replace this block
// with pre-made cards. A plain brand card is always produced so every
// referenced og:image path exists; missing optional artwork never fails.
const OG = {
  background: "#FBF3E4",
  logo: "public/logo/logo.png", // null if the project has no logo file
  portrait: (slug) => `public/characters/${slug}.webp`, // null if none
};

function outFile(path) {
  return `dist${path === "/" ? "/index" : path}.html`;
}

function save(path, p, privateView = false) {
  const dom = new JSDOM(template);
  const doc = dom.window.document;
  updateHead(doc, p, { preview, privateView });
  const root = doc.getElementById("root");
  if (!root) throw new Error("dist/index.html is missing #root");
  root.innerHTML = privateView ? "" : render(p);
  const file = outFile(path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, dom.serialize());
  dom.window.close();
}

// 1. Every public, indexable route.
for (const path of routes) {
  const { language: l, slug } = route(path);
  save(path, page(l, slug));
}

// 2. TODO(kit): private (noindex) launcher URLs, if the app has any. Render
// them with privateView = true so they get noindex + canonical to the public
// page and no crawlable body. Map each launcher to the page it represents:
//
//   const launchers = entries.flatMap((entry) =>
//     languages.map((l) => ({
//       path: href(l, "experience/" + entry.slug),
//       target: entry.slug,
//     })),
//   );
//   for (const { path, target } of launchers) {
//     const { language } = route(path);
//     save(path, page(language, target), true);
//   }

// 3. 404 page. The host must serve this file with an HTTP 404 status.
save("/404", page(defaultLanguage, "__404__"), true);

// 4. Sitemap generated from the same `routes` list (never a second hand list).
const escapeXml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const urls = routes
  .map((path) => `  <url><loc>${escapeXml(site.origin + path)}</loc></url>`)
  .join("\n");

writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    preview ? "" : urls
  }\n</urlset>\n`,
);

// 5. Share cards (see OG above). Paths must match page().image.
const cards = [{ slug: "home" }, ...entries.map((entry) => ({ slug: entry.slug, entry }))];

function inPublic(urlPath) {
  if (!urlPath) return null;
  const rel = urlPath.replace(/^\/+/, "");
  return existsSync(`public/${rel}`) ? `public/${rel}` : null;
}

mkdirSync("dist/images/og", { recursive: true });
for (const card of cards) {
  const layers = [];

  const scenePath = inPublic(card.entry?.image?.src);
  if (scenePath) {
    layers.push({
      input: await sharp(scenePath)
        .resize(800, 630, { fit: "cover" })
        .png()
        .toBuffer(),
      left: 400,
      top: 0,
    });
  }

  const portraitPath = OG.portrait ? inPublic(OG.portrait(card.slug)) : null;
  if (portraitPath) {
    layers.push({
      input: await sharp(portraitPath)
        .resize(420, 590, { fit: "inside", withoutEnlargement: true })
        .png()
        .toBuffer(),
      left: 736,
      top: 40,
    });
  }

  const logoPath = OG.logo ? inPublic(OG.logo) : null;
  if (logoPath) {
    layers.push({
      input: await sharp(logoPath)
        .resize(380, 150, { fit: "inside", withoutEnlargement: true })
        .png()
        .toBuffer(),
      left: 44,
      top: 44,
    });
  }

  const base = sharp({
    create: { width: 1200, height: 630, channels: 3, background: OG.background },
  });
  await (layers.length ? base.composite(layers) : base)
    .jpeg({ quality: 85 })
    .toFile(`dist/images/og/${card.slug}.jpg`);
}

console.log(
  `Prerendered ${routes.length} pages, ${cards.length} share cards, sitemap=${preview ? "empty (preview)" : routes.length + " URLs"}`,
);
