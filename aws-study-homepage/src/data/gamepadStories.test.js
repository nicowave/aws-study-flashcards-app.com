import { describe, it, expect } from 'vitest';
import { AUTOMATIONS, INVESTIGATIONS, REWARDS, SKILLS, rewardsFor } from './gamepadStories';

// The rules a machine can check for the game controller's stories (the others are in the file's header):
// short enough for the panel on a phone, real course names only, and SQL whose result really fits it.
// A query line fits the panel on a 360 px phone (about 37 characters of the query's font), and a query 6 lines.
const LIMITS = { headache: 60, fix: 66, saved: 42, reward: 44, topic: 22, question: 60, insight: 90, sqlLine: 36, sqlLines: 6, column: 12, cell: 14 };

describe('the game controller stories', () => {
  it('has enough of each kind, each with a unique id', () => {
    for (const kind of ['ai', 'chore', 'modernize']) expect(AUTOMATIONS.filter((s) => s.kind === kind).length, kind).toBeGreaterThanOrEqual(6);
    expect(INVESTIGATIONS.length).toBeGreaterThanOrEqual(6);
    expect(rewardsFor('automation').length).toBeGreaterThanOrEqual(8);
    expect(rewardsFor('ai').length).toBeGreaterThanOrEqual(8);
    expect(rewardsFor('sql').length).toBeGreaterThanOrEqual(8);
    const ids = [...AUTOMATIONS, ...INVESTIGATIONS].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps every automation short and names a real course or certification', () => {
    for (const s of AUTOMATIONS) {
      expect(['ai', 'chore', 'modernize']).toContain(s.kind);
      expect(s.headache.length, s.id).toBeLessThanOrEqual(LIMITS.headache);
      expect(s.fix.length, s.id).toBeLessThanOrEqual(LIMITS.fix);
      expect(s.saved.length, s.id).toBeLessThanOrEqual(LIMITS.saved);
      expect(SKILLS, s.id).toContain(s.skill);
      if (s.kind === 'ai') expect(s.skill, s.id).toBe('AWS AI Practitioner'); // the one course or certification about AI
      for (const text of [s.headache, s.fix, s.saved]) {
        expect(text, s.id).not.toMatch(/[.!]$/); // short lines, no full stop or shout at the end
      }
    }
    for (const r of Object.values(REWARDS).flat()) expect(r.length, r).toBeLessThanOrEqual(LIMITS.reward);
    expect(Object.keys(REWARDS).sort()).toEqual(['ai', 'any', 'automation', 'sql']);
  });

  it('keeps each reward to the kind of story it fits, in one list only', () => {
    expect(rewardsFor('automation')).toEqual([...REWARDS.any, ...REWARDS.automation]);
    expect(rewardsFor('sql')).toEqual([...REWARDS.any, ...REWARDS.sql]);
    for (const set of ['automation', 'ai', 'sql']) {
      for (const other of ['automation', 'ai', 'sql'].filter((o) => o !== set)) {
        for (const r of REWARDS[set]) expect(rewardsFor(other), `${set} in ${other}: ${r}`).not.toContain(r);
      }
    }
    const all = Object.values(REWARDS).flat();
    expect(new Set(all).size).toBe(all.length);
  });

  it('gives every investigation a question, a real-looking query and a 3-row result that fits it', () => {
    for (const q of INVESTIGATIONS) {
      expect(q.topic.length, q.id).toBeLessThanOrEqual(LIMITS.topic);
      expect(q.question.length, q.id).toBeLessThanOrEqual(LIMITS.question);
      expect(q.question, q.id).toMatch(/\?$/);
      expect(q.insight.length, q.id).toBeLessThanOrEqual(LIMITS.insight);
      expect(q.insight, q.id).toMatch(/\.$/);
      expect(q.sql, q.id).toMatch(/^SELECT /);
      expect(q.sql, q.id).toMatch(/;$/);
      expect(q.sql, q.id).not.toMatch(/&[a-z]+;/); // no HTML escapes: the panel shows the text as it is
      for (const line of q.sql.split('\n')) expect(line.length, `${q.id}: ${line}`).toBeLessThanOrEqual(LIMITS.sqlLine);
      expect(q.sql.split('\n').length, q.id).toBeLessThanOrEqual(LIMITS.sqlLines);
      expect(q.rows, q.id).toHaveLength(3);
      for (const c of q.columns) {
        expect(c.length, q.id).toBeLessThanOrEqual(LIMITS.column);
        expect(q.sql, `${q.id} names its column ${c}`).toMatch(new RegExp(`\\b${c.replace(/\./g, '\\.')}\\b`));
      }
      for (const row of q.rows) {
        expect(row, q.id).toHaveLength(q.columns.length);
        for (const cell of row) expect(cell.length, q.id).toBeLessThanOrEqual(LIMITS.cell);
      }
      // A LIMIT keeps to the 3 rows shown
      const limit = /LIMIT (\d+)/.exec(q.sql);
      if (limit) expect(Number(limit[1]), q.id).toBe(3);
    }
  });

  it('follows its ORDER BY: the numbers in the ordered column go the right way', () => {
    for (const q of INVESTIGATIONS) {
      const order = /ORDER BY ([\w.]+)( DESC)?/.exec(q.sql);
      if (!order) continue;
      const column = q.columns.findIndex((c) => order[1].endsWith(c));
      if (column < 0) continue; // ordered by a column the result does not show
      const values = q.rows.map((r) => Number(r[column]));
      const sorted = [...values].sort((a, b) => (order[2] ? b - a : a - b));
      expect(values, q.id).toEqual(sorted);
    }
  });
});
