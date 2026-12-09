// Selections for map steps, like QGIS's selection tools: a map.json layer may have
//   "select": {
//     "expression": "\"type\" = 'school'",                  Select by expression
//     "location": { "predicate": "are within", "of": "parks.geojson" },   Select by location
//     "distance": { "of": "trails.geojson", "metres": 200 }               Select within distance
//   }
// Every part given must hold (as QGIS's "selecting within current selection" after
// each tool). Predicates are QGIS's (QGIS 3.44 manual, geometric predicates, read
// 2026-12-09): intersect, contain, disjoint, touch, are within (one, or a list:
// any of them, as QGIS ORs several). Spatial tests run on the layers as drawn (WGS 84)
// with Turf; distance is measured on the sphere in metres, whatever the layers' CRS
// (QGIS measures in the layer's CRS units, so the Build it steps reproject first).
import { turf } from './geometry';
import { selectByExpression } from './expression';

export const PREDICATES = ['intersect', 'contain', 'disjoint', 'touch', 'are within'];

const has = (f) => f && f.geometry && f.geometry.type;
// The layers as drawn (drawnLayers in mapFiles.js) are FeatureCollections, a Feature or a bare geometry
const featuresOf = (v) => {
  if (!v || typeof v !== 'object') return [];
  if (v.type === 'FeatureCollection') return Array.isArray(v.features) ? v.features : [];
  if (v.type === 'Feature') return [v];
  return typeof v.type === 'string' && 'coordinates' in v ? [{ type: 'Feature', properties: {}, geometry: v }] : [];
};

// Turf throws for pairs it doesn't handle (a point "containing" a polygon); such a
// pair can't hold the relation, so the answer is false
const test = (predicate, a, b) => {
  try {
    return testPair(predicate, a, b);
  } catch {
    return false;
  }
};

const testPair = (predicate, a, b) => {
  switch (predicate) {
    case 'intersect': return turf.booleanIntersects(a, b);
    case 'disjoint': return turf.booleanDisjoint(a, b);
    case 'contain': return turf.booleanContains(a, b);
    case 'are within': return turf.booleanWithin(a, b);
    case 'touch': return turf.booleanTouches(a, b);
    default: return false;
  }
};

const positions = (c, out = []) => { if (typeof c?.[0] === 'number') out.push(c); else if (Array.isArray(c)) c.forEach((x) => positions(x, out)); return out; };

/** Metres from a point to a feature (0 inside a polygon). */
const pointTo = (pt, f) => {
  const g = f.geometry;
  if (g.type === 'Point') return turf.distance(pt, g.coordinates, { units: 'meters' });
  if (g.type === 'MultiPoint') return Math.min(...g.coordinates.map((c) => turf.distance(pt, c, { units: 'meters' })));
  if (/Polygon$/.test(g.type)) {
    if (turf.booleanPointInPolygon(pt, f)) return 0;
    return Math.min(...turf.flatten(turf.polygonToLine(f)).features.map((l) => turf.pointToLineDistance(pt, l, { units: 'meters' })));
  }
  return Math.min(...turf.flatten(f).features.map((l) => turf.pointToLineDistance(pt, l, { units: 'meters' })));
};

/** Metres between two features: exact from a point; from the nearest vertex otherwise (close enough for town-sized steps). */
export const metresBetween = (a, b) => {
  if (turf.booleanIntersects(a, b)) return 0;
  const pts = a.geometry.type === 'Point' ? [a.geometry.coordinates] : positions(a.geometry.coordinates);
  return Math.min(...pts.map((p) => pointTo(p, b)));
};

/**
 * Each layer's selection: { selected: { file: [feature indexes] }, problems: [text] }.
 * Indexes are positions in the layer's features (featuresOf), so the page and the
 * check agree.
 */
export const selectionsOf = (layers, drawn) => {
  const selected = {};
  const problems = [];
  for (const l of layers) {
    if (!l.select) continue;
    const where = `map.json, ${l.file}`;
    const s = l.select;
    if (typeof s !== 'object' || Array.isArray(s)) { problems.push(`${where}: "select" needs { "expression", "location" or "distance" }.`); continue; }
    const unknown = Object.keys(s).filter((k) => !['expression', 'location', 'distance'].includes(k));
    if (unknown.length) { problems.push(`${where}: "select" doesn't know "${unknown[0]}" (use "expression", "location" or "distance").`); continue; }
    const features = featuresOf(drawn[l.file]);
    let keep = features.map((f, i) => i);
    let failed = false;
    if ('expression' in s) {
      if (typeof s.expression !== 'string') { problems.push(`${where}: "expression" is text, written in double quotes in map.json.`); continue; }
      const r = selectByExpression(s.expression, features);
      if (r.error) { problems.push(`${where}, expression: ${r.error}`); continue; }
      keep = keep.filter((i) => r.indexes.includes(i));
    }
    for (const kind of ['location', 'distance']) {
      if (!(kind in s) || failed) continue;
      const spec = s[kind];
      const of = spec?.of;
      const ref = layers.find((x) => x.file === of);
      if (!ref) { problems.push(`${where}: "${kind}" needs "of", a layer listed in map.json${of ? ` (not ${of})` : ''}.`); failed = true; continue; }
      const refs = featuresOf(drawn[of]).filter(has);
      if (kind === 'location') {
        const preds = Array.isArray(spec.predicate) ? spec.predicate : [spec.predicate];
        const bad = preds.find((p) => !PREDICATES.includes(p));
        if (bad !== undefined) { problems.push(`${where}: "${bad}" isn't a predicate the practice map knows (${PREDICATES.join(', ')}).`); failed = true; continue; }
        keep = keep.filter((i) => has(features[i]) && refs.some((r) => preds.some((p) => test(p, features[i], r))));
      } else {
        const m = spec.metres;
        if (!(typeof m === 'number' && m >= 0)) { problems.push(`${where}: "distance" needs "metres", a number of metres (0 or more).`); failed = true; continue; }
        keep = keep.filter((i) => has(features[i]) && refs.some((r) => metresBetween(features[i], r) <= m));
      }
    }
    if (!failed) selected[l.file] = keep;
  }
  return { selected, problems };
};
