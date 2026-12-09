// Tutorial 3's checks: wrong answers a learner really writes must fail with a message
// that points at the problem, other right answers must pass, and every number the
// text quotes must match what the tools compute. courses.test.js already runs every
// answer and every starter.
import { describe, it, expect } from 'vitest';
import tutorial, { facts } from './03-where-on-earth';
import { mapAttempt } from '../../../engine/js/stepAttempt';
import { checkAnswer } from '../../../engine/steps/answerCheck';
import { project, WGS84 } from '../../../engine/map/projection';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const starterOf = (s, path) => s.files.find((f) => f.path === path).starter;
const solutionOf = (s, path) => (typeof s.solution === 'string' ? s.solution : s.solution[path]);
const withFile = (id, path, edit, from = 'starter') => {
  const s = step(id);
  const value = JSON.parse(from === 'starter' ? starterOf(s, path) : solutionOf(s, path));
  edit(value);
  return mapAttempt(s, { [path]: JSON.stringify(value, null, 2) }).verdict;
};
const fieldRing = (fc) => fc.features[0].geometry.coordinates[0];
const surveyLayer = (doc) => doc.layers.find((l) => l.file === 'survey.geojson');

describe('Understanding GIS, Tutorial 3: where on Earth', () => {
  it('quotes the numbers the tools compute', () => {
    expect(Math.round(facts.DEG_LAT_M / 1000)).toBe(111);
    expect(Math.round(facts.DEG_LON_M / 1000)).toBe(86);
    expect(facts.WRONG_WIDTH).toBe(78);
    expect(facts.RIVERSIDE_KM2).toBe(0.52);
    expect(facts.RIVERSIDE_3857_KM2).toBe(0.86);
    // the read step's table: 1 / cos(39°) and its square
    expect(Number((1 / Math.cos((39 * Math.PI) / 180)).toFixed(2))).toBe(1.29);
    expect(Number((1 / Math.cos((39 * Math.PI) / 180) ** 2).toFixed(2))).toBe(1.66);
    expect(1 / Math.cos((60 * Math.PI) / 180)).toBeCloseTo(2, 10);
    // the answer step's park question works with the 1.66 the text gives
    expect(Math.abs(facts.RIVERSIDE_3857_KM2 / 1.66 - facts.RIVERSIDE_KM2)).toBeLessThanOrEqual(0.01);
  });

  it('draws the three squares the same size on the ground', () => {
    const squares = JSON.parse(starterOf(step('web-mercator-stretch'), 'squares.geojson')).features;
    expect(squares.map((f) => f.properties.area_km2)).toEqual([250000, 250000, 250000]);
  });

  describe('the one-hectare field', () => {
    const east = (fc, lon) => { fieldRing(fc).forEach((p) => { if (p[0] > -76.48) p[0] = lon; }); };
    it('says the field is still 78 m wide when nothing changed', () => {
      expect(withFile('one-hectare-field', 'fields.geojson', () => {})).toMatch(/still about 78 m/);
    });
    it('turns down an east side that overshoots', () => {
      expect(withFile('one-hectare-field', 'fields.geojson', (fc) => east(fc, -76.4786))).toMatch(/East-west the field is 121 m/);
    });
    it('turns down a moved south-west corner and a changed north side', () => {
      expect(withFile('one-hectare-field', 'fields.geojson', (fc) => { fieldRing(fc).forEach((p) => { p[0] -= 0.001; }); })).toMatch(/south-west corner moved/);
      expect(withFile('one-hectare-field', 'fields.geojson', (fc) => { fieldRing(fc).forEach((p) => { if (p[1] > 38.974) p[1] = 38.9752; }); }, 'answer')).toMatch(/North-south the field is now 133 m/);
    });
    it('accepts a longitude rounded to five places', () => {
      expect(withFile('one-hectare-field', 'fields.geojson', (fc) => east(fc, -76.47884))).toBe(true);
    });
    it('turns down a ring left open', () => {
      expect(withFile('one-hectare-field', 'fields.geojson', (fc) => { fieldRing(fc).pop(); }, 'answer')).toMatch(/isn't closed|four corners/);
    });
  });

  describe('assigning the survey file\'s CRS', () => {
    it('says the layer has no crs when nothing changed', () => {
      expect(withFile('assign-the-crs', 'map.json', () => {})).toMatch(/no "crs" yet/);
    });
    it('says where the marks land with the wrong code', () => {
      expect(withFile('assign-the-crs', 'map.json', (doc) => { surveyLayer(doc).crs = 'EPSG:2248'; })).toMatch(/US survey feet/);
      expect(withFile('assign-the-crs', 'map.json', (doc) => { surveyLayer(doc).crs = 'EPSG:32618'; })).toMatch(/off Colombia and Ecuador/);
      expect(withFile('assign-the-crs', 'map.json', (doc) => { surveyLayer(doc).crs = 'EPSG:3857'; })).toMatch(/Gulf of Guinea/);
    });
    it('names a code the map doesn\'t know', () => {
      expect(withFile('assign-the-crs', 'map.json', (doc) => { surveyLayer(doc).crs = 'NAD83 Maryland'; })).toMatch(/isn't one the practice map knows/);
    });
    it('accepts the code written without "EPSG:"', () => {
      expect(withFile('assign-the-crs', 'map.json', (doc) => { surveyLayer(doc).crs = '26985'; })).toBe(true);
    });
    it('turns down numbers typed over in degrees, even with no crs', () => {
      const s = step('assign-the-crs');
      const survey = JSON.parse(starterOf(s, 'survey.geojson'));
      survey.features.forEach((f, i) => { f.geometry.coordinates = facts.MARKS[i][2]; });
      expect(mapAttempt(s, { 'survey.geojson': JSON.stringify(survey) }).verdict).toMatch(/coordinates changed/);
    });
    it('keeps the surveyor\'s numbers to the centimetre, and they land within a metre', () => {
      for (const [, , xy] of facts.MARKS_MD) expect(xy.every((n) => Number.isInteger(Math.round(n * 100)))).toBe(true);
      facts.MARKS_MD.forEach(([, , xy], i) => {
        const [lon, lat] = project(xy, facts.SURVEY_CRS, WGS84);
        expect(lon).toBeCloseTo(facts.MARKS[i][2][0], 6);
        expect(lat).toBeCloseTo(facts.MARKS[i][2][1], 6);
      });
    });
  });

  it('accepts the answer step\'s answers as people type them', () => {
    const qs = step('measure-it').questions;
    expect(checkAnswer(qs[0], '4')).toBe(true);
    expect(checkAnswer(qs[0], '2')).toBe(false);
    expect(checkAnswer(qs[1], '0.52 km²')).toBe(true);
    expect(checkAnswer(qs[1], '0,52')).toBe(true);
    expect(checkAnswer(qs[1], '0.86')).toBe(false);
    expect(checkAnswer(qs[2], `${facts.DOG_PARK_WIDTH_M} m`)).toBe(true);
    expect(checkAnswer(qs[2], '333')).toBe(false);
    expect(checkAnswer(qs[3], '18')).toBe(true);
    expect(checkAnswer(qs[3], '17')).toBe(false);
  });

  it('offers a survey file in metres for the Build it step', () => {
    const file = JSON.parse(step('build-it').downloads.find((d) => d.filename === 'survey.geojson').content());
    expect(file.features).toHaveLength(3);
    expect(file.features.every((f) => f.geometry.coordinates[0] > 400000)).toBe(true);
  });
});
