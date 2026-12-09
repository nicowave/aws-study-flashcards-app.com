// Coordinate reference systems for map steps. GeoJSON is always WGS 84 longitude and
// latitude (RFC 7946, section 4), but files from older tools sometimes hold other
// coordinates (metres, feet). A map.json layer may say which CRS its file is really
// in ("crs": "EPSG:26985"), as a GIS's "Assign projection" does; the page and the
// checks then reproject it to WGS 84 with proj4 (pinned in package.json).
//
// The definitions are the proj4 strings of the EPSG dataset as packaged in npm's
// epsg-index 2.0.0 (read 2026-12-09), with "+type=crs" left out. NAD83's
// "+towgs84=0,..." treats NAD83 and WGS 84 as the same datum: close enough for a
// town map, not for survey work. Add a code here (and a test) before a lesson uses it.
import proj4 from 'proj4';

export const WGS84 = 'EPSG:4326';

export const CRS_DEFS = {
  'EPSG:4326': { name: 'WGS 84', units: 'degrees', proj4: '+proj=longlat +datum=WGS84 +no_defs' },
  'EPSG:3857': { name: 'WGS 84 / Pseudo-Mercator', units: 'metres', proj4: '+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +wktext +no_defs' },
  'EPSG:32618': { name: 'WGS 84 / UTM zone 18N', units: 'metres', proj4: '+proj=utm +zone=18 +datum=WGS84 +units=m +no_defs' },
  'EPSG:26985': { name: 'NAD83 / Maryland', units: 'metres', proj4: '+proj=lcc +lat_0=37.6666666666667 +lon_0=-77 +lat_1=39.45 +lat_2=38.3 +x_0=400000 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs' },
  'EPSG:2248': { name: 'NAD83 / Maryland (ftUS)', units: 'US survey feet', proj4: '+proj=lcc +lat_0=37.6666666666667 +lon_0=-77 +lat_1=39.45 +lat_2=38.3 +x_0=399999.9998984 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=us-ft +no_defs' },
};

/** "EPSG:26985", "epsg:26985" or "26985" → "EPSG:26985"; null when it isn't a code we know. */
export const crsCode = (value) => {
  if (value === undefined || value === null) return WGS84;
  const m = /^\s*(?:epsg:)?(\d+)\s*$/i.exec(String(value));
  const code = m ? `EPSG:${m[1]}` : null;
  return code && CRS_DEFS[code] ? code : null;
};

const converters = new Map();
const converter = (from, to) => {
  const key = `${from}>${to}`;
  if (!converters.has(key)) converters.set(key, proj4(CRS_DEFS[from].proj4, CRS_DEFS[to].proj4));
  return converters.get(key);
};

/** One position [x, y] from one CRS to another (extra numbers such as height are kept). */
export const project = ([x, y, ...rest], from, to) => {
  if (from === to) return [x, y, ...rest];
  const [a, b] = converter(from, to).forward([x, y]);
  return [a, b, ...rest];
};

const mapPositions = (coords, fn) => (typeof coords?.[0] === 'number' ? fn(coords) : Array.isArray(coords) ? coords.map((c) => mapPositions(c, fn)) : coords);

const geometryTo = (g, fn) => {
  if (!g || typeof g !== 'object') return g;
  if (g.type === 'GeometryCollection') return { ...g, geometries: (g.geometries || []).map((x) => geometryTo(x, fn)) };
  return Array.isArray(g.coordinates) ? { ...g, coordinates: mapPositions(g.coordinates, fn) } : g;
};

/**
 * A GeoJSON value (FeatureCollection, Feature or geometry) with every position moved
 * from `crs` to WGS 84. The value itself is not changed. Positions that aren't two
 * finite numbers are left as they are, for shapeProblems to name.
 */
export const toWgs84 = (value, crs = WGS84) => {
  if (!value || typeof value !== 'object' || crs === WGS84) return value;
  const fn = (p) => (p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? project(p, crs, WGS84) : p);
  if (value.type === 'FeatureCollection') return { ...value, features: (value.features || []).map((f) => (f && typeof f === 'object' ? { ...f, geometry: geometryTo(f.geometry, fn) } : f)) };
  if (value.type === 'Feature') return { ...value, geometry: geometryTo(value.geometry, fn) };
  return geometryTo(value, fn);
};
