import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveSeasonalTemplate, type DisplayTemplate } from "../lib/display.ts";

// The date windows are the contract shown to shop owners in Settings
// ("Auto seasonal theme" hint): Black Friday Nov 24–30, Christmas Dec 1–26,
// New Year Dec 27–Jan 7. Everything else keeps the shop's standing template.
const at = (month: number, day: number, year = 2026) => new Date(year, month - 1, day);

test("seasonal auto is off → the standing template always wins", () => {
  for (const [m, d] of [[11, 25], [12, 15], [1, 1]] as const) {
    assert.equal(resolveSeasonalTemplate("glass", false, at(m, d)), "glass");
  }
});

test("Black Friday window is Nov 24–30 — not the whole of November", () => {
  assert.equal(resolveSeasonalTemplate("classic", true, at(11, 24)), "blackfriday");
  assert.equal(resolveSeasonalTemplate("classic", true, at(11, 30)), "blackfriday");
  // Regression: `d <= 30` used to match every day of November.
  assert.equal(resolveSeasonalTemplate("classic", true, at(11, 1)), "classic");
  assert.equal(resolveSeasonalTemplate("classic", true, at(11, 15)), "classic");
  assert.equal(resolveSeasonalTemplate("classic", true, at(11, 23)), "classic");
});

test("Christmas window is Dec 1–26", () => {
  assert.equal(resolveSeasonalTemplate("glass", true, at(12, 1)), "christmas");
  assert.equal(resolveSeasonalTemplate("glass", true, at(12, 26)), "christmas");
  // Nov 30 is the last Black Friday day — Christmas starts the next day.
  assert.equal(resolveSeasonalTemplate("glass", true, at(11, 30)), "blackfriday");
});

test("New Year window wraps the year: Dec 27–Jan 7", () => {
  assert.equal(resolveSeasonalTemplate("classic", true, at(12, 27)), "newyear");
  assert.equal(resolveSeasonalTemplate("classic", true, at(12, 31)), "newyear");
  assert.equal(resolveSeasonalTemplate("classic", true, at(1, 1)), "newyear");
  assert.equal(resolveSeasonalTemplate("classic", true, at(1, 7)), "newyear");
  assert.equal(resolveSeasonalTemplate("classic", true, at(1, 8)), "classic");
});

test("off-season dates keep the standing template", () => {
  const base: DisplayTemplate = "neumorphism";
  assert.equal(resolveSeasonalTemplate(base, true, at(6, 15)), base);
  assert.equal(resolveSeasonalTemplate(base, true, at(10, 31)), base);
  assert.equal(resolveSeasonalTemplate(base, true, at(2, 1)), base);
});
