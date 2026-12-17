import type { ThemeModule } from "./types";

// Lazy-loaded so only the active theme's bundle is fetched.
// Each key matches a DisplayTemplate id from lib/display.ts.

import * as classic      from "./classic";
import * as glass        from "./glass";
import * as blackfriday  from "./blackfriday";
import * as christmas    from "./christmas";
import * as fluent       from "./fluent";
import * as neubrutalism from "./neubrutalism";
import * as neumorphism  from "./neumorphism";
import * as newyear      from "./newyear";

const REGISTRY: Record<string, ThemeModule> = {
  classic,
  glass,
  blackfriday,
  christmas,
  fluent,
  neubrutalism,
  neumorphism,
  newyear,
};

export function getTheme(id: string): ThemeModule {
  return REGISTRY[id] ?? REGISTRY.classic;
}
