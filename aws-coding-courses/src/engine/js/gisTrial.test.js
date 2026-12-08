// GIS TRIAL (throwaway, not for merging): can a Leaflet map run in the web
// runtime's practice page, and can a check judge the learner's GeoJSON by
// geometry (Turf) instead of by text? See docs/courses-roadmap.md, "GIS track".
// Needs: npm install --no-save leaflet@1.9.4 @turf/turf@7.5.1 (kept out of package.json on purpose).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as turf from '@turf/turf';
import { runWebPage } from './webJsdom';
import { buildPage } from './webPage';

const require = createRequire(import.meta.url);
const LEAFLET = {
  js: readFileSync(require.resolve('leaflet/dist/leaflet.js'), 'utf8'),
  css: readFileSync(require.resolve('leaflet/dist/leaflet.css'), 'utf8'),
};

// The engine's own page for a no-code "geojson" step: the learner edits only
// parks.geojson; this page draws it. Errors in the data are reported as a
// page error the check can read (a broken file must not look like an empty map).
const ENGINE_PAGE = {
  'index.html': '<!doctype html><html><head><meta charset="utf-8"><style>#map{width:640px;height:400px}</style></head><body><div id="map"></div><script src="map.js"></script></body></html>',
  'map.js': `
const map = L.map('map', { zoomControl: true, attributionControl: true });
window.__practiceMap = map;
const layers = [];
for (const tag of document.querySelectorAll('script[type="application/geo+json"]')) {
  let data;
  try { data = JSON.parse(tag.textContent); } catch (e) { console.error(tag.dataset.file + ': ' + e.message); continue; }
  const layer = L.geoJSON(data, { attribution: 'Sample data' }).addTo(map);
  layers.push(layer);
}
const group = L.featureGroup(layers);
if (layers.length && group.getBounds().isValid()) map.fitBounds(group.getBounds());
else map.setView([0, 0], 1);
`,
};

// Sample data, made up for the trial: one park drawn around a rectangle in
// Washington, DC (longitude first, as GeoJSON orders coordinates).
const RING = [[-77.05, 38.886], [-77.009, 38.886], [-77.009, 38.892], [-77.05, 38.892], [-77.05, 38.886]];
const park = (coordinates) => JSON.stringify({
  type: 'FeatureCollection',
  features: [{ type: 'Feature', properties: { name: 'Sample Park' }, geometry: { type: 'Polygon', coordinates } }],
}, null, 2);

const GOOD = park([RING]);
const SWAPPED = park([RING.map(([x, y]) => [y, x])]);
const UNCLOSED = park([RING.slice(0, -1)]);
const BOWTIE = park([[[-77.05, 38.886], [-77.009, 38.892], [-77.009, 38.886], [-77.05, 38.892], [-77.05, 38.886]]]);

const PROBE = `
const map = window.__practiceMap;
const tags = [...document.querySelectorAll('script[type="application/geo+json"]')];
let data = null;
try { data = JSON.parse(tags[0].textContent); } catch (e) { data = null; }
return {
  data,
  center: map ? map.getCenter() : null,
  zoom: map ? map.getZoom() : null,
  paths: document.querySelectorAll('#map .leaflet-overlay-pane path').length,
  attribution: document.querySelector('.leaflet-control-attribution')?.textContent || '',
};`;

// The check a lesson would write: geometry, not text.
const DC = turf.bboxPolygon([-77.12, 38.79, -76.9, 39.0]);
const judge = ({ probe, result }) => {
  if (result.errors.length || result.console.some((l) => l.level === 'error')) return 'The file has an error: read the console.';
  const feature = probe?.data?.features?.[0];
  if (!feature) return 'No park in the file.';
  const ring = feature.geometry.coordinates[0];
  const [first, last] = [ring[0], ring[ring.length - 1]];
  if (first[0] !== last[0] || first[1] !== last[1]) return 'The ring is not closed: the last position must repeat the first.';
  // Finding: turf.booleanValid (7.5.1) accepts a self-crossing ring; kinks() finds the crossing
  if (!turf.booleanValid(feature) || turf.kinks(feature).features.length) return 'The polygon crosses itself.';
  if (!turf.booleanWithin(feature, DC)) return 'The park is not in Washington, DC: are longitude and latitude in the right order?';
  const km2 = turf.area(feature) / 1e6;
  if (km2 < 1 || km2 > 4) return `The park measures ${km2.toFixed(2)} km², not about 2.4 km².`;
  return null;
};

const run = (geojson) => runWebPage({ files: { ...ENGINE_PAGE, 'parks.geojson': geojson }, libs: [LEAFLET], probe: PROBE });

describe('GIS trial: Leaflet in the web runtime', () => {
  it('runs Leaflet in the page and draws the learner\'s GeoJSON', async () => {
    const t0 = performance.now();
    const res = await run(GOOD);
    const ms = performance.now() - t0;
    console.log('[trial] jsdom page + probe ms', Math.round(ms), 'center', res.probe?.center, 'zoom', res.probe?.zoom, 'paths', res.probe?.paths);
    expect(res.result.errors).toEqual([]);
    expect(res.probe.data.features).toHaveLength(1);
    expect(res.probe.paths).toBeGreaterThan(0);
    expect(res.probe.attribution).toMatch(/Sample data/);
    expect(judge(res)).toBe(null);
  });

  it('turns down the common mistakes, each with its own reason', async () => {
    expect(judge(await run(SWAPPED))).toMatch(/longitude and latitude/);
    expect(judge(await run(UNCLOSED))).toMatch(/not closed/);
    expect(judge(await run(BOWTIE))).toMatch(/crosses itself/);
    const broken = await run(GOOD.replace('"Polygon",', '"Polygon"'));
    expect(broken.result.console.some((l) => l.level === 'error' && /parks\.geojson/.test(l.text))).toBe(true);
    expect(judge(broken)).toMatch(/error/);
  });

  it('records that booleanValid alone misses a self-crossing ring', () => {
    const bowtie = JSON.parse(BOWTIE).features[0];
    expect(turf.booleanValid(bowtie)).toBe(true); // what Turf 7.5.1 says
    expect(turf.kinks(bowtie).features).toHaveLength(1); // the crossing it misses
  });

  it('measures on the ellipsoid, not in degrees (what Tutorial 3 teaches)', () => {
    const feature = JSON.parse(GOOD).features[0];
    const degrees2 = 0.041 * 0.006; // the planar "area" in square degrees, meaningless
    const km2 = turf.area(feature) / 1e6;
    console.log('[trial] square degrees', degrees2, 'geodesic km²', km2.toFixed(3));
    expect(km2).toBeGreaterThan(2);
    expect(km2).toBeLessThan(2.5);
  });

  it('builds the same page for a real browser (written out for the Chromium run)', () => {
    const { html } = buildPage({ files: { ...ENGINE_PAGE, 'parks.geojson': GOOD }, libs: [LEAFLET], role: 'view' });
    expect(html).toMatch(/application\/geo\+json/);
    if (process.env.GIS_TRIAL_OUT) require('node:fs').writeFileSync(process.env.GIS_TRIAL_OUT, html);
  });
});
