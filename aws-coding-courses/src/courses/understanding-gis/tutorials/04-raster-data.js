// Tutorial 4: raster data. Grids of cells, resolution, extent and NoData, read and
// fixed in an Esri ASCII grid (.asc, the text raster format GDAL calls AAIGrid; the
// engine reads it in engine/map/raster.js), then a flood-risk reclassification as
// QGIS's Reclassify by table does it, slope, and QGIS's terrain tools.
//
// Facts read on 2026-12-09:
// - GDAL, AAIGrid driver (doc source, OSGeo/gdal on GitHub): "the ASCII interchange
//   format for Arc/Info Grid ... an ASCII file, plus sometimes an associated .prj
//   file"; projections are read only if a .prj file is available; "The NODATA value
//   for the grid read is also preserved when available".
// - QGIS 3.44 manual (QGIS-Documentation, branch release_3.44, read from its source):
//   Reclassify by table: a table of Minimum, Maximum and Value; "-inf" and "inf" for
//   open ends; Range boundaries default "min < value <= max"; "Use NoData when no range
//   matches value" off by default, in which case "the original value is kept".
//   GDAL Slope (Raster ► Analysis): degrees or percent, Horn's formula by default,
//   "Compute edges" off by default; "Ratio of vertical units to horizontal" for units
//   that differ. GDAL Hillshade (Raster ► Analysis): azimuth and altitude of the light.
//   QGIS Hillshade: values from 0 (complete shadow) to 255 (complete sun). Add Raster
//   Layer: Layer ► Add Layer ► Add Raster Layer… (Ctrl+Shift+R). Layer ► Set CRS of
//   layer(s). Raster Layer Properties ► Information: pixel size, number of columns,
//   rows and no-data values; Symbology: Singleband pseudocolor. Raster ► Raster
//   Calculator.
// - Numbers in the text are computed in this file from the grid and pinned by
//   04-raster-data.test.js.
// Re-read them when editing this tutorial: QGIS 4 changes menus, and the LTR moves on.
//
// The elevation is made up for "Sample Town" (low along the river trail, a hill under
// Hill Park), on a real grid in NAD83 / Maryland (EPSG:26985) metres, so Tutorial 3's
// CRS lesson carries on.
import { project, WGS84 } from '../../../engine/map/projection';
import { parseAsciiGrid, writeAsciiGrid, gridStats, gridCells, reclassify, slopeGrid, isNoData } from '../../../engine/map/raster';
import { turf } from '../../../engine/map/geometry';

const ATTRIBUTION = 'Made-up sample data for this course';
const CRS = 'EPSG:26985';

const feature = (properties, geometry) => ({ type: 'Feature', properties, geometry });
const collection = (features) => `${JSON.stringify({ type: 'FeatureCollection', features }, null, 2)}\n`;
const close = (ring) => [...ring, ring[0]];

// The town's vector layers (as Tutorial 3 left them)
const RIVERSIDE = close([[-76.497, 38.976], [-76.488, 38.976], [-76.488, 38.982], [-76.497, 38.982]]);
const POND = close([[-76.4945, 38.98], [-76.4945, 38.9812], [-76.4915, 38.9812], [-76.4915, 38.98]]);
const HILL = close([[-76.481, 38.984], [-76.476, 38.984], [-76.476, 38.988], [-76.481, 38.988]]);
const TRAIL = [[-76.502, 38.974], [-76.492, 38.979], [-76.484, 38.981], [-76.478, 38.986]];
const PARKS = collection([
  feature({ name: 'Riverside Park', opened: 1987, dogs_allowed: true }, { type: 'Polygon', coordinates: [RIVERSIDE, POND] }),
  feature({ name: 'Hill Park', opened: 2011, dogs_allowed: false }, { type: 'Polygon', coordinates: [HILL] }),
]);
const TRAILS = collection([feature({ name: 'River Trail', surface: 'gravel' }, { type: 'LineString', coordinates: TRAIL })]);

// --- The elevation grid: 100 m cells over the town --------------------------------------
const CELL = 100;
const [X0, Y0] = project([-76.504, 38.971], WGS84, CRS).map((n) => Math.floor(n / CELL) * CELL);
const NCOLS = 24;
const NROWS = 20;
const NODATA = -9999;
const trailLine = turf.lineString(TRAIL);
const pond = turf.polygon([POND]);
const elevationAt = (lonLat) => {
  const fromRiver = turf.pointToLineDistance(lonLat, trailLine, { units: 'kilometers' });
  const fromHill = turf.distance(lonLat, [-76.4785, 38.986], { units: 'kilometers' });
  return 1.2 + 7 * Math.min(fromRiver, 1.6) + 30 * Math.exp(-((fromHill / 0.45) ** 2));
};
const VALUES = [];
for (let r = 0; r < NROWS; r += 1) {
  const row = [];
  for (let c = 0; c < NCOLS; c += 1) {
    // The cell's centre, from the top (north) row down
    const centre = project([X0 + (c + 0.5) * CELL, Y0 + (NROWS - r - 0.5) * CELL], CRS, WGS84);
    const inPond = turf.booleanPointInPolygon(centre, pond) || turf.distance(centre, [-76.493, 38.9806], { units: 'meters' }) < 75;
    row.push(inPond ? NODATA : Number(elevationAt(centre).toFixed(1)));
  }
  VALUES.push(row);
}
const DEM = { type: 'AsciiGrid', ncols: NCOLS, nrows: NROWS, xllcorner: X0, yllcorner: Y0, cellsize: CELL, nodata: NODATA, values: VALUES };
const DEM_ASC = writeAsciiGrid(DEM);
const STATS = gridStats(DEM);
// The broken files of the practice steps
const DEM_BAD_NODATA = DEM_ASC.replace(`NODATA_value ${NODATA}`, 'NODATA_value -999');
const DEM_BAD_CELLSIZE = DEM_ASC.replace(`cellsize ${CELL}`, 'cellsize 10');

// --- Flood risk: QGIS's Reclassify by table -------------------------------------------
const FLOOD_TABLE = [[null, 3, 1], [3, 10, 2], [10, null, 3]];
const GAP_TABLE = [[null, 3, 1], [4, 10, 2], [10, null, 3]];
const EXPECTED_CLASSES = reclassify(DEM, FLOOD_TABLE).values;
const GAP_CELLS = reclassify(DEM, GAP_TABLE).unmatched;
const countClass = (k) => EXPECTED_CLASSES.flat().filter((v) => v === k).length;
const FLOOD_CELLS = countClass(1);

// --- Slope, as GDAL's slope tool makes it (Horn, edges NoData) --------------------------
const SLOPE = slopeGrid(DEM);
const SLOPE_ASC = writeAsciiGrid(SLOPE);
const SLOPE_STATS = gridStats(SLOPE);

const layer = (file, name, extra = {}) => ({ file, name, crs: CRS, ...extra });
const doc = (layers) => `${JSON.stringify({ title: 'Sample Town', layers }, null, 2)}\n`;
const VECTORS = [
  { file: 'trails.geojson', name: 'Trails', color: '#7c3aed' },
  { file: 'parks.geojson', name: 'Parks', color: '#2e7d32', attribution: ATTRIBUTION },
];
const MAP_DEM = doc([...VECTORS, layer('elevation.asc', 'Elevation (m)')]);
const mapFlood = (table) => doc([...VECTORS, layer('elevation.asc', 'Flood risk', { reclass: table })]);
const MAP_SLOPE = doc([...VECTORS, layer('slope.asc', 'Slope (degrees)')]);
const demFiles = (asc, map) => [
  { path: 'elevation.asc', starter: asc },
  { path: 'map.json', starter: map },
  { path: 'trails.geojson', starter: TRAILS },
  { path: 'parks.geojson', starter: PARKS },
];

const unreadable = ({ errors, problems }) => {
  if (errors.length) {
    const e = errors[0];
    return `${e.file} can't be read${e.line ? ` (line ${e.line})` : ''}: ${e.message}`;
  }
  if (problems.length) return problems[0];
  return null;
};
// The learner may only touch the header: the cell values stay the surveyed ones
const sameValues = (grid) => JSON.stringify(grid.values) === JSON.stringify(VALUES);
const demIn = (data) => (data['elevation.asc']?.type === 'AsciiGrid' ? data['elevation.asc'] : null);

const rasterData = {
  slug: 'raster-data',
  number: 4,
  title: 'Raster data: grids, cells and elevation',
  situation: 'The town wants a flood-risk map before the spring rains. The county\'s elevation file arrives as a grid of numbers, and the first time you open it the whole town is one flat colour and squeezed into a corner. You fix its header, mark what is low ground, and read slope from it, the way flood planners and site engineers do.',
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['raster vs vector', 'resolution', 'NoData', 'reclassify', 'slope'],
  aws: [],
  overview: 'Read an elevation grid, fix its NoData and its cell size, reclassify it into flood risk, and read slope.',
  steps: [
    {
      id: 'cells-not-features',
      kind: 'read',
      runtime: 'map',
      title: 'A raster is a grid of cells',
      minutes: 7,
      body: `So far every layer was **vector** data: points, lines and polygons with attributes. Some things don't come in shapes: height, rainfall, temperature, a satellite photo. They vary everywhere, so a GIS stores them as a **raster**: a grid of equal square **cells** (or **pixels**), each holding one number.

| | Vector | Raster |
|---|---|---|
| Stores | Shapes and their attributes | One value per cell |
| Good for | Parks, roads, buildings | Elevation, rainfall, land cover, imagery |
| Detail set by | The shape's vertices | The cell size (**resolution**) |

The map shows a **DEM** (digital elevation model) of Sample Town: ${NCOLS} × ${NROWS} cells of ${CELL} m, each holding the ground's height in metres. Select a cell to read its row, column and value, the way QGIS's *Identify* tool reads a raster.

It's stored in \`elevation.asc\`, an **Esri ASCII grid**, a text raster format any GIS reads. Its header says where the grid sits and how big its cells are; the numbers follow, the top (north) row first:

\`\`\`
ncols ${NCOLS}             cells across
nrows ${NROWS}             cells down
xllcorner ${X0}      lower-left corner, easting (metres, EPSG:26985)
yllcorner ${Y0}      lower-left corner, northing
cellsize ${CELL}          each cell is ${CELL} m by ${CELL} m
NODATA_value ${NODATA}  this number means "no value here"
\`\`\`

**NoData** marks cells with no measurement, here the Duck Pond, whose water surface the survey skipped. A GIS leaves those cells out of colours and statistics. It isn't zero: zero would be a real height, sea level.

> **Analogy:** a raster is like a sheet of graph paper with a number written in every square. The header tells you which sheet of the town it is and how big the squares are.

Look at the numbers: low (green) along the river trail, rising to ${STATS.max.toFixed(1)} m on the hill under Hill Park.`,
      files: demFiles(DEM_ASC, MAP_DEM),
      scenario: {},
    },
    {
      id: 'fix-nodata',
      kind: 'try',
      runtime: 'map',
      title: 'Tell the grid which number means NoData',
      minutes: 6,
      task: `This copy of the county file has a typo in its header: \`NODATA_value -999\`, while the pond cells hold **-9999**. So the GIS treats -9999 as a real height, 10 km below sea level. The colour ramp now runs from -9999 to ${STATS.max.toFixed(1)}, and the whole town, between 1 and ${Math.ceil(STATS.max)} m, gets the same colour.

Fix the header of \`elevation.asc\` so the pond cells count as NoData. Change only that line: the cell values are the survey's, and they're right.`,
      hint: `Make the header line read \`NODATA_value ${NODATA}\`.`,
      files: demFiles(DEM_BAD_NODATA, MAP_DEM),
      solution: { 'elevation.asc': DEM_ASC },
      scenario: {},
      check: ({ data, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const g = demIn(data);
        if (!g) return 'elevation.asc should still be an ASCII grid.';
        if (!sameValues(g)) return 'The cell values changed. Put them back as they were: only the header line needs fixing.';
        if (g.cellsize !== CELL || g.xllcorner !== X0 || g.yllcorner !== Y0 || g.ncols !== NCOLS || g.nrows !== NROWS) return 'Only NODATA_value needs to change: keep the other header lines as they were.';
        if (g.nodata === null) return 'There is no NODATA_value line now, so -9999 counts as a real height again. Put the line back, with the right number.';
        if (g.nodata !== NODATA) return `NODATA_value is ${g.nodata}, but the pond cells hold ${NODATA}. Make them the same.`;
        return true;
      },
      success: `Now the pond cells are left out, and the colours run from ${STATS.min.toFixed(1)} to ${STATS.max.toFixed(1)} m: the river and the hill show again. One wrong number in the header made the whole grid unreadable, and nothing in the cells was wrong.`,
    },
    {
      id: 'fix-cellsize',
      kind: 'try',
      runtime: 'map',
      title: 'Give the cells their real size',
      minutes: 6,
      task: `Another copy came with \`cellsize 10\`. The county's note says the grid has **${CELL} m cells**. With 10, the same ${NCOLS} × ${NROWS} values are squeezed into a patch ${NCOLS * 10} m by ${NROWS * 10} m in the town's south-west corner, so the elevation no longer lines up with the parks and the trail.

Fix the header of \`elevation.asc\` so each cell is ${CELL} m. The corner (xllcorner, yllcorner) is right: the grid grows north and east from it.`,
      hint: `Make the header line read \`cellsize ${CELL}\`.`,
      files: demFiles(DEM_BAD_CELLSIZE, MAP_DEM),
      solution: { 'elevation.asc': DEM_ASC },
      scenario: {},
      check: ({ data, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const g = demIn(data);
        if (!g) return 'elevation.asc should still be an ASCII grid.';
        if (!sameValues(g)) return 'The cell values changed. Put them back: only the header needs fixing.';
        if (g.xllcorner !== X0 || g.yllcorner !== Y0) return 'The corner moved. It was right: put xllcorner and yllcorner back and change cellsize instead.';
        if (g.ncols !== NCOLS || g.nrows !== NROWS) return 'ncols and nrows were right: the file still has the same cells.';
        if (g.nodata !== NODATA) return `Keep NODATA_value ${NODATA}.`;
        if (g.cellsize !== CELL) return `cellsize is ${g.cellsize}: the grid covers ${Math.round(NCOLS * g.cellsize)} m by ${Math.round(NROWS * g.cellsize)} m. The note says ${CELL} m cells.`;
        return true;
      },
      success: `The grid covers ${NCOLS * CELL / 1000} km by ${NROWS * CELL / 1000} km again, under the parks and the trail. A raster's header is its georeferencing: where it starts and how big its cells are. Get either wrong and good data lands in the wrong place.`,
    },
    {
      id: 'cells-and-slope',
      kind: 'answer',
      title: 'Count with cells',
      minutes: 6,
      body: 'Type each answer as a number.',
      questions: [
        { q: `Each cell is ${CELL} m by ${CELL} m. How many square metres does one cell cover?`, answer: CELL * CELL, unit: 'm²', explain: `${CELL} × ${CELL} = ${(CELL * CELL).toLocaleString('en-US')} m², which is one hectare. Halve the cell size and you need four times as many cells for the same area.` },
        { q: `The grid has ${NCOLS} columns and ${NROWS} rows. How many square kilometres does it cover?`, answer: (NCOLS * NROWS * CELL * CELL) / 1e6, tolerance: 0.001, unit: 'km²', hint: `${NCOLS} × ${NROWS} cells, each 0.01 km².`, explain: `${NCOLS * NROWS} cells × 0.01 km² = ${(NCOLS * NROWS * CELL * CELL) / 1e6} km².` },
        { q: 'Two cells side by side are 100 m apart (centre to centre) and hold **21.4** and **27.4** m. What is the slope between them, in percent?', answer: 6, tolerance: 0.05, unit: '%', hint: 'Rise ÷ run × 100: (27.4 − 21.4) ÷ 100 × 100.', explain: 'A 6 m rise over 100 m is 6 %, about 3.4°. Slope in percent is rise over run; in degrees it is the angle whose tangent is rise over run.' },
        { q: 'A DEM\'s heights are in **US survey feet**, but its cells are in **metres**. The slope tool asks for the ratio of vertical units to horizontal units. What number do you give it, to four decimals? (1 US survey foot = 1200 ÷ 3937 m.)', answer: 0.3048, tolerance: 0.0001, explain: '1200 ÷ 3937 ≈ 0.3048. Without it, every height would be read as metres, and every slope would come out more than three times too steep.' },
      ],
    },
    {
      id: 'flood-risk',
      kind: 'try',
      runtime: 'map',
      title: 'Reclassify the heights into flood risk',
      minutes: 8,
      task: `The town's rule: ground **at or below 3 m** is *high flood risk* (class 1), **above 3 m up to 10 m** is *medium* (class 2), **above 10 m** is *low* (class 3). In \`map.json\`, the elevation layer has a \`"reclass"\` table, the same three columns as QGIS's **Reclassify by table**: \`[min, max, new value]\`, with \`null\` for an open end (QGIS writes \`-inf\` and \`inf\`).

Like QGIS by default, a row matches when **min < value ≤ max**, and a cell that fits no row **keeps its original height**. Someone typed \`4\` where the medium row should start, so the ${GAP_CELLS} cells between 3 and 4 m fit no row and stay grey (see the notice on the map). Fix the table so every cell gets a class.`,
      hint: 'The medium row should start where the high-risk row ends: `[3, 10, 2]`. With min < value ≤ max, a cell at exactly 3.0 m goes to the first row, and a cell at 3.1 m to the second.',
      files: [
        { path: 'map.json', starter: mapFlood(GAP_TABLE) },
        { path: 'elevation.asc', starter: DEM_ASC },
        { path: 'trails.geojson', starter: TRAILS },
        { path: 'parks.geojson', starter: PARKS },
      ],
      solution: { 'map.json': mapFlood(FLOOD_TABLE) },
      scenario: {},
      check: ({ data, errors, problems, layers }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const g = demIn(data);
        if (!g || !sameValues(g) || g.nodata !== NODATA) return 'elevation.asc should stay as it was: the classes come from map.json\'s "reclass" table.';
        const l = layers.find((x) => x.file === 'elevation.asc');
        if (!l) return 'map.json should still list elevation.asc as a layer.';
        if (!l.reclass) return 'The elevation layer has no "reclass" table now. Put it back and fix its rows.';
        const { values, unmatched } = reclassify(g, l.reclass);
        if (unmatched) return `${unmatched} cell${unmatched > 1 ? 's' : ''} still fit no row, so ${unmatched > 1 ? 'they keep their' : 'it keeps its'} height instead of a class. Leave no gap between one row's max and the next row's min.`;
        for (let r = 0; r < NROWS; r += 1) {
          for (let c = 0; c < NCOLS; c += 1) {
            const v = VALUES[r][c];
            if (isNoData(DEM, v)) continue;
            if (values[r][c] !== EXPECTED_CLASSES[r][c]) return `A cell at ${v} m is in class ${values[r][c]}, but the rule puts it in class ${EXPECTED_CLASSES[r][c]}: at or below 3 m is 1, above 3 up to 10 m is 2, above 10 m is 3.`;
          }
        }
        return true;
      },
      success: `Every cell has a class: ${FLOOD_CELLS} cells, ${FLOOD_CELLS} hectares, are high flood risk. In QGIS the same gap would pass without an error: the gap cells keep heights such as 3.6, which look like a fourth class nobody asked for. Check a reclassified raster's values (its histogram or Identify) before you share it.`,
    },
    {
      id: 'slope',
      kind: 'read',
      runtime: 'map',
      title: 'Slope: a raster made from a raster',
      minutes: 5,
      body: `Rasters are good at calculations on every cell at once. **Slope** is one: for each cell, how steep the ground is, worked out from the heights of the 8 cells around it. This map is the slope of the elevation grid, in degrees, made the way GDAL's slope tool makes it (QGIS's **Raster ► Analysis ► Slope**), with **Horn's method**, its default.

Select a few cells. Flat cells by the river are under 1°; the hill's flanks reach about **${SLOPE_STATS.max.toFixed(1)}°**. Two things to notice:

- **The edges are empty (NoData).** A cell on the edge has no neighbours on one side, so GDAL leaves it out unless you tick *Compute edges*. So does the ring around the pond, beside the pond's NoData.
- **Units must match.** Slope divides a height difference by a distance. Heights in feet over cells in metres need the ratio you worked out (0.3048), or every slope comes out wrong.

A **hillshade** is the other everyday terrain raster: the ground lit by an imaginary sun, from 0 (full shadow) to 255 (full sun). It is only for looking at relief; never measure with it.`,
      files: [
        { path: 'slope.asc', starter: SLOPE_ASC },
        { path: 'map.json', starter: MAP_SLOPE },
        { path: 'trails.geojson', starter: TRAILS },
        { path: 'parks.geojson', starter: PARKS },
      ],
      scenario: {},
    },
    {
      id: 'check-yourself',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        { q: 'Which would you store as a raster rather than as vector data?', options: ['The town\'s parcel boundaries', 'Ground elevation across the county', 'Bus stop locations', 'The river trail'], answer: 1, explain: 'Elevation varies everywhere, so it is a value per cell. Parcels, stops and trails are shapes with attributes: vector data.' },
        { q: 'A DEM has 10 m cells. What does "resolution" mean here?', options: ['It is accurate to 10 cm', 'Each cell covers 10 m by 10 m on the ground', 'It has 10 rows', 'It was made in 2010'], answer: 1, explain: 'Resolution is the cell size. Anything smaller than a cell is averaged away.' },
        { q: 'A cell holds the grid\'s NODATA_value. What does that mean?', options: ['The ground is at sea level', 'Nothing was measured there; leave it out of colours and statistics', 'The cell is a water body', 'The file is broken'], answer: 1, explain: 'NoData means "no value", not zero. Here it marks the pond, but it can mean anything the survey skipped.' },
        { q: 'With QGIS\'s Reclassify by table defaults, what happens to a cell whose value fits no row of the table?', options: ['It becomes NoData', 'It keeps its original value', 'It gets the last row\'s value', 'The tool stops with an error'], answer: 1, explain: 'By default "Use NoData when no range matches value" is off, so the original value is kept. Tick it, or leave no gaps, to avoid stray values.' },
        { q: 'With the default range boundaries (min < value ≤ max), rows [-inf, 3, 1] and [3, 10, 2]: which class does a cell of exactly 3.0 m get?', options: ['1', '2', 'Both', 'Neither'], answer: 0, explain: '3.0 is not more than 3, so it fails the second row\'s "min < value"; it is ≤ 3, so the first row takes it.' },
        { q: 'You run Slope on a DEM and the outer ring of cells is empty. Why?', options: ['The DEM is in the wrong CRS', 'Edge cells lack neighbours on one side; GDAL leaves them out unless you tick Compute edges', 'Slope only works on flat ground', 'The Z factor is wrong'], answer: 1, explain: 'Horn\'s method uses the 8 neighbours. Compute edges fills the edge cells with an estimate.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'gis4-raster', front: 'Raster', back: 'A grid of equal cells (pixels), each holding one value. For things that vary everywhere: elevation, rainfall, imagery.', tags: ['raster'], difficulty: 'easy' },
        { id: 'gis4-resolution', front: 'Resolution of a raster', back: 'Its cell size: 10 m means each cell covers 10 m by 10 m. Halving it means four times as many cells.', tags: ['raster'], difficulty: 'easy' },
        { id: 'gis4-dem', front: 'DEM', back: 'Digital elevation model: a raster whose cell values are ground heights.', tags: ['raster', 'terrain'], difficulty: 'easy' },
        { id: 'gis4-nodata', front: 'NoData', back: 'The value that means "nothing measured here". Left out of colours and statistics. Not zero.', tags: ['raster'], difficulty: 'medium' },
        { id: 'gis4-asc', front: 'Esri ASCII grid (.asc)', back: 'A text raster: a header (ncols, nrows, xllcorner, yllcorner, cellsize, NODATA_value), then the values, top row first. CRS in a .prj beside it, if any.', tags: ['formats'], difficulty: 'medium' },
        { id: 'gis4-reclass', front: 'QGIS Reclassify by table: defaults', back: 'Rows of min, max, new value; a row matches when min < value ≤ max; a value in no row keeps its original value.', tags: ['QGIS'], difficulty: 'hard' },
        { id: 'gis4-slope', front: 'How Slope works', back: 'For each cell, from the heights of its 8 neighbours (Horn\'s method by default). Edge cells are NoData unless "Compute edges" is on.', tags: ['terrain'], difficulty: 'medium' },
        { id: 'gis4-zfactor', front: 'Heights in feet, cells in metres', back: 'Give the slope tool the ratio of vertical to horizontal units (0.3048 for US survey feet over metres), or slopes come out wrong.', tags: ['terrain'], difficulty: 'hard' },
        { id: 'gis4-hillshade', front: 'Hillshade', back: 'The ground lit by an imaginary sun, 0 (shadow) to 255 (sun). For seeing relief, never for measuring.', tags: ['terrain'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: terrain in QGIS',
      minutes: 30,
      body: `QGIS 3.44 LTR again, with the same elevation grid.

**1. Get the data.** Download the files below into \`gis-course/tutorial-4\`.

**2. Add the raster.** **Layer ► Add Layer ► Add Raster Layer…** (\`Ctrl\`+\`Shift\`+\`R\`), choose \`elevation.asc\`, **Add**. An ASCII grid carries no CRS unless a \`.prj\` file sits beside it, so give it one: select the layer, **Layer ► Set CRS of layer(s)**, **EPSG:26985**, as in Tutorial 3. Add \`parks.geojson\` too: it should line up with the grid.

**3. Read its properties.** Double-click the layer ► **Information**. Find the pixel size (${CELL} × ${CELL}), the number of columns and rows (${NCOLS} × ${NROWS}) and the no-data value (${NODATA}).

**4. Colour it.** **Symbology** ► render type **Singleband pseudocolor**, pick a colour ramp, **Apply**. Use **Identify Features** on a few cells: QGIS shows each cell's value.

**5. Make a hillshade.** **Raster ► Analysis ► Hillshade…**, input *elevation*, **Run**. Drag *Hillshade* below *elevation* and set *elevation*'s **Opacity** to about 50 % (Symbology ► Layer Rendering): the terrain now has relief.

**6. Make a slope layer.** **Raster ► Analysis ► Slope…**, input *elevation*, **Run**. Identify a few cells and compare them with the practice map. Then run it again with **Compute edges** ticked and see the outer ring fill in.

**7. Reclassify into flood risk.** In the **Processing Toolbox** (\`Ctrl\`+\`Alt\`+\`T\`) open **Reclassify by table**. Input *elevation*; in **Reclassification table** add three rows: \`-inf\`, \`3\`, \`1\` · \`3\`, \`10\`, \`2\` · \`10\`, \`inf\`, \`3\`. Leave **Range boundaries** on *min < value <= max*. **Run**, then colour the result with **Paletted/Unique values**.

**8. Save the project** next to the data.`,
      downloads: [
        { filename: 'elevation.asc', label: 'elevation.asc (100 m cells, EPSG:26985)', content: () => DEM_ASC },
        { filename: 'parks.geojson', label: 'parks.geojson', content: () => PARKS },
      ],
      checklist: [
        'elevation.asc is in QGIS with its CRS set to EPSG:26985, under the parks',
        'The Information tab shows 100 × 100 pixels, 24 columns, 20 rows and NoData -9999',
        'The DEM is coloured with Singleband pseudocolor over a hillshade',
        'A slope layer, and a second one with Compute edges',
        'A flood-risk raster with three classes and no stray values',
        'The project is saved next to the data',
      ],
    },
  ],
};

// For the tests: the grid, the tables and the numbers the text quotes
export const facts = { DEM, DEM_ASC, VALUES, STATS, SLOPE_STATS, FLOOD_TABLE, GAP_TABLE, GAP_CELLS, FLOOD_CELLS, EXPECTED_CLASSES, X0, Y0, NCOLS, NROWS, CELL, NODATA, gridCells, parseAsciiGrid };

export default rasterData;
