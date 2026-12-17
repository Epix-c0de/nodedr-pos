// Generates frontend/app/display/tokens.css from the palettes that were parsed
// out of the Stitch reference templates
// (stitch_pos_customer_facing_display_system/**/code.html).
//
// Run from the repo root:  node tools/gen-display-tokens.js
//
// Why a generated file: the reference gives every theme its own complete
// Material-3 palette under the *same* token names (light-primary,
// light-surface-container-highest, ...). The rendered display must use those
// exact values, and hand-copying 8 x 74 hex codes is how they drift. This
// script reads them straight out of the design source.
//
// Palettes come from tools/extract-stitch-palettes.js — re-run that first if
// the zip changes.
const fs = require("fs");
const path = require("path");

const REPO = path.join(__dirname, "..");
const SRC = path.join(__dirname, "display-palettes.json");
const OUT = path.join(REPO, "frontend/app/display/tokens.css");

if (!fs.existsSync(SRC)) {
  console.error(`Palettes not found at ${SRC} — run tools/extract-stitch-palettes.js first.`);
  process.exit(1);
}
const palettes = JSON.parse(fs.readFileSync(SRC, "utf8"));

// Reference folder name -> the theme id used across the app.
const ID_MAP = {
  idle: "classic",
  glass: "glass",
  black_friday: "blackfriday",
  christmas: "christmas",
  fluent: "fluent",
  neubrutalism: "neubrutalism",
  neumorphism: "neumorphism",
  new_year: "newyear",
};

// Collapse the per-state duplicates (…_idle / …_live_checkout_bill / …) and
// fail loudly if two states of the same theme ever disagree.
const byTheme = {};
const conflicts = [];
for (const [slug, palette] of Object.entries(palettes)) {
  const id = ID_MAP[slug];
  if (!id) continue;
  if (!byTheme[id]) {
    byTheme[id] = { palette, sources: [slug] };
    continue;
  }
  byTheme[id].sources.push(slug);
  for (const [k, v] of Object.entries(palette)) {
    const seen = byTheme[id].palette[k];
    if (seen !== undefined && seen !== v) {
      conflicts.push(`${id}.${k}: ${seen} vs ${v} (${slug})`);
    }
  }
}
if (conflicts.length) {
  console.error("Palette conflicts between states:\n  " + conflicts.join("\n  "));
  process.exit(1);
}
for (const id of Object.keys(ID_MAP).map((k) => ID_MAP[k])) {
  if (!byTheme[id]) {
    console.error(`Missing palette for theme "${id}"`);
    process.exit(1);
  }
}

const base = byTheme.classic.palette;
// Every token any theme defines, so a theme-only accent (brand-teal, ink, …)
// still resolves to a variable when its own block is active.
const keys = [...new Set([...Object.keys(base), ...Object.values(byTheme).flatMap((t) => Object.keys(t.palette))])];

const colors = (palette, indent) =>
  keys
    .filter((k) => k in palette)
    .map((k) => `${indent}--color-${k}: ${palette[k]};`)
    .join("\n");

// Shared, non-colour parts of the reference Tailwind config. Identical in all
// 32 files — spacing scale, type scale, radius scale, transition durations.
const SHARED = `
  /* ── Spacing scale (reference: gutter-*) ─────────────────── */
  --spacing-gutter-xs: 4px;
  --spacing-gutter-sm: 8px;
  --spacing-gutter-md: 16px;
  --spacing-gutter-lg: 24px;
  --spacing-gutter-xl: 32px;
  --spacing-section: 40px;
  --spacing-page-margin: 24px;

  /* ── Type scale (reference: display/headline/title/body/label/mono) ── */
  --text-display-lg: 48px;
  --text-display-lg--line-height: 54px;
  --text-display-lg--letter-spacing: -1px;
  --text-display-lg--font-weight: 700;
  --text-display-md: 36px;
  --text-display-md--line-height: 42px;
  --text-display-md--letter-spacing: -0.5px;
  --text-display-md--font-weight: 700;
  --text-headline-lg: 28px;
  --text-headline-lg--line-height: 34px;
  --text-headline-lg--letter-spacing: -0.25px;
  --text-headline-lg--font-weight: 700;
  --text-headline-md: 22px;
  --text-headline-md--line-height: 28px;
  --text-headline-md--font-weight: 700;
  --text-title-lg: 18px;
  --text-title-lg--line-height: 24px;
  --text-title-lg--font-weight: 600;
  --text-title-md: 16px;
  --text-title-md--line-height: 22px;
  --text-title-md--font-weight: 600;
  --text-body-lg: 16px;
  --text-body-lg--line-height: 24px;
  --text-body-md: 14px;
  --text-body-md--line-height: 20px;
  --text-label-lg: 14px;
  --text-label-lg--line-height: 20px;
  --text-label-lg--letter-spacing: 0.25px;
  --text-label-lg--font-weight: 600;
  --text-label-sm: 12px;
  --text-label-sm--line-height: 16px;
  --text-label-sm--letter-spacing: 0.5px;
  --text-label-sm--font-weight: 600;
  --text-mono-lg: 24px;
  --text-mono-lg--line-height: 30px;
  --text-mono-lg--letter-spacing: -0.5px;
  --text-mono-lg--font-weight: 700;
  --text-mono-md: 16px;
  --text-mono-md--line-height: 22px;
  --text-mono-md--font-weight: 700;
  --text-mono-sm: 13px;
  --text-mono-sm--line-height: 18px;

  /* ── Font families (font-mono is scoped in display.css so the
       POS keeps its own monospace) ─────────────────────────── */
  --font-display: "Syne", sans-serif;
  --font-headline: "Syne", sans-serif;
  --font-title: "Poppins", sans-serif;
  --font-body: "Poppins", sans-serif;
  --font-label: "Poppins", sans-serif;

  /* Transition durations (duration-state-change, …) are NOT set here:
     Tailwind only builds duration-* utilities from bare numbers, so
     display.css hand-writes the two the reference uses. */
`;

const header = `/* ============================================================
   Customer display — design tokens generated from the Stitch
   reference templates (stitch_pos_customer_facing_display_system).

   GENERATED FILE — do not hand-edit the colour values.
   Re-run:  node tools/gen-display-tokens.js

   This file is imported by app/globals.css and NOT by display.css:
   only CSS that reaches Tailwind's own entry emits utilities, and
   every display utility must resolve through a var() so a scoped
   .dsp-theme-* block can repaint a whole theme without a single
   component class changing. That is also what makes opacity
   modifiers (/90), gradients (from-/via-/to-), hover:, ring- and
   dark: work against theme colours.

   dark: is driven by the display's Dark mode setting (a .dark class
   on the display root) and by the app-wide [data-theme="dark"] on
   <html>, so the POS keeps its existing dark styling.
   ============================================================ */

@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));

@theme {
  /* ── Classic palette = the default look ───────────────────── */
${colors(base, "  ")}
${SHARED}}

/* ── Per-theme palettes ────────────────────────────────────────
   Scoped to the display root (page.tsx wraps every screen in
   .dsp-root .dsp-theme-<id>). Tokens a theme does not define fall
   back to the classic values in :root above.
   ──────────────────────────────────────────────────────────── */
`;

let css = header;
for (const id of Object.keys(ID_MAP).map((k) => ID_MAP[k])) {
  css += `\n.dsp-theme-${id} {\n${colors(byTheme[id].palette, "  ")}\n}\n`;
}

fs.writeFileSync(OUT, css);
console.log(
  `wrote ${path.relative(REPO, OUT)} — ${Object.keys(byTheme).length} themes, ` +
    `${keys.length} tokens, ${(css.length / 1024).toFixed(1)} KB`
);
