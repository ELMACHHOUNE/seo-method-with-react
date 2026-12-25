import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import sharp from "sharp";

import {
  code,
  defaultHreflang,
  entries,
  hreflangLocales,
  href,
  page,
  route,
  routes,
  site,
} from "../node_modules/.cache/seo-ssg/static.js";

// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - validates a PRODUCTION build (npm run build) in dist/.
// Critical problems set a non-zero exit code; optional/length issues are
// warnings only. Run after the build cache exists. Not for preview builds.
// ---------------------------------------------------------------------------

const errors = [];
const warnings = [];
const titles = new Set();
const descriptions = new Set();

const read = (file) => readFileSync("dist/" + file, "utf8");
const outFile = (path) => `dist${path === "/" ? "/index" : path}.html`;

let sitemap;
try {
  sitemap = new JSDOM(read("sitemap.xml"), { contentType: "application/xml" }).window.document;
} catch (error) {
  console.error(`Cannot parse dist/sitemap.xml: ${error.message}`);
  process.exit(1);
}
const urls = Array.from(sitemap.querySelectorAll("urlset > url > loc"), (el) => el.textContent);

if (
  sitemap.documentElement.namespaceURI !== "http://www.sitemaps.org/schemas/sitemap/0.9" ||
  urls.length !== routes.length ||
  new Set(urls).size !== routes.length ||
  urls.some((url) => !url.startsWith(site.origin + "/"))
)
  errors.push("Invalid sitemap: wrong namespace, duplicates, or unexpected URLs");

if (!existsSync("dist/robots.txt")) errors.push("Missing dist/robots.txt");
else if (!read("robots.txt").includes(`Sitemap: ${site.origin}/sitemap.xml`))
  errors.push("robots.txt does not reference the production sitemap");

for (const path of routes) {
  const { language: l, slug } = route(path);
  const p = page(l, slug);
  const file = outFile(path);
  if (!existsSync(file)) {
    errors.push(`${path}: missing generated HTML (${file})`);
    continue;
  }

  const html = readFileSync(file, "utf8");
  if (/__[A-Z][A-Z0-9_]*__/.test(html)) errors.push(`${path}: unresolved template placeholder`);

  const dom = new JSDOM(html, { url: p.url });
  const doc = dom.window.document;
  const all = (selector) => [...doc.querySelectorAll(selector)];
  const check = (ok, label) => {
    if (!ok) errors.push(`${path}: ${label}`);
  };
  function one(selector) {
    const nodes = all(selector);
    check(nodes.length === 1, `expected exactly one ${selector}`);
    return nodes[0];
  }

  check(urls.includes(p.url), "missing from sitemap");
  check(doc.documentElement.lang === code(l) && doc.documentElement.dir === p.dir, "language/direction");

  const title = one("title")?.textContent;
  check(!!title && title === p.title && !titles.has(title), "title");
  titles.add(title);
  if (title && title.length > 65) warnings.push(`${path}: review title length (${title.length})`);

  const description = one('meta[name="description"]')?.content;
  check(!!description && description === p.description && !descriptions.has(description), "description");
  descriptions.add(description);
  if (description && description.length > 165)
    warnings.push(`${path}: review description length (${description.length})`);

  check(one('link[rel="canonical"]')?.getAttribute("href") === p.url, "canonical");

  check(
    one('meta[name="robots"]')?.content === site.robots &&
      !all('meta[name="keywords" i],meta[name="googlebot" i]').length,
    "indexing directives (unexpected noindex or obsolete meta)",
  );

  const metaKeys = all("meta[name],meta[property]").map(
    (meta) => (meta.name || meta.getAttribute("property")) + (meta.getAttribute("media") || ""),
  );
  check(new Set(metaKeys).size === metaKeys.length, "duplicate metadata");

  for (const key of [
    "og:title",
    "og:description",
    "og:url",
    "og:image",
    "og:image:alt",
    "twitter:title",
    "twitter:description",
    "twitter:card",
    "twitter:image",
    "twitter:image:alt",
  ]) {
    const value = one(`meta[name="${key}"],meta[property="${key}"]`)?.content;
    check(
      !!value &&
        (key === "twitter:card"
          ? value === "summary_large_image"
          : !key.endsWith(":image") || value === p.image),
      key,
    );
  }

  const alternates = hreflangLocales.includes(l)
    ? [
        ...hreflangLocales.map((lang) => [code(lang), href(lang, slug)]),
        ["x-default", href(defaultHreflang, slug)],
      ]
    : [];
  check(all("link[hreflang]").length === alternates.length, "alternate count");
  for (const [lang, target] of alternates) {
    check(
      routes.includes(target) &&
        one(`link[rel="alternate"][hreflang="${lang}"]`)?.getAttribute("href") ===
          site.origin + target,
      `alternate ${lang}`,
    );
  }

  check(one("h1")?.textContent.trim() === p.h1, "primary heading");
  check(!!doc.querySelector("main p")?.textContent.trim(), "visible shell copy");
  check(all("nav a").length >= entries.length + 1, "crawlable directory links");

  for (const a of all("a")) {
    const target = new URL(a.getAttribute("href") ?? "", p.url);
    check(
      target.origin === site.origin &&
        existsSync(outFile(target.pathname)) &&
        a.textContent.trim().length > 0,
      `internal link ${a.getAttribute("href")}`,
    );
  }

  for (const img of all("img")) {
    check(!!img.alt, "image alt text");
    const src = new URL(img.getAttribute("src") ?? "", p.url);
    check(src.origin === site.origin && existsSync("dist" + src.pathname), `image ${img.src}`);
    for (const candidate of (img.getAttribute("srcset") ?? "").split(",").filter(Boolean)) {
      const pathname = candidate.trim().split(/\s+/)[0];
      check(existsSync("dist" + pathname), `srcset ${pathname}`);
    }
  }

  try {
    const image = await sharp("dist" + new URL(p.image).pathname).metadata();
    check(
      image.format === "jpeg" && image.width === 1200 && image.height === 630,
      "share image must exist as 1200x630 JPEG",
    );
  } catch (error) {
    check(false, `share image: ${error.message}`);
  }

  try {
    const graph = JSON.parse(one('script[type="application/ld+json"]').textContent);
    const types =
      p.kind === "entry"
        ? ["WebPage", "BreadcrumbList", "TouristDestination"]
        : p.kind === "home"
          ? ["WebSite", "WebPage", "WebApplication", "Organization"]
          : p.kind === "about"
            ? ["AboutPage"]
            : ["WebPage"];
    const nodes = graph["@graph"];
    check(
      graph["@context"] === "https://schema.org" &&
        Array.isArray(nodes) &&
        types.every((type) => nodes.some((node) => node["@type"] === type)) &&
        new Set(nodes.map((node) => node["@id"])).size === nodes.length &&
        nodes.some((node) => node.url === p.url && node.inLanguage === code(l)),
      "JSON-LD graph",
    );
  } catch (error) {
    check(false, `JSON-LD: ${error.message}`);
  }

  dom.window.close();
}

console.warn("Warnings:", warnings);
console.log(`${routes.length} pages, ${urls.length} sitemap URLs, ${errors.length} errors`);
if (errors.length) {
  console.error(errors);
  process.exitCode = 1;
}
