// The map practice runtime (runtime: 'map'): reading data files, the map
// document's layer order, geometry checks, the page Leaflet draws, and the
// Leaflet files a course build ships.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { JSDOM, VirtualConsole } from 'jsdom';
import { readDataFile, readMapFiles, layersOf, featuresOf, mapCheckArgs, lineColumn, firstJsonError } from './mapFiles';
import { buildMapPage } from './mapPage';
import { shapeProblems, windingProblems, insideBox, areaKm2, turf } from './geometry';
import { leafletFiles } from './leafletPlugin';
import { LEAFLET_VERSION, LEAFLET_BANNER, usesMapRuntime } from './mapRuntime';
import { CRS_DEFS, crsCode, project, toWgs84, WGS84 } from './projection';
import { parseExpression, evaluate, selectByExpression } from './expression';
import { selectionsOf, metresBetween } from './selection';
import { classifyProblems, classifyFeatures, rangeIndex, luminance } from './classify';
import { parseAsciiGrid, gridStats, gridCells, gridExtent, reclassify, slopeGrid, writeAsciiGrid } from './raster';

const require = createRequire(import.meta.url);

// Sample data, made up: a park drawn as a rectangle in Washington, DC, and a point
const RING = [[-77.05, 38.886], [-77.009, 38.886], [-77.009, 38.892], [-77.05, 38.892], [-77.05, 38.886]];
const polygon = (coordinates, properties = { name: 'Sample Park' }) => ({ type: 'Feature', properties, geometry: { type: 'Polygon', coordinates } });
const collection = (...features) => JSON.stringify({ type: 'FeatureCollection', features }, null, 2);
const POINT = { type: 'Feature', properties: { name: 'Library', open: true }, geometry: { type: 'Point', coordinates: [-77.0365, 38.8895] } };

describe('reading data files', () => {
  it('reads GeoJSON and says where and why a file stops being JSON, the same in every browser', () => {
    expect(readDataFile('a.geojson', collection(POINT)).value.features).toHaveLength(1);
    const err = (text) => readDataFile('a.geojson', text).error;
    expect(err('{\n  "type": "FeatureCollection",\n  "features": [],\n}')).toMatchObject({ file: 'a.geojson', line: 3, message: expect.stringMatching(/no comma after the last item/) });
    expect(err('{\n  "features": [\n    1,\n  ]\n}')).toMatchObject({ line: 3, column: 6, message: expect.stringMatching(/closing \]/) });
    expect(err("{ 'type': 'Feature' }").message).toMatch(/double quotes/);
    expect(err('{ type: "Feature" }').message).toBe('Expected a name in double quotes, found "t".');
    expect(err('{ "a": 1 "b": 2 }').message).toMatch(/Is a comma missing\?/);
    expect(err('// layers\n{}')).toMatchObject({ line: 1, message: 'JSON has no comments.' });
    expect(err('{ "name": "Town\nLibrary" }')).toMatchObject({ line: 1, message: expect.stringMatching(/same line/) });
    expect(err('{ "a": [1, 2 }')).toMatchObject({ message: expect.stringMatching(/comma or a closing \]/) });
    expect(err('{ "a": 1')).toMatchObject({ message: expect.stringMatching(/closing \} is missing/) });
    expect(err('{ "a": tru }').message).toMatch(/Expected a value/);
    expect(err('  \n').message).toBe('The file is empty.');
  });

  it('agrees with JSON.parse on what is JSON', () => {
    for (const ok of ['{}', '[]', '{"a":[1,-2.5e3,true,false,null,"x\\n\\u00e9"]}', ' "text" ', '0']) {
      expect(() => JSON.parse(ok)).not.toThrow();
      expect(firstJsonError(ok)).toBe(null);
    }
    for (const bad of ['{,}', '[1,]', '{"a" 1}', '01', '{"a":1}}', '"\\x"', 'nul', '{"a":.5}']) {
      expect(() => JSON.parse(bad)).toThrow();
      expect(firstJsonError(bad)).not.toBe(null);
    }
  });

  it('turns a character offset into a line and column', () => {
    expect(lineColumn('ab\ncd\ne', 4)).toEqual({ line: 2, column: 2 });
  });

  it('reads every .geojson and .json file of a step, and only those', () => {
    const { data, errors } = readMapFiles({ 'a.geojson': collection(POINT), 'map.json': '{', 'notes.txt': 'x' });
    expect(Object.keys(data)).toEqual(['a.geojson', 'map.json']);
    expect(data['map.json']).toBe(null);
    expect(errors.map((e) => e.file)).toEqual(['map.json']);
  });

  it('finds features in a collection, a feature or a bare geometry', () => {
    expect(featuresOf(JSON.parse(collection(POINT, POINT)))).toHaveLength(2);
    expect(featuresOf(POINT)).toHaveLength(1);
    expect(featuresOf(POINT.geometry)[0].geometry.type).toBe('Point');
    expect(featuresOf([1, 2])).toEqual([]);
  });
});

describe('the map document (map.json)', () => {
  const files = { 'parks.geojson': collection(polygon([RING])), 'places.geojson': collection(POINT) };

  it('lists layers top first, as QGIS\'s Layers panel does, with names and colours', () => {
    const doc = JSON.stringify({ title: 'Downtown', layers: [{ file: 'places.geojson', name: 'Places', color: '#c2410c' }, { file: 'parks.geojson', name: 'Parks' }] });
    const all = { ...files, 'map.json': doc };
    const { title, layers, problems } = layersOf(all, readMapFiles(all).data);
    expect(title).toBe('Downtown');
    expect(layers.map((l) => l.name)).toEqual(['Places', 'Parks']);
    expect(layers[0].color).toBe('#c2410c');
    expect(problems).toEqual([]);
  });

  it('without a map.json, draws every .geojson in the step\'s order', () => {
    expect(layersOf(files, readMapFiles(files).data).layers.map((l) => l.file)).toEqual(['parks.geojson', 'places.geojson']);
  });

  it('says when map.json names a file the step doesn\'t have', () => {
    const all = { ...files, 'map.json': JSON.stringify({ layers: [{ file: 'roads.geojson' }, 'parks.geojson'] }) };
    const { layers, problems } = layersOf(all, readMapFiles(all).data);
    expect(layers.map((l) => l.file)).toEqual(['parks.geojson']);
    expect(problems).toEqual(['map.json names roads.geojson, which isn\'t one of this step\'s files.']);
  });

  it('gives a check the same parsed data the page draws', () => {
    const args = mapCheckArgs({ ...files, 'map.json': '{"layers": ["places.geojson"]}' });
    expect(args.layers.map((l) => l.file)).toEqual(['places.geojson']);
    expect(args.data['parks.geojson'].features[0].properties.name).toBe('Sample Park');
    expect(args.kind).toBe('run');
  });
});

describe('geometry for checks', () => {
  it('accepts a valid polygon and a point', () => {
    expect(shapeProblems(polygon([RING]))).toEqual([]);
    expect(shapeProblems(POINT)).toEqual([]);
  });

  it('names each common mistake', () => {
    expect(shapeProblems({ ...POINT, geometry: { type: 'Point', coordinates: [38.8895, -177.0365] } })[0]).toMatch(/longitude first/);
    expect(shapeProblems(polygon([RING.slice(0, -1)]))[0]).toMatch(/isn't closed/);
    expect(shapeProblems(polygon([RING.slice(0, 2)]))[0]).toMatch(/at least 4 positions/);
    expect(shapeProblems(polygon([[[-77.05, 38.886], [-77.009, 38.892], [-77.009, 38.886], [-77.05, 38.892], [-77.05, 38.886]]]))[0]).toMatch(/crosses itself/);
    expect(shapeProblems({ type: 'Feature', properties: {} })[0]).toMatch(/no "geometry"/);
    expect(shapeProblems({ type: 'Feature', geometry: { type: 'Circle', coordinates: [0, 0] } })[0]).toMatch(/not a GeoJSON geometry type/);
  });

  it('pins Turf\'s gap: booleanValid alone accepts a ring that crosses itself', () => {
    const bowtie = polygon([[[-77.05, 38.886], [-77.009, 38.892], [-77.009, 38.886], [-77.05, 38.892], [-77.05, 38.886]]]);
    expect(turf.booleanValid(bowtie)).toBe(true);
    expect(turf.kinks(bowtie).features).toHaveLength(1);
  });

  it('checks winding apart from validity (RFC 7946: outer counterclockwise, holes clockwise)', () => {
    const outer = [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]];
    const hole = [[1, 1], [1, 2], [2, 2], [2, 1], [1, 1]];
    expect(turf.booleanClockwise(outer)).toBe(false);
    expect(windingProblems(polygon([outer, hole]))).toEqual([]);
    expect(windingProblems(polygon([outer, [...hole].reverse()]))[0]).toMatch(/hole 1 runs counterclockwise/);
    expect(windingProblems(polygon([[...outer].reverse(), hole]))[0]).toMatch(/outer ring runs clockwise/);
    expect(windingProblems({ type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: [[[...outer].reverse()]] } })).toHaveLength(1);
    // Parsers SHOULD NOT reject the other winding, so shapeProblems doesn't
    expect(shapeProblems(polygon([[...outer].reverse(), hole]))).toEqual([]);
    expect(windingProblems(POINT)).toEqual([]);
  });

  it('judges place and size', () => {
    const park = polygon([RING]);
    expect(insideBox(park, [-77.12, 38.79, -76.9, 39.0])).toBe(true);
    expect(insideBox(polygon([RING.map(([x, y]) => [y, x])]), [-77.12, 38.79, -76.9, 39.0])).toBe(false);
    expect(areaKm2(park)).toBeGreaterThan(2.3);
    expect(areaKm2(park)).toBeLessThan(2.45);
  });
});

// The page, run in jsdom with the Leaflet files a build ships. jsdom has no
// layout: the map's size and zoom are 0 there, so these look at layers and
// the DOM, never at pixels (a real browser was checked in the trial).
const openMap = (files) => {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => errors.push(e.message));
  const { 'leaflet.js': js, 'leaflet.css': css } = leafletFiles();
  const dom = new JSDOM(buildMapPage({ files, leaflet: { js, css } }), { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole });
  return { window: dom.window, document: dom.window.document, errors };
};

describe('the map page', () => {
  it('draws each layer, top layer painted last, points as circles (no marker image)', () => {
    const files = {
      'parks.geojson': collection(polygon([RING])),
      'places.geojson': collection(POINT),
      'map.json': JSON.stringify({ title: 'Downtown', layers: [{ file: 'places.geojson', name: 'Places', color: '#c2410c' }, { file: 'parks.geojson', name: 'Parks', color: '#2e7d32' }] }),
    };
    const { window, document, errors } = openMap(files);
    expect(errors).toEqual([]);
    expect(window.__practiceLayers).toEqual([{ name: 'Places', features: 1 }, { name: 'Parks', features: 1 }]);
    const paths = [...document.querySelectorAll('.leaflet-overlay-pane path')];
    expect(paths.map((p) => p.getAttribute('stroke'))).toEqual(['#2e7d32', '#ffffff']); // the park first, the place over it
    expect(document.querySelector('.leaflet-marker-pane img')).toBe(null);
    expect([...document.querySelectorAll('.legend div')].map((d) => d.textContent)).toEqual(['Places', 'Parks']);
    expect(document.querySelector('.leaflet-control-scale')).not.toBe(null);
    window.close();
  });

  it('shows a feature\'s attributes when it is selected, as text', () => {
    const files = { 'places.geojson': collection({ ...POINT, properties: { name: '<b>Library</b>', open: true, closed_on: null } }) };
    const { window, document } = openMap(files);
    const layer = window.__practiceMap._layers;
    const marker = Object.values(layer).find((l) => l.feature);
    marker.openPopup();
    const popup = document.querySelector('.leaflet-popup-content');
    expect(popup.textContent).toContain('<b>Library</b>'); // shown, not run as HTML
    expect(popup.querySelector('b')).toBe(null);
    expect([...popup.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['name', 'open', 'closed_on']);
    expect(popup.textContent).toContain('NULL');
    window.close();
  });

  it('says on the map what is wrong with a file, and still draws the rest', () => {
    const files = {
      'parks.geojson': '{ "type": "FeatureCollection", "features": [], }',
      'places.geojson': collection(POINT),
      'roads.geojson': '{"type": "Feature", "properties": {}}',
    };
    const { window, document } = openMap(files);
    const notices = document.querySelector('#notices');
    expect(notices.hidden).toBe(false);
    expect(notices.textContent).toMatch(/parks\.geojson, line 1: A comma before a closing \} : JSON allows no comma after the last item/);
    expect(notices.textContent).toMatch(/roads\.geojson: feature 1 has no "geometry", so it isn't drawn/);
    expect(window.__practiceLayers.map((l) => l.name)).toContain('roads');
    expect(window.__practiceLayers).toEqual([{ name: 'places', features: 1 }, { name: 'roads', features: 0 }]);
    window.close();
  });

  it('keeps a file\'s text from closing the page\'s script', () => {
    const files = { 'places.geojson': collection({ ...POINT, properties: { name: '</script><script>window.hacked = 1</script>' } }) };
    const { window } = openMap(files);
    expect(window.hacked).toBe(undefined);
    expect(window.__practiceLayers[0].features).toBe(1);
    window.close();
  });
});

describe('coordinate reference systems (a layer\'s "crs")', () => {
  it('reads EPSG codes the way people write them, and only ones it knows', () => {
    expect(crsCode(undefined)).toBe(WGS84);
    expect(crsCode('EPSG:26985')).toBe('EPSG:26985');
    expect(crsCode('epsg:32618')).toBe('EPSG:32618');
    expect(crsCode(3857)).toBe('EPSG:3857');
    expect(crsCode('EPSG:9999')).toBe(null);
    expect(crsCode('UTM 18')).toBe(null);
  });

  it('projects to the values each system is defined by', () => {
    // UTM: the zone's central meridian (75 deg W for zone 18) on the equator is x 500 000 m, y 0
    const [x, y] = project([-75, 0], WGS84, 'EPSG:32618');
    expect(x).toBeCloseTo(500000, 3);
    expect(y).toBeCloseTo(0, 3);
    // Web Mercator: the antimeridian is half the sphere's circumference (radius 6 378 137 m) east
    expect(project([180, 0], WGS84, 'EPSG:3857')[0]).toBeCloseTo(Math.PI * 6378137, 3);
    // Maryland State Plane: its origin (77 deg W, 37 deg 40' N) is false easting 400 000 m, northing 0
    const [e, n] = project([-77, 37 + 2 / 3], WGS84, 'EPSG:26985');
    expect(e).toBeCloseTo(400000, 3);
    expect(n).toBeCloseTo(0, 3);
    // ... and the same place in US survey feet (1200 / 3937 m each)
    expect(project([-77, 37 + 2 / 3], WGS84, 'EPSG:2248')[0]).toBeCloseTo(400000 * 3937 / 1200, 0);
    for (const code of Object.keys(CRS_DEFS)) {
      const back = project(project([-76.49, 38.98], WGS84, code), code, WGS84);
      expect(back[0]).toBeCloseTo(-76.49, 8);
      expect(back[1]).toBeCloseTo(38.98, 8);
    }
  });

  it('reprojects a layer for the map and the check, and leaves the file\'s data as it was', () => {
    const at = project([-77.0365, 38.8895], WGS84, 'EPSG:26985');
    const file = collection({ ...POINT, geometry: { type: 'Point', coordinates: at } });
    const files = { 'places.geojson': file, 'map.json': JSON.stringify({ layers: [{ file: 'places.geojson', crs: 'EPSG:26985' }] }) };
    const args = mapCheckArgs(files);
    expect(args.problems).toEqual([]);
    expect(args.layers[0].crs).toBe('EPSG:26985');
    expect(args.data['places.geojson'].features[0].geometry.coordinates).toEqual(at);
    const [lon, lat] = args.drawn['places.geojson'].features[0].geometry.coordinates;
    expect(lon).toBeCloseTo(-77.0365, 8);
    expect(lat).toBeCloseTo(38.8895, 8);
    expect(toWgs84(null, 'EPSG:3857')).toBe(null);
  });

  it('names a CRS it doesn\'t know, and the layer is left out', () => {
    const files = { 'places.geojson': collection(POINT), 'map.json': JSON.stringify({ layers: [{ file: 'places.geojson', crs: 'EPSG:2283' }] }) };
    const args = mapCheckArgs(files);
    expect(args.layers).toEqual([]);
    expect(args.problems[0]).toMatch(/"crs": "EPSG:2283" for places\.geojson isn't one the practice map knows/);
  });

  it('on the map, says why metres read as degrees aren\'t drawn, and draws them once the layer has its crs', () => {
    const at = project([-77.0365, 38.8895], WGS84, 'EPSG:26985');
    const file = collection({ ...POINT, geometry: { type: 'Point', coordinates: at } });
    let { window, document, errors } = openMap({ 'places.geojson': file });
    expect(errors).toEqual([]);
    expect(document.querySelector('#notices').textContent).toMatch(/places\.geojson: feature 1 has coordinates outside longitude -180 to 180 and latitude -90 to 90, so it isn't drawn\. Are they metres or feet\?/);
    expect(window.__practiceLayers).toEqual([{ name: 'places', features: 0 }]);
    window.close();
    ({ window, document, errors } = openMap({ 'places.geojson': file, 'map.json': JSON.stringify({ layers: [{ file: 'places.geojson', crs: 'EPSG:26985' }] }) }));
    expect(errors).toEqual([]);
    expect(document.querySelector('#notices').hidden).toBe(true);
    expect(window.__practiceLayers).toEqual([{ name: 'places', features: 1 }]);
    window.close();
  });
});

describe('raster layers (Esri ASCII grids)', () => {
  const ASC = 'ncols 3\nnrows 2\nxllcorner 1000\nyllcorner 2000\ncellsize 10\nNODATA_value -9999\n1 2 3\n4 -9999 6\n';
  it('reads the header and the values, top row first', () => {
    const { value: g } = parseAsciiGrid(ASC);
    expect(g).toMatchObject({ type: 'AsciiGrid', ncols: 3, nrows: 2, xllcorner: 1000, yllcorner: 2000, cellsize: 10, nodata: -9999 });
    expect(g.values).toEqual([[1, 2, 3], [4, -9999, 6]]);
    expect(gridStats(g)).toEqual({ min: 1, max: 6, cells: 6, noData: 1 });
    expect(gridExtent(g)).toEqual([1000, 2000, 1030, 2020]);
    // headers in any case, a centre instead of a corner, values wrapped across lines
    const { value: c } = parseAsciiGrid('NCOLS 3\nNROWS 2\nXLLCENTER 1005\nYLLCENTER 2005\nCELLSIZE 10\n1 2\n3 4 5 6\n');
    expect([c.xllcorner, c.yllcorner, c.nodata]).toEqual([1000, 2000, null]);
    expect(c.values).toEqual([[1, 2, 3], [4, 5, 6]]);
  });

  it('says what is wrong, with the line', () => {
    expect(parseAsciiGrid(ASC.replace('1 2 3\n', '1 2\n')).error.message).toMatch(/3 × 2 = 6 cells, but the file has 5 values/);
    expect(parseAsciiGrid(ASC.replace('cellsize 10', 'cell_size 10')).error).toEqual({ message: expect.stringMatching(/"cell_size" isn't a header line/), line: 5 });
    expect(parseAsciiGrid(ASC.replace('ncols 3\n', '')).error.message).toMatch(/needs ncols/);
    expect(parseAsciiGrid(ASC.replace('4 -9999', '4 n/a')).error).toEqual({ message: '"n/a" isn\'t a number.', line: 8 });
    expect(mapCheckArgs({ 'dem.asc': ASC.replace('cellsize 10', 'cellsize 0') }).errors[0]).toMatchObject({ file: 'dem.asc', message: 'cellsize must be more than 0.' });
  });

  it('makes one square per cell, with NoData as null, and writes the format back', () => {
    const { value: g } = parseAsciiGrid(ASC);
    const cells = gridCells(g);
    expect(cells).toHaveLength(6);
    expect(cells[0].properties).toEqual({ row: 1, col: 1, value: 1 });
    expect(cells[0].geometry.coordinates[0]).toEqual([[1000, 2010], [1010, 2010], [1010, 2020], [1000, 2020], [1000, 2010]]);
    expect(cells[4].properties.value).toBe(null);
    expect(parseAsciiGrid(writeAsciiGrid(g)).value).toEqual(g);
  });

  it('reclassifies as QGIS does by default: min < value <= max, a value in no range kept', () => {
    const { value: g } = parseAsciiGrid(ASC);
    const r = reclassify(g, [[null, 2, 10], [3, null, 30]]);
    expect(r.values).toEqual([[10, 10, 3], [30, -9999, 30]]); // 3 is in no range (2 < 3 is not <= 2; 3 < 3 is false)
    expect(r.unmatched).toBe(1);
    expect(reclassify(g, [[null, 2, 10], [2, null, 30]]).unmatched).toBe(0);
  });

  it('measures slope like GDAL (Horn), NoData at the edges and beside NoData', () => {
    // A plane rising 10 m every 100 m eastward: atan(0.1) = 5.7 degrees everywhere inside
    const plane = { type: 'AsciiGrid', ncols: 4, nrows: 4, xllcorner: 0, yllcorner: 0, cellsize: 100, nodata: -9999, values: Array.from({ length: 4 }, () => [0, 10, 20, 30]) };
    const s = slopeGrid(plane);
    expect(s.values[1].slice(1, 3)).toEqual([5.7, 5.7]);
    expect(s.values[0]).toEqual([-9999, -9999, -9999, -9999]);
    plane.values[2][2] = -9999;
    expect(slopeGrid(plane).values[1][1]).toBe(-9999);
  });

  it('draws a grid in its CRS, coloured by value, and a reclass table with what fell in no range', () => {
    const [x, y] = project([-77.0365, 38.8895], WGS84, 'EPSG:26985').map(Math.round);
    const asc = ASC.replace('xllcorner 1000', `xllcorner ${x}`).replace('yllcorner 2000', `yllcorner ${y}`);
    const files = { 'dem.asc': asc, 'map.json': JSON.stringify({ layers: [{ file: 'dem.asc', name: 'Elevation', crs: 'EPSG:26985' }] }) };
    const args = mapCheckArgs(files);
    expect(args.problems).toEqual([]);
    expect(args.layers[0]).toMatchObject({ raster: true, crs: 'EPSG:26985' });
    expect(args.drawn['dem.asc'].features[0].geometry.coordinates[0][0][0]).toBeCloseTo(-77.0365, 3);
    let { window, document, errors } = openMap(files);
    expect(errors).toEqual([]);
    expect(window.__practiceLayers).toEqual([{ name: 'Elevation', features: 6 }]);
    expect(document.querySelector('.legend').textContent).toContain('1 to 6');
    window.close();
    files['map.json'] = JSON.stringify({ layers: [{ file: 'dem.asc', name: 'Zones', crs: 'EPSG:26985', reclass: [[null, 2, 10], [3, null, 30]] }] });
    ({ window, document, errors } = openMap(files));
    expect(errors).toEqual([]);
    expect(document.querySelector('#notices').textContent).toMatch(/dem\.asc: 1 cell fell in no range of the reclass table, so it keeps its original value/);
    expect(document.querySelector('.legend').textContent).toContain('In no range');
    window.close();
  });

  it('turns down a reclass table it can\'t use, or one on a vector layer', () => {
    const bad = mapCheckArgs({ 'dem.asc': ASC, 'map.json': JSON.stringify({ layers: [{ file: 'dem.asc', reclass: [[5, 2, 1]] }] }) });
    expect(bad.problems[0]).toMatch(/row 1 has a min \(5\) that isn't below its max \(2\)/);
    const vector = mapCheckArgs({ 'p.geojson': collection(POINT), 'map.json': JSON.stringify({ layers: [{ file: 'p.geojson', reclass: [[null, 1, 1]] }] }) });
    expect(vector.problems[0]).toMatch(/"reclass" is for a raster/);
  });
});

describe('expressions (QGIS\'s Select by expression)', () => {
  const props = { name: 'Town Library', type: 'library', opened: 1962, phone: null, open_daily: false };
  const ev = (src) => evaluate(parseExpression(src), props);
  it('reads fields in double quotes, text in single quotes, numbers bare', () => {
    expect(ev(`"type" = 'library'`)).toBe(true);
    expect(ev(`type = 'library'`)).toBe(true);
    expect(ev('"opened" < 2000 AND "open_daily" = FALSE')).toBe(true);
    expect(ev(`"name" || ' (' || "type" || ')'`)).toBe('Town Library (library)');
    expect(ev(`'it''s'`)).toBe("it's");
  });
  it('follows QGIS with NULL: comparisons give NULL, IS tells', () => {
    expect(ev('"phone" = NULL')).toBe(null);
    expect(ev('NULL = NULL')).toBe(null);
    expect(ev('"phone" IS NULL')).toBe(true);
    expect(ev('"phone" IS NOT NULL')).toBe(false);
    expect(ev(`"phone" <> '555'`)).toBe(null);
    expect(ev(`"phone" = '1' OR "type" = 'library'`)).toBe(true); // NULL OR TRUE
    expect(ev(`"phone" = '1' AND "type" = 'library'`)).toBe(null); // NULL AND TRUE
    expect(ev(`NOT ("phone" = '1')`)).toBe(null);
  });
  it('matches LIKE (case-sensitive), ILIKE and IN', () => {
    expect(ev(`"name" LIKE 'Town%'`)).toBe(true);
    expect(ev(`"name" LIKE 'town%'`)).toBe(false);
    expect(ev(`"name" ILIKE 'town%'`)).toBe(true);
    expect(ev(`"name" LIKE 'Town Librar_'`)).toBe(true);
    expect(ev(`"type" IN ('school', 'library')`)).toBe(true);
    expect(ev(`"type" NOT IN ('school', 'library')`)).toBe(false);
    expect(ev(`"type" IN ('school', NULL)`)).toBe(null);
  });
  it('says what is wrong, where', () => {
    const fs = [{ properties: props }];
    expect(selectByExpression(`"type" = "library"`, fs).error).toBe(`Column "library" not found (at character 10). Text values go in single quotes: 'library'.`);
    expect(selectByExpression(`"type" = 'library`, fs).error).toMatch(/single quotes is not closed\. \(at character 10\)/);
    expect(selectByExpression(`"type" = 'library' "opened" > 1`, fs).error).toMatch(/doesn't belong here\. Join conditions with AND or OR/);
    expect(selectByExpression(`upper("type") = 'LIBRARY'`, fs).error).toMatch(/upper\(\) is a QGIS function/);
    expect(selectByExpression('', fs).error).toMatch(/empty/);
  });
});

describe('selections (by expression, location and distance)', () => {
  const park = polygon([RING]);
  const inside = { type: 'Feature', properties: { kind: 'bench' }, geometry: { type: 'Point', coordinates: [-77.03, 38.889] } };
  const outside = { type: 'Feature', properties: { kind: 'bench' }, geometry: { type: 'Point', coordinates: [-77.0, 38.889] } };
  const fc = (...fs) => ({ type: 'FeatureCollection', features: fs });
  it('selects by location with QGIS\'s predicates, and any of a list', () => {
    const layers = [{ file: 'p.geojson', select: { location: { predicate: 'are within', of: 'parks.geojson' } } }, { file: 'parks.geojson' }];
    const drawn = { 'p.geojson': fc(inside, outside), 'parks.geojson': fc(park) };
    expect(selectionsOf(layers, drawn).selected).toEqual({ 'p.geojson': [0] });
    layers[0].select.location.predicate = 'disjoint';
    expect(selectionsOf(layers, drawn).selected).toEqual({ 'p.geojson': [1] });
    layers[0].select.location.predicate = ['are within', 'disjoint'];
    expect(selectionsOf(layers, drawn).selected).toEqual({ 'p.geojson': [0, 1] });
    layers[0].select.location.predicate = 'within';
    expect(selectionsOf(layers, drawn).problems[0]).toMatch(/"within" isn't a predicate the practice map knows \(intersect, contain, disjoint, touch, are within\)/);
  });
  it('selects within a distance in metres, and joins every part with AND', () => {
    expect(Math.round(metresBetween(outside, park))).toBe(779);
    expect(metresBetween(inside, park)).toBe(0);
    const layers = [{ file: 'p.geojson', select: { distance: { of: 'parks.geojson', metres: 3000 }, expression: `"kind" = 'bench'` } }, { file: 'parks.geojson' }];
    const drawn = { 'p.geojson': fc(inside, outside), 'parks.geojson': fc(park) };
    expect(selectionsOf(layers, drawn).selected['p.geojson']).toEqual([0, 1]);
    layers[0].select.distance.metres = 100;
    expect(selectionsOf(layers, drawn).selected['p.geojson']).toEqual([0]);
    layers[0].select.expression = `"kind" = 'tree'`;
    expect(selectionsOf(layers, drawn).selected['p.geojson']).toEqual([]);
    layers[0].select.distance = { of: 'roads.geojson', metres: 1 };
    expect(selectionsOf(layers, drawn).problems[0]).toMatch(/"distance" needs "of", a layer listed in map\.json \(not roads\.geojson\)/);
  });
  it('gives the check the selection and draws it yellow with a count in the legend', () => {
    const files = { 'p.geojson': JSON.stringify(fc(inside, outside)), 'map.json': JSON.stringify({ layers: [{ file: 'p.geojson', name: 'Benches', select: { expression: `"kind" = 'bench'` } }] }) };
    expect(mapCheckArgs(files).selected).toEqual({ 'p.geojson': [0, 1] });
    const { window, document, errors } = openMap(files);
    expect(errors).toEqual([]);
    expect(window.__practiceLayers).toEqual([{ name: 'Benches (2 selected)', features: 2, selected: 2 }]);
    expect([...document.querySelectorAll('.leaflet-overlay-pane path')].every((p) => p.getAttribute('fill') === '#ffff00')).toBe(true);
    window.close();
  });
  it('shows an expression error on the map', () => {
    const files = { 'p.geojson': JSON.stringify(fc(inside)), 'map.json': JSON.stringify({ layers: [{ file: 'p.geojson', select: { expression: `"kind" = "bench"` } }] }) };
    expect(mapCheckArgs(files).problems[0]).toMatch(/map\.json, p\.geojson, expression: Column "bench" not found/);
    const { window, document } = openMap(files);
    expect(document.querySelector('#notices').textContent).toMatch(/Column "bench" not found/);
    window.close();
  });
});

describe('graduated colours (a layer\'s "classify")', () => {
  const square = (x, props) => polygon([[[x, 38.88], [x + 0.01, 38.88], [x + 0.01, 38.89], [x, 38.89], [x, 38.88]]], props);
  const areas = [
    square(-77.05, { name: 'North', homes: 400, without: 120 }),
    square(-77.03, { name: 'East', homes: 2000, without: 300 }),
    square(-77.01, { name: 'South', homes: 0, without: 0 }),
    square(-76.99, { name: 'West', homes: 500, without: null }),
  ];
  const RANGES = [[0, 10, '#fee5d9'], [10, 20, '#fcae91'], [20, 40, '#de2d26']];

  it('puts a value in the first range that holds it, both ends included, as QGIS does', () => {
    expect(rangeIndex(RANGES, 10)).toBe(0);
    expect(rangeIndex(RANGES, 10.5)).toBe(1);
    expect(rangeIndex(RANGES, 40)).toBe(2);
    expect(rangeIndex(RANGES, 41)).toBe(-1);
    expect(rangeIndex([[0, 10, '#000'], [12, 20, '#111']], 11)).toBe(-1);
  });
  it('classifies by a field or an expression; NULL (also 0 / 0) gets no class', () => {
    expect(classifyFeatures({ value: 'without', ranges: RANGES }, areas).map((c) => c.range)).toEqual([null, null, 0, null]);
    expect(classifyFeatures({ value: '"without" / "homes" * 100', ranges: RANGES }, areas)).toEqual([
      { value: 30, range: 2 }, { value: 15, range: 1 }, { value: null, range: null }, { value: null, range: null },
    ]);
  });
  it('names what is wrong with a classify', () => {
    const where = 'map.json, a.geojson';
    expect(classifyProblems({ value: '"homez"', ranges: RANGES }, areas, where)[0]).toMatch(/field "homez" that no feature has/);
    expect(classifyProblems({ value: 'homes', ranges: [[20, 10, '#fff']] }, areas, where)[0]).toMatch(/range 1: the lower value 20 is above the upper value 10/);
    expect(classifyProblems({ value: 'homes', ranges: [[0, 10, 'red']] }, areas, where)[0]).toMatch(/colour must be written like/);
    expect(classifyProblems({ value: 'homes' }, areas, where)[0]).toMatch(/needs "ranges"/);
    expect(classifyProblems({ value: 'homes', ranges: RANGES }, areas, where)).toEqual([]);
  });
  it('measures how light a colour is', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1);
    expect(luminance('#000')).toBe(0);
    expect(luminance('#fee5d9')).toBeGreaterThan(luminance('#de2d26'));
  });
  it('gives the check every feature\'s value and class, and refuses classify on a raster', () => {
    const files = { 'a.geojson': collection(...areas), 'map.json': JSON.stringify({ layers: [{ file: 'a.geojson', classify: { value: '"without" / "homes" * 100', ranges: RANGES } }] }) };
    expect(mapCheckArgs(files).classes['a.geojson'].map((c) => c.range)).toEqual([2, 1, null, null]);
    const grid = 'ncols 1\nnrows 1\nxllcorner 0\nyllcorner 0\ncellsize 1\n5\n';
    expect(mapCheckArgs({ 'g.asc': grid, 'map.json': JSON.stringify({ layers: [{ file: 'g.asc', classify: { value: 'value', ranges: RANGES } }] }) }).problems[0]).toMatch(/"classify" is for a vector layer/);
  });
  it('draws each area in its range\'s colour, leaves out the rest with a notice, and lists the ranges', () => {
    const ranges = [[0, 10, '#fee5d9'], [12, 20, '#fcae91'], [20, 40, '#de2d26']];
    const files = { 'a.geojson': collection(...areas.slice(0, 2), square(-76.97, { name: 'Gap', homes: 100, without: 11 })), 'map.json': JSON.stringify({ layers: [{ file: 'a.geojson', name: 'Areas', classify: { value: '"without" / "homes" * 100', ranges } }] }) };
    const { window, document, errors } = openMap(files);
    expect(errors).toEqual([]);
    expect(window.__practiceLayers).toEqual([{ name: 'Areas', features: 2 }]);
    expect([...document.querySelectorAll('.leaflet-overlay-pane path')].map((p) => p.getAttribute('fill')).sort()).toEqual(['#de2d26', '#fcae91']);
    expect(document.querySelector('#notices').textContent).toMatch(/Gap \(11\) is in no range of "classify", so it is not drawn/);
    expect([...document.querySelectorAll('.legend-item')].map((e) => e.textContent)).toEqual(['0 – 10', '12 – 20', '20 – 40']);
    window.close();
  });
});

describe('the Leaflet files a build ships', () => {
  it('is the pinned version, with its banner and BSD licence on top', () => {
    expect(JSON.parse(readFileSync(require.resolve('leaflet/package.json'), 'utf8')).version).toBe(LEAFLET_VERSION);
    const { 'leaflet.js': js, 'leaflet.css': css } = leafletFiles();
    expect(js.startsWith(LEAFLET_BANNER)).toBe(true);
    expect(js).toMatch(/Copyright \(c\) 2010-2023, Volodymyr Agafonkin/);
    expect(js).toMatch(/THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS/);
    expect(css).toMatch(/\.leaflet-pane/);
  });

  it('is found by the course folder\'s text', () => {
    expect(usesMapRuntime("{ kind: 'try', runtime: 'map' }")).toBe(true);
    expect(usesMapRuntime("{ runtime: 'react' }")).toBe(false);
  });
});
