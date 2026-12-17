// Parses the Stitch reference templates and writes tools/display-palettes.json.
//
// Run from the repo root:  node tools/extract-stitch-palettes.js
//
// Each reference file embeds a Tailwind config with that screen's complete
// Material-3 palette. This pulls the colours out of all 32 of them, verifies
// the four states of a theme agree with each other, and stores the result so
// tools/gen-display-tokens.js can turn it into frontend/app/display/tokens.css.
//
// Requires the design source next to the repo root:
//   stitch_pos_customer_facing_display_system/**/code.html
const fs = require("fs");
const path = require("path");

const REPO = path.join(__dirname, "..");
const ROOT = path.join(REPO, "stitch_pos_customer_facing_display_system");
const OUT = path.join(__dirname, "display-palettes.json");

if (!fs.existsSync(ROOT)) {
  console.error(`Design source not found: ${ROOT}`);
  process.exit(1);
}

const themes = {};
const seen = [];

for (const dir of fs.readdirSync(ROOT).sort()) {
  const file = path.join(ROOT, dir, "code.html");
  if (!fs.existsSync(file)) continue;

  const html = fs.readFileSync(file, "utf8");
  const colors = html.match(/colors: \{[\s\S]*?\n {6}\},/);
  if (!colors) {
    console.warn(`no colours block in ${dir}, skipped`);
    continue;
  }
  const map = {};
  for (const m of colors[0].matchAll(/'([a-z0-9-]+)':\s*'([^']+)'/g)) {
    map[m[1]] = m[2];
  }

  // customer_display_glass_idle_showcase_carousel -> glass
  // customer_display_idle_showcase_carousel       -> idle   (the classic set)
  // customer_display_thank_you_sale_complete      -> idle
  const rest = dir.replace(/^customer_display_/, "");
  const STATES = [
    "idle_showcase_carousel",
    "live_checkout_bill",
    "m_pesa_waiting",
    "thank_you_sale_complete",
  ];
  let slug = rest;
  for (const state of STATES) {
    if (rest === state) { slug = "idle"; break; }
    if (rest.endsWith("_" + state)) { slug = rest.slice(0, rest.length - state.length - 1); break; }
  }
  if (slug === "") slug = "idle";
  seen.push({ dir, slug, count: Object.keys(map).length });

  if (!themes[slug]) themes[slug] = map;
  else {
    for (const [k, v] of Object.entries(map)) {
      const prev = themes[slug][k];
      if (prev !== undefined && prev !== v) {
        console.error(`${slug}.${k} differs between states: ${prev} vs ${v} (${dir})`);
        process.exit(1);
      }
      if (prev === undefined) themes[slug][k] = v;
    }
  }
}

fs.writeFileSync(OUT, JSON.stringify(themes, null, 2) + "\n");
console.log(
  `wrote ${path.relative(REPO, OUT)} — ${seen.length} screens, ` +
    `${Object.keys(themes).length} palettes: ${Object.keys(themes).join(", ")}`
);
