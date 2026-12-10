// The map practice runtime (runtime: 'map'): the learner edits data files, not
// code. This file reads them the same way in the browser, in the check and in
// the tests: every .geojson and .json file parsed, with a readable reason and
// a line number when one can't be read.
//
// A step's map.json is its map document, like a small QGIS project file:
//   { "title": "...", "layers": [{ "file": "parks.geojson", "name": "Parks", "color": "#2e7d32" }, ...] }
// The first layer listed is drawn on top, as in QGIS's Layers panel (the list
// is read top to bottom; the map is painted bottom to top). Without a
// map.json every .geojson file is a layer, in the step's file order. A layer may
// say which CRS its file's coordinates are in ("crs": "EPSG:26985"; projection.js):
// GeoJSON is WGS 84 by its standard, so that is the default. An .asc file is a
// raster layer (raster.js): a grid of cells, drawn as coloured squares; its layer may
// have a "reclass" table (QGIS's Reclassify by table). Any layer may have a "select"
// (selection.js): features selected by expression, location or distance, drawn yellow.
// A vector layer may have a "classify" (classify.js): graduated colours by value ranges.

import { CRS_DEFS, crsCode, toWgs84 } from './projection';
import { RASTER_FILE, parseAsciiGrid, gridCells, reclassProblems } from './raster';
import { selectionsOf } from './selection';
import { classesOf } from './classify';

export const MAP_DOCUMENT = 'map.json';
export const DATA_FILE = /\.(geojson|json|asc)$/;
export const LAYER_FILE = /\.(geojson|asc)$/;

/** Line and column (1-based) of a character offset in a text. */
export const lineColumn = (text, offset) => {
  const before = text.slice(0, Math.max(0, Math.min(offset, text.length)));
  const lines = before.split('\n');
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
};

// Where a text stops being JSON, found by our own small scanner rather than read
// from JSON.parse's message: browsers word that message differently (Chrome, Edge
// and Node give a position only for some mistakes, Firefox gives a line, Safari
// nothing), so the learner gets the same plain message and line everywhere.
// Returns { offset, message } for the first mistake, or null when the text is JSON.
export const firstJsonError = (text) => {
  let i = 0;
  const fail = (message, at = i) => { throw Object.assign(new Error(message), { offset: at }); };
  const ws = () => { while (i < text.length && ' \t\n\r'.includes(text[i])) i += 1; };
  const what = (c) => (c === undefined ? 'the end of the file' : `"${c}"`);
  const string = () => {
    const start = i;
    i += 1; // the opening quote
    while (i < text.length && text[i] !== '"') {
      if (text[i] === '\n') fail('Text in double quotes must end on the same line.', start);
      if (text[i] === '\\') {
        const e = text[i + 1];
        if (e === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) fail('\\u must be followed by 4 hexadecimal digits.');
          i += 6;
        } else if ('"\\/bfnrt'.includes(e) && e !== undefined) i += 2;
        else fail(`Unknown escape \\${e ?? ''} in the text.`);
      } else if (text.charCodeAt(i) < 0x20) fail('A tab or control character must be escaped inside text.');
      else i += 1;
    }
    if (i >= text.length) fail('This text is never closed with a double quote.', start);
    i += 1;
  };
  const number = () => {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i));
    if (!m) fail(`${what(text[i])} is not a valid number.`);
    i += m[0].length;
  };
  const value = () => {
    ws();
    const c = text[i];
    if (c === '{') return object();
    if (c === '[') return array();
    if (c === '"') return string();
    if (c === '-' || (c >= '0' && c <= '9')) return number();
    for (const word of ['true', 'false', 'null']) {
      if (text.startsWith(word, i)) { i += word.length; return undefined; }
    }
    if (c === "'") fail('Text in JSON takes double quotes, never single quotes.');
    if (c === undefined) fail('The file ends where a value should be.');
    return fail(`Expected a value here, found ${what(c)}.`);
  };
  const object = () => {
    i += 1;
    ws();
    if (text[i] === '}') { i += 1; return; }
    for (;;) {
      ws();
      if (text[i] === '}') fail('A comma before a closing } : JSON allows no comma after the last item.', text.lastIndexOf(',', i));
      if (text[i] === "'") fail('Names in JSON take double quotes ("name"), never single quotes.');
      if (text[i] !== '"') fail(text[i] === undefined ? 'The file ends inside { ... }: a closing } is missing.' : `Expected a name in double quotes, found ${what(text[i])}.`);
      string();
      ws();
      if (text[i] !== ':') fail(`Expected a colon after the name, found ${what(text[i])}.`);
      i += 1;
      value();
      ws();
      if (text[i] === ',') { i += 1; continue; }
      if (text[i] === '}') { i += 1; return; }
      fail(text[i] === undefined ? 'The file ends inside { ... }: a closing } is missing.' : `Expected a comma or a closing }, found ${what(text[i])}. Is a comma missing?`);
    }
  };
  const array = () => {
    i += 1;
    ws();
    if (text[i] === ']') { i += 1; return; }
    for (;;) {
      ws();
      if (text[i] === ']') fail('A comma before a closing ] : JSON allows no comma after the last item.', text.lastIndexOf(',', i));
      value();
      ws();
      if (text[i] === ',') { i += 1; continue; }
      if (text[i] === ']') { i += 1; return; }
      fail(text[i] === undefined ? 'The file ends inside [ ... ]: a closing ] is missing.' : `Expected a comma or a closing ], found ${what(text[i])}. Is a comma missing?`);
    }
  };
  try {
    ws();
    if (text.startsWith('//', i) || text.startsWith('/*', i)) fail('JSON has no comments.');
    value();
    ws();
    if (i < text.length) fail(text.startsWith('//', i) || text.startsWith('/*', i) ? 'JSON has no comments.' : `Unexpected ${what(text[i])} after the end of the data.`);
    return null;
  } catch (e) {
    if (typeof e.offset !== 'number') throw e;
    return { offset: e.offset, message: e.message };
  }
};

/** Parses one data file: { value } or { error: { file, message, line, column } }. */
export const readDataFile = (path, text) => {
  if (!String(text).trim()) return { error: { file: path, message: 'The file is empty.' } };
  if (RASTER_FILE.test(path)) {
    const r = parseAsciiGrid(text);
    return r.error ? { error: { file: path, ...r.error } } : r;
  }
  try {
    return { value: JSON.parse(text) };
  } catch (e) {
    const found = firstJsonError(text);
    // The scanner and JSON.parse should always agree; if they don't, the browser's own words are better than nothing
    if (!found) return { error: { file: path, message: e.message } };
    return { error: { file: path, message: found.message, ...lineColumn(text, found.offset) } };
  }
};

/**
 * Every data file of a step, read.
 * Returns { data: { path: value | null }, errors: [{ file, message, line?, column? }] }.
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
    listed = Object.keys(files).filter((p) => LAYER_FILE.test(p)).map((file) => ({ file }));
  }
  const layers = [];
  listed.forEach((l, i) => {
    if (!l || typeof l.file !== 'string') { problems.push(`Layer ${i + 1} in ${MAP_DOCUMENT} needs a "file".`); return; }
    if (!(l.file in files)) { problems.push(`${MAP_DOCUMENT} names ${l.file}, which isn't one of this step's files.`); return; }
    if (data[l.file] === null) return; // its own read error is already reported
    const crs = crsCode(l.crs);
    if (!crs) { problems.push(`${MAP_DOCUMENT}: "crs": "${l.crs}" for ${l.file} isn't one the practice map knows (${Object.keys(CRS_DEFS).join(', ')}). Write it like "EPSG:4326".`); return; }
    const raster = RASTER_FILE.test(l.file);
    if ('reclass' in l) {
      const found = raster ? reclassProblems(l.reclass, `${MAP_DOCUMENT}, ${l.file}`) : [`${MAP_DOCUMENT}: "reclass" is for a raster (.asc) layer, not ${l.file}.`];
      if (found.length) { problems.push(...found); return; }
    }
    if ('classify' in l && raster) { problems.push(`${MAP_DOCUMENT}: "classify" is for a vector layer; a raster (.asc) layer takes "reclass".`); return; }
    layers.push({ file: l.file, name: l.name || l.file.replace(LAYER_FILE, ''), color: l.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length], attribution: l.attribution || null, crs, ...(raster ? { raster: true } : {}), ...(l.reclass ? { reclass: l.reclass } : {}), ...('select' in l ? { select: l.select } : {}), ...('classify' in l ? { classify: l.classify } : {}) });
  });
  return { title: doc?.title || null, layers, problems };
};

/** GeoJSON features of one value (a FeatureCollection, a Feature, or a bare geometry). */
export const featuresOf = (value) => {
  if (!value || typeof value !== 'object') return [];
  if (value.type === 'AsciiGrid') return gridCells(value);
  if (value.type === 'FeatureCollection') return Array.isArray(value.features) ? value.features : [];
  if (value.type === 'Feature') return [value];
  if (typeof value.type === 'string' && 'coordinates' in value) return [{ type: 'Feature', properties: {}, geometry: value }];
  return [];
};

/**
 * What a map step's check gets, the same on the site and in the tests:
 * { data: { path: value | null }, errors (unreadable files), layers (top first, each
 *   with its "crs"), problems (map.json naming files that aren't there or a CRS we
 *   don't know), drawn: { path: value in WGS 84 } (each layer as the map draws it:
 *   data reprojected from its layer's crs), selected: { path: [feature indexes] } (each
 *   layer's "select", selection.js), classes: { path: [{ value, range }] } (each layer's
 *   "classify", classify.js: range null = NULL or in no range, so not drawn), files
 *   (the texts), kind: 'run' }.
 */
export const mapCheckArgs = (files) => {
  const { data, errors } = readMapFiles(files);
  const { layers, problems } = layersOf(files, data);
  const drawn = drawnLayers(data, layers);
  const { selected, problems: selectProblems } = selectionsOf(layers, drawn);
  const { classes, problems: classProblems } = classesOf(layers, drawn);
  return { data, errors, layers, problems: [...problems, ...selectProblems, ...classProblems], drawn, selected, classes, files, kind: 'run' };
};

/** Every layer's data in WGS 84, as the map draws it. */
export const drawnLayers = (data, layers) => Object.fromEntries(layers.map((l) => {
  const value = data[l.file];
  // A grid is drawn as one square per cell
  const asFeatures = value?.type === 'AsciiGrid' ? { type: 'FeatureCollection', features: gridCells(value) } : value;
  return [l.file, toWgs84(asFeatures, l.crs)];
}));
