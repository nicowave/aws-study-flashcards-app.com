// Tutorial 2's checks: the wrong answers a learner really writes must fail with a
// message that points at the problem, and other right answers must pass. courses.test.js
// already runs every answer and every starter.
import { describe, it, expect } from 'vitest';
import tutorial from './02-vector-data-geojson';
import { mapAttempt } from '../../../engine/js/stepAttempt';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const starterOf = (s, path) => s.files.find((f) => f.path === path).starter;
const solutionOf = (s, path) => (typeof s.solution === 'string' ? s.solution : s.solution[path]);
// Edit one feature's geometry in the step's starter (or answer) and run the check
const attempt = (id, path, edit, from = 'starter') => {
  const s = step(id);
  const fc = JSON.parse(from === 'starter' ? starterOf(s, path) : solutionOf(s, path));
  edit(fc.features);
  return mapAttempt(s, { [path]: JSON.stringify(fc, null, 2) }).verdict;
};
const ringOf = (features, name) => features.find((f) => f.properties.name === name).geometry.coordinates;

describe('Understanding GIS, Tutorial 2: vector data and GeoJSON', () => {
  it('chains: each step starts from the one before\'s answer', () => {
    expect(starterOf(step('close-the-ring'), 'stops.geojson')).toBe(solutionOf(step('swapped-coordinates'), 'stops.geojson'));
    expect(starterOf(step('untie-the-bow-tie'), 'areas.geojson')).toContain('"Dog Park"');
    expect(JSON.parse(starterOf(step('untie-the-bow-tie'), 'areas.geojson')).features[0]).toEqual(JSON.parse(solutionOf(step('close-the-ring'), 'areas.geojson')).features[0]);
    expect(starterOf(step('wind-the-hole'), 'areas.geojson')).toBe(solutionOf(step('untie-the-bow-tie'), 'areas.geojson'));
  });

  describe('swapped coordinates', () => {
    const gate = (features) => features.find((f) => f.properties.name === 'Park Gate Stop').geometry;
    it('says the stop is still near the South Pole when nothing changed', () => {
      expect(attempt('swapped-coordinates', 'stops.geojson', () => {})).toMatch(/South Pole/);
    });
    it('turns down new numbers typed in town instead of the swap', () => {
      expect(attempt('swapped-coordinates', 'stops.geojson', (fs) => { gate(fs).coordinates = [-76.49, 38.975]; })).toMatch(/Swap the two original numbers/);
    });
    it('turns down a position outside the Earth\'s range', () => {
      expect(attempt('swapped-coordinates', 'stops.geojson', (fs) => { gate(fs).coordinates = [-276.4975, 38.9755]; })).toMatch(/outside the Earth's range/);
    });
    it('notices another stop moved', () => {
      expect(attempt('swapped-coordinates', 'stops.geojson', (fs) => { fs[0].geometry.coordinates = [fs[0].geometry.coordinates[1], fs[0].geometry.coordinates[0]]; }, 'answer')).toMatch(/Library Stop changed shape/);
    });
    it('reads a file that isn\'t JSON as a file problem, with its line', () => {
      expect(mapAttempt(step('swapped-coordinates'), { 'stops.geojson': '{ "type": "FeatureCollection", "features": [ }' }).verdict).toMatch(/stops\.geojson can't be read \(line 1\)/);
    });
  });

  describe('closing the ring', () => {
    it('says the ring isn\'t closed, then that it needs four positions', () => {
      expect(attempt('close-the-ring', 'areas.geojson', () => {})).toMatch(/at least 4 positions|isn't closed/);
      expect(attempt('close-the-ring', 'areas.geojson', (fs) => { fs[0].geometry.coordinates[0].push([-76.481, 38.977]); })).toMatch(/isn't closed/);
    });
    it('turns down a ring closed on a new corner', () => {
      expect(attempt('close-the-ring', 'areas.geojson', (fs) => { const r = fs[0].geometry.coordinates[0]; r.push([-76.483, 38.977], [-76.482, 38.976]); })).toMatch(/corners moved/);
    });
    it('turns down the right corners in an order that crosses', () => {
      expect(attempt('close-the-ring', 'areas.geojson', (fs) => { const [a, b, c, d] = fs[0].geometry.coordinates[0]; fs[0].geometry.coordinates[0] = [a, c, b, d, a]; })).toMatch(/crosses itself/);
    });
    it('accepts the same ring started from another corner', () => {
      expect(attempt('close-the-ring', 'areas.geojson', (fs) => { const [a, b, c, d] = fs[0].geometry.coordinates[0]; fs[0].geometry.coordinates[0] = [c, d, a, b, c]; })).toBe(true);
    });
  });

  describe('the bow tie', () => {
    it('says the outline crosses itself when nothing changed', () => {
      expect(attempt('untie-the-bow-tie', 'areas.geojson', () => {})).toMatch(/crosses itself/);
    });
    it('accepts the rectangle wound clockwise too (winding is the next step\'s lesson)', () => {
      expect(attempt('untie-the-bow-tie', 'areas.geojson', (fs) => { const r = ringOf(fs, 'Community Garden')[0]; r.reverse(); }, 'answer')).toBe(true);
    });
    it('turns down new corners that square it off', () => {
      expect(attempt('untie-the-bow-tie', 'areas.geojson', (fs) => { ringOf(fs, 'Community Garden')[0] = [[-76.488, 38.9825], [-76.485, 38.9825], [-76.485, 38.984], [-76.488, 38.984], [-76.488, 38.9825]]; })).toMatch(/corners changed/);
    });
    it('turns down a garden made into two triangles, as Fix geometries does', () => {
      expect(attempt('untie-the-bow-tie', 'areas.geojson', (fs) => {
        const g = fs.find((f) => f.properties.name === 'Community Garden');
        g.geometry = { type: 'MultiPolygon', coordinates: [[[[-76.4875, 38.9825], [-76.485, 38.9825], [-76.48625, 38.98325], [-76.4875, 38.9825]]], [[[-76.48625, 38.98325], [-76.485, 38.984], [-76.4875, 38.984], [-76.48625, 38.98325]]]] };
      })).toMatch(/should still be a Polygon/);
    });
  });

  describe('winding the hole', () => {
    it('says the hole runs counterclockwise when nothing changed', () => {
      expect(attempt('wind-the-hole', 'parks.geojson', () => {})).toMatch(/hole 1 runs counterclockwise/);
    });
    it('turns down reversing the whole park instead of the pond', () => {
      expect(attempt('wind-the-hole', 'parks.geojson', (fs) => { ringOf(fs, 'Riverside Park')[0].reverse(); })).toMatch(/outline, the first ring, changed/);
    });
    it('turns down a pond moved out of the park', () => {
      expect(attempt('wind-the-hole', 'parks.geojson', (fs) => { ringOf(fs, 'Riverside Park')[1] = [[-76.47, 38.99], [-76.469, 38.99], [-76.469, 38.991], [-76.47, 38.99]]; })).toMatch(/corners changed/);
    });
    it('turns down the pond made a separate feature', () => {
      expect(attempt('wind-the-hole', 'parks.geojson', (fs) => { const r = ringOf(fs, 'Riverside Park'); r.pop(); })).toMatch(/two rings/);
    });
    it('accepts the pond reversed from another starting corner', () => {
      expect(attempt('wind-the-hole', 'parks.geojson', (fs) => {
        const rings = ringOf(fs, 'Riverside Park');
        const open = rings[1].slice(0, -1);
        const turned = [...open.slice(2), ...open.slice(0, 2)];
        rings[1] = [...turned, turned[0]];
      }, 'answer')).toBe(true);
    });
  });

  it('offers downloads that QGIS can read: every stop swapped, the garden still a bow tie', () => {
    const build = step('build-it');
    const stops = JSON.parse(build.downloads.find((d) => d.filename === 'stops.geojson').content());
    expect(stops.features.every((f) => f.geometry.coordinates[1] < -70)).toBe(true);
    const areas = JSON.parse(build.downloads.find((d) => d.filename === 'areas.geojson').content());
    expect(areas.features.map((f) => f.properties.name)).toEqual(['Dog Park', 'Community Garden']);
  });
});
