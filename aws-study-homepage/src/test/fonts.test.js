import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// IBM Plex comes from Google Fonts, linked in each page's <head> with display=optional, so the font is never swapped
// in after the first paint. With display=swap the phone header's links changed width when Plex arrived and moved
// between rows: a layout shift (CLS) of 0.146 at 390 x 844, over Google's 0.1 limit.
// Tests run from the app folder (npm test); jsdom's import.meta.url isn't a file path
const app = (path) => join(process.cwd(), path);
const PAGES = ['index.html', 'gis/index.html'];
const links = (html) => [...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]);
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}(?:="([^"]*)")?`)) || [])[1];
const has = (tag, name) => new RegExp(`\\s${name}(\\s|=|/?>)`).test(tag);
const fontSheet = (html) => links(html).find((l) => attr(l, 'rel') === 'stylesheet' && /fonts\.googleapis\.com/.test(attr(l, 'href') || ''));

function cssFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return cssFiles(path);
    return e.name.endsWith('.css') ? [path] : [];
  });
}

describe('web fonts', () => {
  it.each(PAGES)('%s links IBM Plex Sans and Mono with display=optional', (page) => {
    const sheet = fontSheet(readFileSync(app(page), 'utf8'));
    expect(sheet, 'a <link rel="stylesheet"> to fonts.googleapis.com').toBeTruthy();
    const url = new URL(attr(sheet, 'href').replace(/&amp;/g, '&'));
    expect(url.searchParams.get('display')).toBe('optional');
    expect(url.searchParams.getAll('family')).toEqual(['IBM Plex Sans:wght@400;500;600;700', 'IBM Plex Mono:wght@400;500;600']);
  });

  it.each(PAGES)('%s opens both Google Fonts connections early (the font files need crossorigin)', (page) => {
    const tags = links(readFileSync(app(page), 'utf8')).filter((l) => attr(l, 'rel') === 'preconnect');
    expect(tags.some((l) => attr(l, 'href') === 'https://fonts.googleapis.com')).toBe(true);
    const files = tags.find((l) => attr(l, 'href') === 'https://fonts.gstatic.com');
    expect(files && has(files, 'crossorigin')).toBe(true);
  });

  it.each(PAGES)('%s asks for the fonts before the app\'s own stylesheet and script', (page) => {
    const html = readFileSync(app(page), 'utf8');
    const sheet = fontSheet(html);
    expect(sheet).toBeTruthy();
    expect(html.indexOf(sheet)).toBeLessThan(html.indexOf('<script type="module"'));
  });

  it('no stylesheet loads Google Fonts itself or swaps a font in', () => {
    // An @import waits for the app's CSS to arrive before it asks Google, and a second copy could bring swap back
    for (const file of cssFiles(app('src'))) {
      const css = readFileSync(file, 'utf8');
      expect(css, file).not.toMatch(/fonts\.googleapis\.com/);
      expect(css, file).not.toMatch(/font-display:\s*swap/);
    }
  });
});
