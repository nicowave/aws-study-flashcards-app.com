import { describe, it, expect } from 'vitest';
import { editionOf } from './edition';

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
