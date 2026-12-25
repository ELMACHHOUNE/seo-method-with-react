import type { Language } from "@/types";
import { isRtl } from "@/i18n/strings";

// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - single source of truth for site identity, routes,
// metadata, canonical/hreflang URLs and sitemap URLs.
// Replace every __PLACEHOLDER__ and every TODO(kit).
// Adjust the two imports above to match the target project's types / i18n.
// The example uses en / fr / ar; add or remove locales consistently below.
// ---------------------------------------------------------------------------

export const site = {
  brand: "__BRAND__",
  origin: "https://__DOMAIN__",
  publisher: "__PUBLISHER__",
  company: "https://__PUBLISHER_DOMAIN__/",
  defaultLanguage: "en" as Language,
  robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  image: "/images/og/home.jpg",
};

export const languages: Language[] = ["en", "fr", "ar"];

// TODO(kit): map each locale to its HTML/BCP 47 code.
const ISO: Record<Language, string> = { en: "en", fr: "fr", ar: "ar" };
export const code = (l: Language) => ISO[l];

// Only valid Google hreflang codes go into alternates. A locale can still be
// valid for HTML lang (and stay crawlable through links/sitemap) while being
// excluded here, e.g. a dialect such as Moroccan Darija ("ary").
export const hreflangLocales = languages.filter((l) => /^[a-z]{2}(-[A-Z]{2})?$/.test(code(l)));
export const defaultHreflang = hreflangLocales.includes(site.defaultLanguage)
  ? site.defaultLanguage
  : hreflangLocales[0]!;

// URL scheme: default locale unprefixed, other locales prefixed.
// If the project already prefixes every locale (e.g. /en/...), change this once
// and keep canonical, hreflang, sitemap and internal links derived from it.
export const href = (l: Language, slug = "") =>
  "/" + [l === site.defaultLanguage ? "" : code(l), slug].filter(Boolean).join("/");

export function route(path: string) {
  const parts = path.replace(/^\/|\/$/g, "").split("/");
  const prefix = languages.find((l) => l !== site.defaultLanguage && code(l) === parts[0]);
  if (prefix) parts.shift();
  return { language: prefix ?? site.defaultLanguage, slug: parts.join("/") };
}

export type Entry = {
  slug: string;
  names: Record<Language, string>;
  tagline: Record<Language, string>;
  image?: { src: string; srcSet?: string; sizes?: string; width: number; height: number };
};

// TODO(kit): replace with the project's real public entries.
// Prefer a single data source (imported JSON or build-time injection such as a
// Vite `define`); never keep a second hand-written list in sync manually.
export const entries: Entry[] = [];

// TODO(kit): one accurate, real landmark/feature per entry and locale.
// Leave empty if the content does not have one; never invent facts.
export const landmarks: Partial<Record<string, Record<Language, string>>> = {};

// TODO(kit): move these labels into the project's i18n dictionary.
export const ui: Record<
  Language,
  { home: string; about: string; directory: string; notFound: string }
> = {
  en: { home: "Home", about: "About", directory: "All destinations", notFound: "Page not found" },
  fr: {
    home: "Accueil",
    about: "À propos",
    directory: "Toutes les destinations",
    notFound: "Page introuvable",
  },
  ar: {
    home: "الرئيسية",
    about: "عن الموقع",
    directory: "كل الوجهات",
    notFound: "الصفحة غير موجودة",
  },
};

// TODO(kit): native names shown in the language switcher.
export const languageNames: Record<Language, string> = {
  en: "English",
  fr: "Français",
  ar: "العربية",
};

type Copy = { title: string; description: string; h1: string };

// TODO(kit): real, unique home metadata for every language.
// The default-language values must match the sources in index.html.
const home: Record<Language, Copy> = {
  en: {
    title: "__HOME_TITLE__",
    description: "__HOME_DESCRIPTION__",
    h1: "__HOME_H1__",
  },
  fr: {
    title: "__HOME_TITLE_FR__",
    description: "__HOME_DESCRIPTION_FR__",
    h1: "__HOME_H1_FR__",
  },
  ar: {
    title: "__HOME_TITLE_AR__",
    description: "__HOME_DESCRIPTION_AR__",
    h1: "__HOME_H1_AR__",
  },
};

// TODO(kit): real about-page metadata for every language.
// If the project has no About page, remove "about" from `routes`, `page()` and the
// shell's Directory, and remove the AboutPage branches in head.ts/check.mjs.
const about: Record<Language, Copy> = {
  en: {
    title: "__ABOUT_TITLE__",
    description: "__ABOUT_DESCRIPTION__",
    h1: "__ABOUT_TITLE__",
  },
  fr: {
    title: "__ABOUT_TITLE_FR__",
    description: "__ABOUT_DESCRIPTION_FR__",
    h1: "__ABOUT_TITLE_FR__",
  },
  ar: {
    title: "__ABOUT_TITLE_AR__",
    description: "__ABOUT_DESCRIPTION_AR__",
    h1: "__ABOUT_TITLE_AR__",
  },
};

// TODO(kit): title/H1 pattern and intro sentence for entry pages.
// Every title and description on the site must be unique.
const entryTitle: Record<Language, (name: string) => string> = {
  en: (name) => `${name}: Guide & Highlights`,
  fr: (name) => `${name} : guide et incontournables`,
  ar: (name) => `${name}: دليل وأبرز المعالم`,
};

const entryLead: Record<Language, (name: string, landmark: string) => string> = {
  en: (name, landmark) =>
    landmark
      ? `Discover ${landmark} and what to see in ${name}.`
      : `Discover what to see and do in ${name}.`,
  fr: (name, landmark) =>
    landmark
      ? `Découvrez ${landmark} et que voir à ${name}.`
      : `Découvrez que voir et faire à ${name}.`,
  ar: (name, landmark) =>
    landmark
      ? `تعرّف على ${landmark} وأبرز ما يمكن رؤيته في ${name}.`
      : `تعرّف على أبرز ما يمكن رؤيته وفعله في ${name}.`,
};

function ensureSentence(value: string) {
  const text = value.trim();
  return /[.!?؟…]$/.test(text) ? text : `${text}.`;
}

export function page(l: Language, slug: string) {
  const entry = entries.find((e) => e.slug === slug);
  const missing = !!slug && !entry && slug !== "about";
  const name = entry?.names[l] ?? "";
  const landmark = entry ? (landmarks[entry.slug]?.[l] ?? "") : "";
  const kind = entry ? "entry" : !slug ? "home" : missing ? "missing" : "about";

  const copy: Copy = entry
    ? {
        title: entryTitle[l](name),
        description: `${ensureSentence(entry.tagline[l])} ${entryLead[l](name, landmark)}`,
        h1: entryTitle[l](name),
      }
    : !slug
      ? home[l]
      : missing
        ? { title: `404 · ${ui[l].notFound}`, description: ui[l].notFound, h1: ui[l].notFound }
        : about[l];

  const url = site.origin + href(l, slug);
  const image = site.origin + (entry ? `/images/og/${entry.slug}.jpg` : site.image);
  const alt = entry ? `${site.brand} — ${entry.names[l]}` : `${site.brand} — ${copy.title}`;

  return {
    l,
    slug,
    kind,
    entry,
    name,
    landmark,
    missing,
    url,
    image,
    alt,
    title: `${copy.title} | ${site.brand}`,
    description: copy.description,
    h1: copy.h1,
    dir: isRtl(l) ? ("rtl" as const) : ("ltr" as const),
  };
}

export type Page = ReturnType<typeof page>;

// Public, indexable routes. Private launchers and noindex views stay out of this list.
export const routes = languages.flatMap((l) =>
  ["", "about", ...entries.map((e) => e.slug)].map((s) => href(l, s)),
);
