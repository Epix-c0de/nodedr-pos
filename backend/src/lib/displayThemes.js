// The look a display template gives the customer screen. One list, shared by
// routes/banners.js (a banner may force one) and routes/settings.js (the
// standing default). The frontend mirrors these ids in lib/display.ts
// (DISPLAY_TEMPLATES) — keep the two in sync.
const DISPLAY_THEMES = ['classic', 'glass', 'glass-sunset', 'glass-pearl', 'glass-brand', 'glass-festive', 'glass-blackfriday'];

module.exports = { DISPLAY_THEMES };
