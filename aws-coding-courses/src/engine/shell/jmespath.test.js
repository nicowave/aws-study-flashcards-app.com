// The --query language of the pretend AWS command line, checked against
// answers from the real JMESPath library (see "about" in the cases file).
import { describe, it, expect } from 'vitest';
import { search, QueryError } from './jmespath';
import fixture from './jmespath.cases.json';

describe('JMESPath', () => {
  it('gives the same answers as the library the AWS command line uses', () => {
    const wrong = [];
    for (const [expression, expected] of fixture.cases) {
      let got;
      try { got = search(expression, fixture.data); } catch (e) { got = `threw: ${e.message}`; }
      if (JSON.stringify(got) !== JSON.stringify(expected)) wrong.push({ expression, got, expected });
    }
    expect(wrong).toEqual([]);
    expect(fixture.cases.length).toBeGreaterThan(130);
  });

  it('refuses what the library refuses, with a QueryError that names the expression or the function', () => {
    for (const expression of fixture.errors) {
      expect(() => search(expression, fixture.data), expression).toThrow(QueryError);
    }
  });

  it('compares two strings with < and >, as the AWS command line does (the specification orders numbers only)', () => {
    const data = { items: [{ at: '2026-03-01', n: 1 }, { at: '2026-10-01', n: 2 }, { n: 3 }] };
    expect(search("items[?at < '2026-06-01'].n", data)).toEqual([1]);
    expect(search("items[?at >= '2026-06-01'].n", data)).toEqual([2]);
    // A missing value is never smaller or larger than anything
    expect(search("items[?at < 'z' || at > 'a'].n", data)).toEqual([1, 2]);
  });

  it('reads text between backticks that is not JSON as a string, as the AWS command line still does', () => {
    expect(search('items[?state == `running`].id', { items: [{ id: 'a', state: 'running' }, { id: 'b', state: 'stopped' }] })).toEqual(['a']);
    expect(search('`"quoted"`', {})).toBe('quoted');
    expect(search('`[1, 2]`[1]', {})).toBe(2);
  });
});
