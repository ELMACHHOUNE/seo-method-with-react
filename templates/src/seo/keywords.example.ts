// ---------------------------------------------------------------------------
// SEO KIT TEMPLATE - EDITORIAL KEYWORD PLANNING ONLY.
// - Never import this file from app code; it must not ship in the client bundle.
// - Never emit <meta name="keywords"> or hidden keyword text.
// - Treat every term as an unverified seed until checked in Search Console or
//   a real keyword tool. Do not invent volumes, difficulty, rankings or traffic.
// Copy what you need into your own editorial notes or rename this file.
// ---------------------------------------------------------------------------
export const keywordSeeds: Record<string, { primary: string; secondary: string[] }> = {
  home: {
    primary: "__HOME_PRIMARY_KEYWORD__",
    secondary: ["__SECONDARY_KEYWORD__"],
  },
  example: {
    primary: "__ENTRY_PRIMARY_KEYWORD__",
    secondary: ["__SECONDARY_KEYWORD__"],
  },
};
