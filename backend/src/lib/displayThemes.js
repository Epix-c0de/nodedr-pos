// The look a display template gives the customer screen. One list, shared by
// routes/banners.js (a banner may force one) and routes/settings.js (the
// standing default). The frontend mirrors these ids in lib/display.ts
// (DISPLAY_TEMPLATES) — keep the two in sync.
const DISPLAY_THEMES = [
  'classic',
  'minimal',
  'glass',
  'glass-sunset',
  'glass-pearl',
  'glass-brand',
  'glass-festive',
  'glass-blackfriday',
  'neumorphism',
  'neumorphism-dark',
  'neubrutalism',
  'fluent',
  'fluent-light',
];

// Carousel styles for the idle-screen product showcase.
const DISPLAY_CAROUSELS = ['slide', 'fade', 'coverflow', 'wall'];

module.exports = { DISPLAY_THEMES, DISPLAY_CAROUSELS };
