// Geometry for map steps' checks: a learner's GeoJSON is judged by its shape
// and place, never by its text. Built on Turf (@turf/turf, pinned in
// package.json), plus what Turf leaves out:
// - turf.booleanValid (7.5.1) accepts a ring that crosses itself (a "bow-tie");
//   kinks() finds the crossing (seen in the 2026-12-08 trial), so shapeProblems
//   uses both. PostGIS's ST_IsValid would refuse such a ring too.
// - Turf measures on a sphere (its area() and length() use the WGS84 mean
//   radius, not the ellipsoid): close enough to judge a learner's shape, not
//   for teaching exact figures. Lesson text quotes areas from the checks, rounded.
import * as turf from '@turf/turf';

export { turf };

const ringsOf = (geometry) => {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return geometry.coordinates || [];
  if (geometry.type === 'MultiPolygon') return (geometry.coordinates || []).flat();
  return [];
};

const positionsOf = (geometry) => {
  if (!geometry || !geometry.coordinates) return [];
  const out = [];
  const walk = (c) => { if (typeof c[0] === 'number') out.push(c); else c.forEach(walk); };
  walk(geometry.coordinates);
  return out;
};

const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

/**
 * What is wrong with one feature's geometry, in plain words, worst first;
 * [] when it is a valid GeoJSON geometry. `name` labels the messages.
 */
export const shapeProblems = (feature, name = 'The feature') => {
  const g = feature?.geometry;
  if (!g) return [`${name} has no "geometry".`];
  if (!['Point', 'MultiPoint', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon'].includes(g.type)) return [`${name}: "${g.type}" is not a GeoJSON geometry type.`];
  const positions = positionsOf(g);
  if (!positions.length) return [`${name} has no coordinates.`];
  if (positions.some((p) => p.length < 2 || p.slice(0, 2).some((n) => typeof n !== 'number' || !Number.isFinite(n)))) return [`${name}: every position needs two numbers, [longitude, latitude].`];
  if (positions.some(([x, y]) => Math.abs(x) > 180 || Math.abs(y) > 90)) {
    return [`${name} has a position outside the Earth's range (longitude -180 to 180, latitude -90 to 90). Are longitude and latitude the right way round? GeoJSON writes longitude first.`];
  }
  const out = [];
  for (const ring of ringsOf(g)) {
    if (ring.length < 4) { out.push(`${name}: a ring needs at least 4 positions (3 corners, then the first again).`); continue; }
    if (!same(ring[0], ring[ring.length - 1])) out.push(`${name}: a ring isn't closed. Its last position must repeat its first.`);
  }
  if (out.length) return out;
  if (g.type === 'Polygon' || g.type === 'MultiPolygon') {
    if (turf.kinks(feature).features.length || !turf.booleanValid(feature)) out.push(`${name}: its outline crosses itself.`);
  }
  return out;
};

/**
 * Rings wound against RFC 7946 3.1.6 (exterior counterclockwise, holes clockwise), in
 * plain words; [] when every ring follows it. Kept apart from shapeProblems on purpose:
 * the RFC says parsers SHOULD NOT reject such polygons, so only a step about winding
 * asks for it. Note that QGIS's "Force right-hand-rule" winds the other way (exterior
 * clockwise): the two "right-hand rules" disagree.
 */
export const windingProblems = (feature, name = 'The feature') => {
  const g = feature?.geometry;
  const polygons = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
  const out = [];
  for (const rings of polygons) {
    (rings || []).forEach((ring, i) => {
      if (!Array.isArray(ring) || ring.length < 4) return;
      const clockwise = turf.booleanClockwise(ring);
      if (i === 0 && clockwise) out.push(`${name}: its outer ring runs clockwise. GeoJSON wants outer rings counterclockwise.`);
      if (i > 0 && !clockwise) out.push(`${name}: hole ${i} runs counterclockwise. GeoJSON wants holes clockwise.`);
    });
  }
  return out;
};

/** Is the feature entirely inside the bounding box [west, south, east, north]? */
export const insideBox = (feature, box) => positionsOf(feature?.geometry).every(([x, y]) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]);

/** Area in square kilometres (Turf, on a sphere). */
export const areaKm2 = (feature) => turf.area(feature) / 1e6;
