import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// The hub must not scroll sideways on a 280 px phone (the narrowest in use, a folded Galaxy Fold). Two things did:
// card grids with a bare minmax(280px, 1fr) minimum, wider than the 232 px a section leaves there, and the footer's
// 260 px lockup inside 24 px of padding. jsdom has no layout, so these read the CSS (measured in a browser on
// 2026-12-10: scroll width = 280 on / and /gis/, and nothing changed from 390 px up).
// Tests run from the app folder (npm test); jsdom's import.meta.url isn't a file path
const app = (path) => join(process.cwd(), path);
const NARROWEST = 280;

function cssFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return cssFiles(path);
    return e.name.endsWith('.css') ? [path] : [];
  });
}

describe('narrow screens', () => {
  it('no grid column has a fixed minimum wider than its box can be', () => {
    const fixed = cssFiles(app('src')).flatMap((file) => {
      const css = readFileSync(file, 'utf8');
      // A minimum of 0, auto or min(Npx, 100%) shrinks with its box; a bare length does not
      return [...css.matchAll(/minmax\(\s*([\d.]+(?:px|rem|em))\s*,/g)].map((m) => `${file.replace(app(''), '')}: ${m[0]}`);
    });
    expect(fixed).toEqual([]);
  });

  it(`the footer lockup fits a ${NARROWEST} px phone at its own size`, () => {
    const css = readFileSync(app('src/styles/homepage.css'), 'utf8');
    const rule = css.match(/\.footer-content\s*\{[^}]*\}/)[0];
    const pad = rule.match(/padding:\s*48px clamp\((\d+)px,\s*\(100vw - (\d+)px\) \/ 2,\s*(\d+)px\)/);
    expect(pad, '.footer-content padding: 48px clamp(<least>px, (100vw - <lockup width>px) / 2, <usual>px)').toBeTruthy();
    const [, floor, logo, ceiling] = pad.map(Number);
    // The padding gives way for exactly the footer's lockup
    const img = readFileSync(app('src/App.jsx'), 'utf8').match(/<footer[\s\S]*?className="logo-lockup" width="(\d+)"/);
    expect(logo).toBe(Number(img[1]));
    const padding = (vw) => Math.min(ceiling, Math.max(floor, (vw - logo) / 2));
    expect(2 * padding(NARROWEST) + logo).toBeLessThanOrEqual(NARROWEST);
    // From the width where it fits with full padding, nothing changes
    expect(padding(logo + 2 * ceiling)).toBe(ceiling);
    expect(padding(1440)).toBe(ceiling);
  });
});
