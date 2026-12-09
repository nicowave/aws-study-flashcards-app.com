// Raster layers for map steps: a grid of cells, each holding one number, in the
// Esri ASCII grid format (.asc), which GDAL reads as "AAIGrid" and QGIS opens like
// any raster. A small text format, so a learner can read and fix its header:
//
//   ncols 4            cells across
//   nrows 3            cells down
//   xllcorner 442000   the grid's lower-left corner (xllcenter: the lower-left cell's centre)
//   yllcorner 145500
//   cellsize 100       one cell's width and height, in the CRS's units
//   NODATA_value -9999 the number that means "no value here" (optional)
//   12.5 13.1 ...      then the values, top row (north) first
//
// Header names are read in any case, as GDAL does. Without a NODATA_value line no
// number is NoData. The coordinates are in the layer's CRS ("crs" in map.json,
// projection.js): the format itself carries none (GDAL reads a .prj beside it).
//
// Reclassify follows QGIS's "Reclassify by table" (QGIS 3.44 manual, read
// 2026-12-09): rows [min, max, value], null for an open end (QGIS's -inf / inf),
// the default range boundaries "min < value <= max", and a value in no range keeps
// its original value (the default, "Use NoData when no range matches value" off).
// When ranges overlap, the first matching row wins here.
//
// Slope follows Horn's method, the default of GDAL's slope tool (Raster ► Analysis ►
// Slope): degrees from the 3 × 3 cells around each cell. Like GDAL without
// "Compute edges", edge cells and cells next to NoData get NoData.

export const RASTER_FILE = /\.asc$/i;

const HEADER_KEYS = ['ncols', 'nrows', 'xllcorner', 'xllcenter', 'yllcorner', 'yllcenter', 'cellsize', 'nodata_value'];

/** Reads an .asc file: { value: grid } or { error: { message, line } }. */
export const parseAsciiGrid = (text) => {
  const lines = String(text).split(/\r?\n/);
  const header = {};
  let i = 0;
  for (; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    // A header line starts with a name; the values start with a number
    const m = /^([A-Za-z_]+)\s*(.*)$/.exec(line);
    if (!m) break;
    const key = m[1].toLowerCase();
    if (!HEADER_KEYS.includes(key)) return { error: { message: `"${m[1]}" isn't a header line of an ASCII grid (${HEADER_KEYS.join(', ')}).`, line: i + 1 } };
    const n = /^\S+$/.test(m[2]) ? Number(m[2]) : NaN;
    if (!Number.isFinite(n)) return { error: { message: `${m[1]} needs one number, not "${m[2]}".`, line: i + 1 } };
    if (key in header) return { error: { message: `${m[1]} is written twice.`, line: i + 1 } };
    header[key] = n;
  }
  for (const key of ['ncols', 'nrows', 'cellsize']) if (!(key in header)) return { error: { message: `The header needs ${key === 'cellsize' ? 'cellsize' : key}.`, line: 1 } };
  if (!('xllcorner' in header) && !('xllcenter' in header)) return { error: { message: 'The header needs xllcorner (or xllcenter).', line: 1 } };
  if (!('yllcorner' in header) && !('yllcenter' in header)) return { error: { message: 'The header needs yllcorner (or yllcenter).', line: 1 } };
  const { ncols, nrows, cellsize } = header;
  if (!Number.isInteger(ncols) || ncols < 1 || !Number.isInteger(nrows) || nrows < 1) return { error: { message: 'ncols and nrows must be whole numbers, 1 or more.', line: 1 } };
  if (!(cellsize > 0)) return { error: { message: 'cellsize must be more than 0.', line: 1 } };

  const values = [];
  let row = [];
  for (; i < lines.length; i += 1) {
    const words = lines[i].trim().split(/\s+/).filter(Boolean);
    for (const w of words) {
      const n = Number(w);
      if (!Number.isFinite(n)) return { error: { message: `"${w}" isn't a number.`, line: i + 1 } };
      row.push(n);
      if (row.length === ncols) { values.push(row); row = []; }
    }
  }
  const count = values.length * ncols + row.length;
  if (count !== ncols * nrows) return { error: { message: `The header says ${ncols} × ${nrows} = ${ncols * nrows} cells, but the file has ${count} values.`, line: lines.length } };
  const half = cellsize / 2;
  return {
    value: {
      type: 'AsciiGrid',
      ncols,
      nrows,
      cellsize,
      xllcorner: 'xllcorner' in header ? header.xllcorner : header.xllcenter - half,
      yllcorner: 'yllcorner' in header ? header.yllcorner : header.yllcenter - half,
      nodata: 'nodata_value' in header ? header.nodata_value : null,
      values,
    },
  };
};

export const isNoData = (grid, v) => v === null || (grid.nodata !== null && v === grid.nodata);

/** { min, max, cells, noData } over the cells that have a value. */
export const gridStats = (grid) => {
  let min = Infinity;
  let max = -Infinity;
  let noData = 0;
  for (const row of grid.values) {
    for (const v of row) {
      if (isNoData(grid, v)) { noData += 1; continue; }
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  const cells = grid.ncols * grid.nrows;
  return cells === noData ? { min: null, max: null, cells, noData } : { min, max, cells, noData };
};

/** The grid's extent, [west, south, east, north], in its own CRS. */
export const gridExtent = (g) => [g.xllcorner, g.yllcorner, g.xllcorner + g.ncols * g.cellsize, g.yllcorner + g.nrows * g.cellsize];

/** One polygon feature per cell, in the grid's CRS: { row, col (from 1, row 1 north), value (null for NoData) }. */
export const gridCells = (grid, extra = () => ({})) => {
  const out = [];
  const top = grid.yllcorner + grid.nrows * grid.cellsize;
  grid.values.forEach((rowValues, r) => {
    rowValues.forEach((v, c) => {
      const x0 = grid.xllcorner + c * grid.cellsize;
      const y1 = top - r * grid.cellsize;
      const x1 = x0 + grid.cellsize;
      const y0 = y1 - grid.cellsize;
      out.push({
        type: 'Feature',
        properties: { row: r + 1, col: c + 1, value: isNoData(grid, v) ? null : v, ...extra(v, r, c) },
        geometry: { type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] },
      });
    });
  });
  return out;
};

/** Problems with a reclass table, [] when it is usable: rows of [min | null, max | null, value]. */
export const reclassProblems = (table, where) => {
  if (!Array.isArray(table) || !table.length) return [`${where}: "reclass" needs a list of rows like [min, max, value].`];
  const out = [];
  table.forEach((r, i) => {
    const ok = Array.isArray(r) && r.length === 3 && [r[0], r[1]].every((n) => n === null || Number.isFinite(n)) && Number.isFinite(r[2]);
    if (!ok) out.push(`${where}: reclass row ${i + 1} should be [min, max, value], numbers or null for an open end.`);
    else if (r[0] !== null && r[1] !== null && r[0] >= r[1]) out.push(`${where}: reclass row ${i + 1} has a min (${r[0]}) that isn't below its max (${r[1]}).`);
  });
  return out;
};

const inRange = ([min, max], v) => (min === null || min < v) && (max === null || v <= max);

/**
 * QGIS's Reclassify by table with its defaults: { values (a new grid's values; a
 * cell in no range keeps its value, NoData stays NoData), classOf(v) (the row's
 * value or undefined), unmatched (cells in no range) }.
 */
export const reclassify = (grid, table) => {
  const classOf = (v) => table.find((r) => inRange(r, v))?.[2];
  let unmatched = 0;
  const values = grid.values.map((row) => row.map((v) => {
    if (isNoData(grid, v)) return v;
    const k = classOf(v);
    if (k === undefined) { unmatched += 1; return v; }
    return k;
  }));
  return { values, classOf, unmatched };
};

/** Slope in degrees by Horn's method, as a grid of the same shape (NoData -9999 at edges and beside NoData). */
export const slopeGrid = (grid) => {
  const NODATA = -9999;
  const { ncols, nrows, cellsize } = grid;
  const at = (r, c) => grid.values[r][c];
  const values = grid.values.map((row, r) => row.map((v, c) => {
    if (r === 0 || c === 0 || r === nrows - 1 || c === ncols - 1) return NODATA;
    const z = [];
    for (let dr = -1; dr <= 1; dr += 1) for (let dc = -1; dc <= 1; dc += 1) z.push(at(r + dr, c + dc));
    if (z.some((x) => isNoData(grid, x))) return NODATA;
    const [a, b, cc, d, , f, g, h, k] = z;
    const dzdx = ((cc + 2 * f + k) - (a + 2 * d + g)) / (8 * cellsize);
    const dzdy = ((g + 2 * h + k) - (a + 2 * b + cc)) / (8 * cellsize);
    return Number(((Math.atan(Math.hypot(dzdx, dzdy)) * 180) / Math.PI).toFixed(1));
  }));
  return { ...grid, nodata: NODATA, values };
};

/** An .asc file's text for a grid (the format the learner edits). */
export const writeAsciiGrid = (grid, { decimals = 1 } = {}) => [
  `ncols ${grid.ncols}`,
  `nrows ${grid.nrows}`,
  `xllcorner ${grid.xllcorner}`,
  `yllcorner ${grid.yllcorner}`,
  `cellsize ${grid.cellsize}`,
  ...(grid.nodata === null ? [] : [`NODATA_value ${grid.nodata}`]),
  ...grid.values.map((row) => row.map((v) => (Number.isInteger(v) ? String(v) : v.toFixed(decimals))).join(' ')),
].join('\n').concat('\n');

// Colours for a value between min and max: low green, middle yellow, high brown
const RAMP = [[0, [26, 152, 80]], [0.5, [254, 224, 139]], [1, [140, 81, 10]]];
export const rampColor = (v, min, max) => {
  const t = max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0.5;
  const i = t <= 0.5 ? 0 : 1;
  const [t0, c0] = RAMP[i];
  const [t1, c1] = RAMP[i + 1];
  const u = (t - t0) / (t1 - t0);
  return `#${c0.map((x, j) => Math.round(x + (c1[j] - x) * u).toString(16).padStart(2, '0')).join('')}`;
};
export const CLASS_COLORS = ['#2563eb', '#facc15', '#b45309', '#16a34a', '#9333ea', '#db2777'];
export const UNMATCHED_COLOR = '#9ca3af';
