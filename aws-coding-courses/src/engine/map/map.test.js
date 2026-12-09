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
