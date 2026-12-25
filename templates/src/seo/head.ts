import { code, defaultHreflang, hreflangLocales, href, site, type Page } from "./pages";

// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - writes all managed head tags through DOM APIs so the same
// function works in the browser, in tests (jsdom) and in the Node prerender.
// Never build head tags with innerHTML / string concatenation.
// ---------------------------------------------------------------------------

declare const __PREVIEW__: boolean;
const buildPreview = typeof __PREVIEW__ !== "undefined" && __PREVIEW__;

// TODO(kit): Open Graph locale for every language (language_TERRITORY).
const OG_LOCALE: Record<Page["l"], string> = { en: "en_US", fr: "fr_FR", ar: "ar_AR" };

export type HeadOptions = {
  preview?: boolean;
  privateView?: boolean;
};

// TODO(kit): adapt Schema.org entity types to the project's domain.
// This example assumes a places/destinations catalog. Keep @id values stable,
// reference real URLs/assets and never add ratings, reviews, prices or hours
// that are not visible on the page.
function schema(p: Page) {
  const { url, l, title, description, entry, name, image, kind } = p;
  const publisher = { "@id": site.company + "#organization" };
  const website = { "@id": site.origin + "/#website" };
  const entity = { "@id": url + "#entity" };
  const breadcrumb = { "@id": url + "#breadcrumb" };
  const brand = { name: site.brand, url: site.origin + "/", publisher };

  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", ...publisher, name: site.publisher, url: site.company },
      { "@type": "WebSite", ...website, ...brand },
      {
        "@type": kind === "about" ? "AboutPage" : "WebPage",
        "@id": url + "#page",
        url,
        name: title,
        description,
        inLanguage: code(l),
        image,
        isPartOf: website,
        publisher,
        ...(entry ? { mainEntity: entity, breadcrumb } : {}),
      },
      ...(kind === "home"
        ? [
            {
              "@type": "WebApplication",
              "@id": site.origin + "/#webapp",
              ...brand,
              applicationCategory: "WebApplication",
              operatingSystem: "Web",
              description,
              image,
              inLanguage: hreflangLocales.map(code),
            },
          ]
        : []),
      ...(entry
        ? [
            {
              // TODO(kit): use the right type for this project (Place, Product, Article, ...).
              "@type": "TouristDestination",
              ...entity,
              name,
              url,
              image,
              description,
            },
            {
              "@type": "BreadcrumbList",
              ...breadcrumb,
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: site.brand,
                  item: site.origin + href(l),
                },
                { "@type": "ListItem", position: 2, name, item: url },
              ],
            },
          ]
        : []),
    ],
  };
}

export function updateHead(doc: Document, p: Page, opts: HeadOptions = {}) {
  const preview = opts.preview ?? buildPreview;
  const privateView = opts.privateView ?? false;
  const { title, description, url, image, alt, l, slug } = p;
  const head = doc.head;

  doc.documentElement.lang = code(l);
  doc.documentElement.dir = p.dir;

  // Remove every tag this function manages before writing new ones so route
  // or language changes can never leave duplicate metadata behind.
  head
    .querySelectorAll(
      'title,meta[name="description"],meta[name="robots"],meta[property^="og:"],meta[name^="twitter:"],link[rel="canonical"],link[hreflang],script[type="application/ld+json"]',
    )
    .forEach((el) => el.remove());

  doc.title = title;

  function add(tag: string, attrs: Record<string, string>) {
    const el = doc.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    head.append(el);
    return el;
  }

  const shared = { title, description, image, "image:alt": alt };
  const og = {
    ...shared,
    type: "website",
    site_name: site.brand,
    url,
    locale: OG_LOCALE[l],
    "image:width": "1200",
    "image:height": "630",
    "image:type": "image/jpeg",
    "image:secure_url": image,
  };
  for (const [key, content] of Object.entries(og))
    add("meta", { property: "og:" + key, content });
  for (const [key, content] of Object.entries({ ...shared, card: "summary_large_image" }))
    add("meta", { name: "twitter:" + key, content });
  add("meta", { name: "description", content: description });
  add("meta", {
    name: "robots",
    content: preview || p.missing || privateView ? "noindex, follow" : site.robots,
  });

  if (p.missing) return;
  add("link", { rel: "canonical", href: url });
  if (privateView) return;

  // Emit alternates only when the current page's locale is itself a valid
  // hreflang target, and only for locales with real published pages.
  if (hreflangLocales.includes(l)) {
    for (const lang of hreflangLocales)
      add("link", {
        rel: "alternate",
        hreflang: code(lang),
        href: site.origin + href(lang, slug),
      });
    add("link", {
      rel: "alternate",
      hreflang: "x-default",
      href: site.origin + href(defaultHreflang, slug),
    });
  }

  // Escaping "<" prevents a </script> break-out when serialized into HTML.
  add("script", { type: "application/ld+json" }).textContent = JSON.stringify(schema(p)).replaceAll(
    "<",
    "\\u003c",
  );
}
