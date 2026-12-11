import { describe, it, expect } from 'vitest';
import { editionOf, reworded } from './edition';

const core = {
  slug: 'core',
  number: 3,
  title: 'Core',
  steps: [
    { id: 'read', kind: 'read', body: 'core read' },
    { id: 'check-the-ai', kind: 'spot', title: 'core spot' },
    { id: 'ticket', kind: 'scenario', title: 'core ticket' },
  ],
};

describe('editionOf', () => {
  it('swaps a step by id and keeps the core id', () => {
    const e = editionOf(core, { replace: { 'check-the-ai': { id: 'other', kind: 'spot', title: 'sector spot' } } });
    expect(e.steps.map((s) => s.id)).toEqual(['read', 'check-the-ai', 'ticket']);
    expect(e.steps[1].title).toBe('sector spot');
    expect(e.steps[0]).toBe(core.steps[0]);
  });

  it('inserts steps after a core step', () => {
    const e = editionOf(core, { after: { read: [{ id: 'sector-read', kind: 'read', body: 'x' }] } });
    expect(e.steps.map((s) => s.id)).toEqual(['read', 'sector-read', 'check-the-ai', 'ticket']);
  });

  it('overrides fields and leaves the core untouched', () => {
    const e = editionOf(core, { number: 4, replace: { ticket: { kind: 'scenario', title: 'sector ticket' } } });
    expect(e.number).toBe(4);
    expect(e.slug).toBe('core');
    expect(core.number).toBe(3);
    expect(core.steps[2].title).toBe('core ticket');
  });

  it('refuses an unknown core step and a duplicate new id', () => {
    expect(() => editionOf(core, { replace: { nope: { kind: 'read' } } })).toThrow(/no core step "nope"/);
    expect(() => editionOf(core, { after: { read: [{ id: 'ticket', kind: 'read' }] } })).toThrow(/already exists/);
  });
});

describe('reworded', () => {
  const pairs = [['your employer', 'your organization']];
  it('swaps phrases in nested strings and in what a check returns', () => {
    const t = reworded({ steps: [{ body: 'Ask your employer.', check: () => 'Ask your employer first.', match: /employer/ }] }, pairs);
    expect(t.steps[0].body).toBe('Ask your organization.');
    expect(t.steps[0].check()).toBe('Ask your organization first.');
    expect(t.steps[0].match).toBeInstanceOf(RegExp);
  });
  it('rewords what an async check resolves to', async () => {
    const check = reworded(async () => ({ ok: false, feedback: 'Ask your employer.' }), pairs);
    expect(await check()).toEqual({ ok: false, feedback: 'Ask your organization.' });
  });
  it('leaves other wording and other types alone', () => {
    expect(reworded('Your employer and the employer', pairs)).toBe('Your employer and the employer');
    expect(reworded(42, pairs)).toBe(42);
    expect(reworded(null, pairs)).toBe(null);
  });
});
