// Tutorial 4's checks: wrong answers a learner really writes must fail with a message
// that points at the problem, other right answers must pass, and the numbers the text
// quotes must come from the grid. courses.test.js already runs every answer and starter.
import { describe, it, expect } from 'vitest';
import tutorial, { facts } from './04-raster-data';
import { mapAttempt } from '../../../engine/js/stepAttempt';
import { checkAnswer } from '../../../engine/steps/answerCheck';
import { gridStats, slopeGrid, reclassify } from '../../../engine/map/raster';
import { project } from '../../../engine/map/projection';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const starterOf = (s, path) => s.files.find((f) => f.path === path).starter;
const tryAsc = (id, edit) => mapAttempt(step(id), { 'elevation.asc': edit(starterOf(step(id), 'elevation.asc')) }).verdict;
const tryTable = (table) => {
  const s = step('flood-risk');
  const doc = JSON.parse(starterOf(s, 'map.json'));
  doc.layers.find((l) => l.file === 'elevation.asc').reclass = table;
  return mapAttempt(s, { 'map.json': JSON.stringify(doc) }).verdict;
};

describe('Understanding GIS, Tutorial 4: raster data', () => {
  it('has a grid that teaches what the text says', () => {
    expect(facts.STATS.noData).toBeGreaterThanOrEqual(2); // the pond
    expect(facts.STATS.min).toBeLessThan(3);
    expect(facts.STATS.max).toBeGreaterThan(25);
    expect(facts.GAP_CELLS).toBeGreaterThan(5); // the gap step has cells to show
    expect(facts.FLOOD_CELLS).toBeGreaterThan(20);
    // the grid lies under Sample Town: its centre is between the parks
    const [lon, lat] = project([facts.X0 + (facts.NCOLS * facts.CELL) / 2, facts.Y0 + (facts.NROWS * facts.CELL) / 2], 'EPSG:26985', 'EPSG:4326');
    expect(lon).toBeGreaterThan(-76.5);
    expect(lon).toBeLessThan(-76.475);
    expect(lat).toBeGreaterThan(38.97);
    expect(lat).toBeLessThan(38.99);
    // the slope read step's figure and the river's flatness
    expect(gridStats(slopeGrid(facts.DEM)).max).toBe(facts.SLOPE_STATS.max);
    expect(facts.SLOPE_STATS.min).toBeLessThan(1);
  });

  describe('NoData', () => {
    it('says which number the pond holds when nothing changed', () => {
      expect(tryAsc('fix-nodata', (t) => t)).toMatch(/NODATA_value is -999, but the pond cells hold -9999/);
    });
    it('turns down the line removed, and pond cells "fixed" to 0', () => {
      expect(tryAsc('fix-nodata', (t) => t.replace('NODATA_value -999\n', ''))).toMatch(/no NODATA_value line/);
      expect(tryAsc('fix-nodata', (t) => t.replace(/-9999/g, '0'))).toMatch(/cell values changed/);
    });
    it('accepts the header written in capitals', () => {
      expect(tryAsc('fix-nodata', (t) => t.replace('NODATA_value -999', 'NODATA_VALUE -9999'))).toBe(true);
    });
  });

  describe('cell size', () => {
    it('says how big the grid is with the wrong size', () => {
      expect(tryAsc('fix-cellsize', (t) => t)).toMatch(/cellsize is 10: the grid covers 240 m by 200 m/);
    });
    it('turns down a corner moved instead', () => {
      expect(tryAsc('fix-cellsize', (t) => t.replace(`xllcorner ${facts.X0}`, `xllcorner ${facts.X0 - 1000}`))).toMatch(/corner moved/);
    });
    it('turns down a broken file with its line', () => {
      expect(tryAsc('fix-cellsize', (t) => t.replace('cellsize 10', 'cellsize 100 m'))).toMatch(/elevation\.asc can't be read \(line 5\)/);
    });
  });

  describe('flood-risk reclass', () => {
    it('counts the cells in no row when nothing changed', () => {
      expect(tryTable(facts.GAP_TABLE)).toMatch(new RegExp(`${facts.GAP_CELLS} cells still fit no row`));
    });
    it('turns down a table that fills the gap with the wrong class', () => {
      expect(tryTable([[null, 4, 1], [4, 10, 2], [10, null, 3]])).toMatch(/is in class 1, but the rule puts it in class 2/);
    });
    it('accepts very large numbers for the open ends, and a different row order', () => {
      expect(tryTable([[-1000, 3, 1], [3, 10, 2], [10, 1000, 3]])).toBe(true);
      expect(tryTable([[10, null, 3], [null, 3, 1], [3, 10, 2]])).toBe(true);
    });
    it('names a row it can\'t use', () => {
      expect(tryTable([[null, 3, 1], [10, 3, 2], [10, null, 3]])).toMatch(/row 2 has a min \(10\) that isn't below its max \(3\)/);
    });
    it('matches QGIS\'s default boundaries at exactly 3 m', () => {
      const g = { ...facts.DEM, values: [[3, 3.1, 10, 10.1]], ncols: 4, nrows: 1 };
      expect(reclassify(g, facts.FLOOD_TABLE).values).toEqual([[1, 2, 2, 3]]);
    });
  });

  it('accepts the answer step\'s answers as people type them', () => {
    const qs = step('cells-and-slope').questions;
    expect(checkAnswer(qs[0], '10,000')).toBe(true);
    expect(checkAnswer(qs[0], '100')).toBe(false);
    expect(checkAnswer(qs[1], '4.8')).toBe(true);
    expect(checkAnswer(qs[2], '6%')).toBe(true);
    expect(checkAnswer(qs[2], '0.06')).toBe(false);
    expect(checkAnswer(qs[3], '0.3048')).toBe(true);
    expect(checkAnswer(qs[3], '3.2808')).toBe(false);
  });

  it('offers the same grid for the Build it step', () => {
    const asc = step('build-it').downloads.find((d) => d.filename === 'elevation.asc').content();
    expect(facts.parseAsciiGrid(asc).value).toEqual(facts.DEM);
  });
});
