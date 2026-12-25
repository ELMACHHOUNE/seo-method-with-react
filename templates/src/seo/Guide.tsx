import { entries, href, languageNames, languages, site, ui, type Page } from "./pages";

// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - deterministic public shell rendered both to static HTML
// (prerender) and on first client render (hydration).
// Rules: no fetch, no window/localStorage, no WebGL, no media permissions,
// no lazy client-only state. Use plain <a href> so links are crawlable; swap
// for the project's router Link only if it renders a real href attribute.
// ---------------------------------------------------------------------------

export function PublicShell({ p }: { p: Page }) {
  return (
    <main>
      <Guide p={p} />
      <Directory p={p} />
    </main>
  );
}

export function Guide({ p }: { p: Page }) {
  const { l, h1, entry, description, name } = p;
  return (
    <article>
      <a href={href(l)}>{site.brand}</a>
      <h1>{h1}</h1>
      <p>{description}</p>
      {entry?.image ? (
        <img
          src={entry.image.src}
          srcSet={entry.image.srcSet}
          sizes={entry.image.sizes}
          width={entry.image.width}
          height={entry.image.height}
          fetchPriority="high"
          alt={`${name} — ${entry.tagline[l]}`}
        />
      ) : null}
    </article>
  );
}

export function Directory({ p }: { p: Page }) {
  const { l, slug } = p;
  const t = ui[l];
  return (
    <nav aria-label={t.directory}>
      <h2>{t.directory}</h2>
      <ul>
        {entries
          .filter((entry) => entry.slug !== slug)
          .map((entry) => (
            <li key={entry.slug}>
              <a href={href(l, entry.slug)}>{entry.names[l]}</a>
            </li>
          ))}
      </ul>
      <p>
        <a href={href(l)}>{t.home}</a> <a href={href(l, "about")}>{t.about}</a>{" "}
        {languages
          .filter((lang) => lang !== l)
          .map((lang) => (
            <a key={lang} href={href(lang, slug)}>
              {languageNames[lang]}
            </a>
          ))}
      </p>
    </nav>
  );
}
