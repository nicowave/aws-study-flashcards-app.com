// Tutorial 6's checks: the mistakes a learner really makes must fail with a message
// that points at them, other right answers must pass, and the numbers the text
// quotes must hold. courses.test.js already runs every answer and every starter.
import { describe, it, expect } from 'vitest';
import tutorial, { facts } from './06-free-data-and-maps';
import { mapAttempt } from '../../../engine/js/stepAttempt';
import { checkAnswer } from '../../../engine/steps/answerCheck';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const verdict = (id, classify) => mapAttempt(step(id), { 'map.json': facts.mapWith(classify) }).verdict;
const ranges = (...colors) => facts.RANGES.map(([lo, hi], i) => [lo, hi, colors[i] ?? facts.LIGHT_TO_DARK[i]]);

describe('Understanding GIS, Tutorial 6: free data, licences and a map people can read', () => {
  it('has data where the count and the rate tell opposite stories', () => {
    expect(facts.MOST_COUNT).toBe('Harbor View');
    expect(facts.MOST_RATE).toBe('Millbrook');
    expect(facts.RATE.Millbrook).toBe(34);
    expect(facts.RATE['Harbor View']).toBe(17);
    expect(facts.GAP_VICTIM).toBe('Bayside');
    // Every class is used, and no rate sits on a break
    expect(new Set(Object.values(facts.WANT))).toEqual(new Set([0, 1, 2]));
    expect(Object.values(facts.RATE).some((r) => [10, 20].includes(r))).toBe(false);
  });

  describe('rates, not counts', () => {
    it('says the value is still the count', () => {
      expect(verdict('rates-not-counts', { value: 'no_broadband', ranges: facts.RANGES })).toMatch(/Bayside .* is in no range|still the count/);
    });
    it('says a fraction needs multiplying by 100', () => {
      expect(verdict('rates-not-counts', { value: '"no_broadband" / "households"', ranges: facts.RANGES })).toMatch(/Multiply by 100/);
    });
    it('turns down the inverted division', () => {
      expect(verdict('rates-not-counts', { value: '"households" / "no_broadband" * 100', ranges: facts.RANGES })).toMatch(/share is/);
    });
    it('says a rate in count ranges falls in no range', () => {
      expect(verdict('rates-not-counts', { value: facts.RATE_EXPR, ranges: [[0, 5, '#fee5d9'], [5, 8, '#fcae91'], [8, 9, '#de2d26']] })).toMatch(/is in no range/);
    });
    it('accepts the expression written another way', () => {
      expect(verdict('rates-not-counts', { value: '100 * no_broadband / households', ranges: facts.RANGES })).toBe(true);
    });
    it('names a field that is not there', () => {
      expect(verdict('rates-not-counts', { value: '"no_broadband" / "homes" * 100', ranges: facts.RANGES })).toMatch(/field "homes" that no feature has/);
    });
  });

  describe('no gaps', () => {
    it('names the gap', () => {
      expect(verdict('no-gaps', { value: facts.RATE_EXPR, ranges: [[0, 10, '#fee5d9'], [15, 20, '#fcae91'], [20, 40, '#de2d26']] })).toMatch(/starts at 15 but the one below ends at 10/);
    });
    it('turns down a smaller gap that hides nobody today', () => {
      expect(verdict('no-gaps', { value: facts.RATE_EXPR, ranges: [[0, 10, '#fee5d9'], [11, 20, '#fcae91'], [20, 40, '#de2d26']] })).toMatch(/starts at 11/);
    });
  });

  describe('light to dark', () => {
    it('turns down dark first, and a middle colour out of order', () => {
      expect(verdict('light-to-dark', { value: facts.RATE_EXPR, ranges: ranges('#de2d26', '#fcae91', '#fee5d9') })).toMatch(/no darker than the one below/);
      expect(verdict('light-to-dark', { value: facts.RATE_EXPR, ranges: ranges('#fcae91', '#fee5d9', '#de2d26') })).toMatch(/from 10 is no darker/);
    });
    it('accepts another light-to-dark ramp, and ranges listed high first', () => {
      expect(verdict('light-to-dark', { value: facts.RATE_EXPR, ranges: ranges('#eff3ff', '#6baed6', '#08519c') })).toBe(true);
      expect(verdict('light-to-dark', { value: facts.RATE_EXPR, ranges: facts.RANGES.slice().reverse() })).toBe(true);
    });
  });

  it('accepts the right numbers in the rate step', () => {
    const s = step('rate-maths');
    for (const q of s.questions) expect(checkAnswer(q, String(Math.round(q.answer * 100) / 100))).toBe(true);
    expect(s.questions.map((q) => q.answer)).toEqual([34, 17, 2, 120]);
  });
});
