// Tutorial 5's checks: the traps a learner really falls into must fail with a message
// that points at them, other right answers must pass, and the lists must hold what the
// story says. courses.test.js already runs every answer and every starter.
import { describe, it, expect } from 'vitest';
import tutorial, { facts } from './05-asking-questions';
import { mapAttempt } from '../../../engine/js/stepAttempt';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const withSelect = (id, file, select) => mapAttempt(step(id), { 'map.json': facts.mapWith(file, select) }).verdict;
const expr = (id, expression) => withSelect(id, 'places.geojson', { expression });

describe('Understanding GIS, Tutorial 5: asking the map questions', () => {
  it('has data that makes every list worth asking', () => {
    expect(facts.SCHOOLS).toHaveLength(3);
    expect(facts.NO_PHONE.length).toBeGreaterThanOrEqual(3);
    expect(facts.OLD_SCHOOLS_CLINICS).toEqual(['Bayview Elementary', 'Main Street Clinic']);
    expect(facts.IN_PARKS.sort()).toEqual(['Fountain', 'Picnic Shelter', 'Visitor Center']);
    expect(facts.NEAR_TRAIL.length).toBeGreaterThan(4);
    expect(facts.NEAR_TRAIL.length).toBeLessThan(facts.HOME_LIST.length / 2);
  });

  describe('quotes', () => {
    it('shows QGIS\'s column error for "school" in double quotes', () => {
      expect(expr('quotes', '"type" = "school"')).toMatch(/Column "school" not found .*single quotes: 'school'/);
    });
    it('accepts a bare field name and ILIKE', () => {
      expect(expr('quotes', "type = 'school'")).toBe(true);
      expect(expr('quotes', `"type" ILIKE 'SCHOOL'`)).toBe(true);
    });
    it('turns down a pattern that also picks other places', () => {
      expect(expr('quotes', `"name" LIKE '%School%'`)).toMatch(/Bayview Elementary.*missing/);
    });
  });

  describe('NULL', () => {
    it('says nothing is selected with = NULL', () => {
      expect(expr('null', '"phone" = NULL')).toMatch(/Nothing is selected.*IS NULL/);
    });
    it('turns down the opposite list', () => {
      expect(expr('null', '"phone" IS NOT NULL')).toMatch(/not missing a phone/);
    });
  });

  describe('AND before OR', () => {
    it('names the extra school the unbracketed expression picks', () => {
      expect(expr('and-before-or', `"type" = 'school' OR "type" = 'clinic' AND "opened" < 1990`)).toMatch(/Harbor Middle School and 1 more are not a school or clinic from before 1990/);
    });
    it('accepts IN, and the date written first', () => {
      expect(expr('and-before-or', `"type" IN ('school', 'clinic') AND "opened" < 1990`)).toBe(true);
      expect(expr('and-before-or', `"opened" < 1990 AND ("type" = 'clinic' OR "type" = 'school')`)).toBe(true);
    });
  });

  describe('inside the parks', () => {
    it('says the layer has no select yet', () => {
      expect(mapAttempt(step('inside-parks'), {}).verdict).toMatch(/no "select" yet/);
    });
    it('turns down disjoint and contain', () => {
      expect(withSelect('inside-parks', 'places.geojson', { location: { predicate: 'disjoint', of: 'parks.geojson' } })).toMatch(/not inside a park.*disjoint/);
      expect(withSelect('inside-parks', 'places.geojson', { location: { predicate: 'contain', of: 'parks.geojson' } })).toMatch(/Nothing is selected/);
    });
    it('accepts intersect, which is the same for points', () => {
      expect(withSelect('inside-parks', 'places.geojson', { location: { predicate: 'intersect', of: 'parks.geojson' } })).toBe(true);
    });
  });

  describe('near the river', () => {
    it('says 0.002 metres is 2 mm', () => {
      expect(withSelect('near-the-river', 'homes.geojson', { distance: { of: 'trails.geojson', metres: 0.002 } })).toMatch(/2 mm/);
    });
    it('turns down 100 m and 500 m', () => {
      expect(withSelect('near-the-river', 'homes.geojson', { distance: { of: 'trails.geojson', metres: 100 } })).toMatch(/missing/);
      expect(withSelect('near-the-river', 'homes.geojson', { distance: { of: 'trails.geojson', metres: 500 } })).toMatch(/not within 200 m/);
    });
  });
});
