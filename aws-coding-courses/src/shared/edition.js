// Sector editions (docs/courses-roadmap.md, "Sector editions"): a separate course that reuses a
// core course's tutorials and swaps some of their steps for examples from one sector.
//
// editionOf(core, { replace, after, ...fields }) returns a copy of a core tutorial:
// - replace: { stepId: step } swaps a core step for an edition step. The new step keeps the
//   core step's id (so links and progress keys keep their shape); an unknown id throws, so a
//   core edit that renames a step breaks the edition's tests instead of silently keeping the
//   core example.
// - after: { stepId: [steps] } inserts edition steps after a core step (ids must be new).
// - any other field (number, title, situation, overview, free, hours...) overrides the core's.
// The core tutorial object is never changed.
export function editionOf(core, { replace = {}, after = {}, ...fields } = {}) {
  const ids = new Set(core.steps.map((s) => s.id));
  for (const id of [...Object.keys(replace), ...Object.keys(after)]) {
    if (!ids.has(id)) throw new Error(`editionOf(${core.slug}): no core step "${id}"`);
  }
  const steps = [];
  for (const step of core.steps) {
    steps.push(replace[step.id] ? { ...replace[step.id], id: step.id } : step);
    for (const extra of after[step.id] || []) {
      if (ids.has(extra.id)) throw new Error(`editionOf(${core.slug}): step "${extra.id}" already exists`);
      ids.add(extra.id);
      steps.push(extra);
    }
  }
  return { ...core, ...fields, steps };
}

// reworded(value, pairs) swaps fixed phrases in every string of a tutorial (or of anything inside
// it: steps, checks' feedback, downloads), for an edition whose readers use other words for the
// same thing. Each pair is [from, to], matched exactly, case included; nothing else changes.
// A function (a check) is wrapped so what it returns, or what its promise gives, is reworded too.
export function reworded(value, pairs) {
  if (typeof value === 'string') return pairs.reduce((out, [from, to]) => out.split(from).join(to), value);
  if (typeof value === 'function') return (...args) => reworded(value(...args), pairs);
  if (Array.isArray(value)) return value.map((inner) => reworded(inner, pairs));
  if (value && typeof value.then === 'function') return value.then((inner) => reworded(inner, pairs));
  if (value && typeof value === 'object' && !(value instanceof RegExp)) {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, reworded(inner, pairs)]));
  }
  return value;
}
