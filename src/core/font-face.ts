/* ------------------------------------------------------------------ */
/* Manrope @font-face rules (single source)                            */
/* ------------------------------------------------------------------ */
// Manrope (SIL Open Font License 1.1, see the @fontsource-variable/manrope package) as a variable font: every weight
// from 200 to 800 in one file per alphabet. Only Latin (English, French...) and extended Latin are included;
// other alphabets fall back to the system font. Used by the cards (src/core/font.ts, files embedded),
// the site (scripts/build-site.ts, files served by the site) and the image scripts (scripts/lib/font.ts).
export const MANROPE_FILES = {
  latin: 'manrope-latin-wght-normal.woff2',
  latinExt: 'manrope-latin-ext-wght-normal.woff2',
} as const;

const RANGES = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  latinExt: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF',
};

/* The CSS, given where each file is found (a URL or a data: URL) */
export const manropeCss = (urls: Record<keyof typeof MANROPE_FILES, string>) =>
  (['latinExt', 'latin'] as const).map((k) => `@font-face{font-family:Manrope;font-style:normal;font-display:swap;font-weight:200 800;`
    + `src:url("${urls[k]}") format("woff2-variations"),url("${urls[k]}") format("woff2");unicode-range:${RANGES[k]}}`).join('\n');
