// The map practice runtime (runtime: 'map'): the learner edits data files, not
// code. This file reads them the same way in the browser, in the check and in
// the tests: every .geojson and .json file parsed, with a readable reason and
// a line number when one can't be read.
//
// A step's map.json is its map document, like a small QGIS project file:
//   { "title": "...", "layers": [{ "file": "parks.geojson", "name": "Parks", "color": "#2e7d32" }, ...] }
// The first layer listed is drawn on top, as in QGIS's Layers panel (the list
// is read top to bottom; the map is painted bottom to top). Without a
// map.json every .geojson file is a layer, in the step's file order.

export const MAP_DOCUMENT = 'map.json';
export const DATA_FILE = /\.(geojson|json)$/;

/** Line and column (1-based) of a character offset in a text. */
export const lineColumn = (text, offset) => {
  const before = text.slice(0, Math.max(0, Math.min(offset, text.length)));
  const lines = before.split('\n');
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
};

// Where JSON.parse stopped, from its message: V8 (Chrome, Edge, Node) says
// "at position 11 (line 3 column 1)", Firefox "at line 3 column 1 of the JSON data".
// Safari gives no position: then no line is reported.
const whereStopped = (text, message) => {
  const lc = message.match(/line (\d+) column (\d+)/);
  if (lc) return { line: Number(lc[1]), column: Number(lc[2]) };
  const pos = message.match(/position (\d+)/);
  if (pos) return lineColumn(text, Number(pos[1]));
  return {};
};

// Mistakes people make in JSON by hand, in plain words (tried in order; the first that fits wins)
const HINTS = [
  [/,\s*[}\]]/, 'A comma before a closing } or ] : JSON allows no comma after the last item.'],
  [/'[^'\n]*'\s*:/, 'Names in JSON take double quotes ("name"), never single quotes.'],
  [/[{,]\s*[A-Za-z_][\w-]*\s*:/, 'Every name needs double quotes: "type", not type.'],
  [/\/\/|\/\*/, 'JSON has no comments.'],
];

/** Parses one data file: { value } or { error: { file, message, line, column, hint } }. */
export const readDataFile = (path, text) => {
  if (!String(text).trim()) return { error: { file: path, message: 'The file is empty.' } };
  try {
    return { value: JSON.parse(text) };
  } catch (e) {
    const at = whereStopped(text, e.message);
    const hint = HINTS.find(([re]) => re.test(text))?.[1];
    const message = e.message.replace(/\s*\(line \d+ column \d+\)$/, '').replace(/^JSON\.parse: /, '').replace(/ of the JSON data$/, '');
    return { error: { file: path, message, ...at, ...(hint ? { hint } : {}) } };
  }
};

/**
 * Every data file of a step, read.
 * Returns { data: { path: value | null }, errors: [{ file, message, line?, column?, hint? }] }.
 */
export const readMapFiles = (files) => {
  const data = {};
  const errors = [];
  for (const [path, text] of Object.entries(files)) {
    if (!DATA_FILE.test(path)) continue;
    const r = readDataFile(path, text);
    data[path] = r.error ? null : r.value;
    if (r.error) errors.push(r.error);
  }
  return { data, errors };
};

const DEFAULT_COLORS = ['#1f6feb', '#2e7d32', '#c2410c', '#7c3aed', '#be185d', '#0f766e'];

/**
 * The layers to draw, top layer first: from map.json when the step has one,
 * else every .geojson file. Layers whose file is missing or unreadable are
 * reported in `problems`, never silently left out.
 */
export const layersOf = (files, data) => {
  const problems = [];
  const doc = data[MAP_DOCUMENT];
  let listed;
  if (doc && Array.isArray(doc.layers)) {
    listed = doc.layers.map((l, i) => (typeof l === 'string' ? { file: l } : { ...l, _at: i }));
  } else {
    if (MAP_DOCUMENT in files && doc) problems.push(`${MAP_DOCUMENT} needs a "layers" list.`);
    listed = Object.keys(files).filter((p) => p.endsWith('.geojson')).map((file) => ({ file }));
  }
  const layers = [];
  listed.forEach((l, i) => {
    if (!l || typeof l.file !== 'string') { problems.push(`Layer ${i + 1} in ${MAP_DOCUMENT} needs a "file".`); return; }
    if (!(l.file in files)) { problems.push(`${MAP_DOCUMENT} names ${l.file}, which isn't one of this step's files.`); return; }
    if (data[l.file] === null) return; // its own read error is already reported
    layers.push({ file: l.file, name: l.name || l.file.replace(/\.geojson$/, ''), color: l.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length], attribution: l.attribution || null });
  });
  return { title: doc?.title || null, layers, problems };
};

/** GeoJSON features of one value (a FeatureCollection, a Feature, or a bare geometry). */
export const featuresOf = (value) => {
  if (!value || typeof value !== 'object') return [];
  if (value.type === 'FeatureCollection') return Array.isArray(value.features) ? value.features : [];
  if (value.type === 'Feature') return [value];
  if (typeof value.type === 'string' && 'coordinates' in value) return [{ type: 'Feature', properties: {}, geometry: value }];
  return [];
};

/**
 * What a map step's check gets, the same on the site and in the tests:
 * { data: { path: value | null }, errors (unreadable files), layers (top first),
 *   problems (map.json naming files that aren't there), files (the texts), kind: 'run' }.
 */
export const mapCheckArgs = (files) => {
  const { data, errors } = readMapFiles(files);
  const { layers, problems } = layersOf(files, data);
  return { data, errors, layers, problems, files, kind: 'run' };
};
