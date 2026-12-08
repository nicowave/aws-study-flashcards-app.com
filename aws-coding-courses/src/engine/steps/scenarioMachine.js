// A troubleshooting ticket as a small state machine (step kind 'scenario').
//
//   {
//     kind: 'scenario', id, title, body?,
//     ticket: 'Markdown: the ticket as the person wrote it',
//     start: 'first',
//     nodes: {
//       first: {
//         text: 'Markdown: what you see now',
//         choices: [
//           { label: 'Order more memory', explain: 'Why this is the wrong move' },  // a wrong turn: you stay here
//           { label: 'Ask when it started', to: 'when', explain: 'optional: why it helps' }, // a move
//         ],
//       },
//       fixed: { text: 'What happened', end: true },          // the ticket is solved
//       wiped: { text: 'What went wrong', end: 'retry' },     // a bad ending: start the ticket again
//     },
//   }
//
// A wrong turn explains itself and leaves you where you were, so the learner
// tries again. `scenarioProblems` (used by validate.js) proves the graph is
// sound: every node can be reached, no move leads back (so every path ends),
// every path ends on an ending, and a solved ending can be reached.

export const isEnd = (node) => node?.end === true || node?.end === 'retry';
export const isSolved = (node) => node?.end === true;

/** A fresh walk through the ticket. */
export const startScenario = (step) => ({ at: step.start, path: [], tried: {}, wrongTurns: 0 });

/**
 * The walk after choosing option `index` where it stands: a move goes on to
 * the next node (and is recorded in `path`), a wrong turn stays and is
 * remembered in `tried` (each wrong option counts once).
 */
export const choose = (step, state, index) => {
  const node = step.nodes[state.at];
  const choice = node?.choices?.[index];
  if (!choice || isEnd(node)) return state;
  if (choice.to) return { ...state, at: choice.to, path: [...state.path, { node: state.at, choice: index }] };
  const already = state.tried[state.at] || [];
  if (already.includes(index)) return state;
  return { ...state, tried: { ...state.tried, [state.at]: [...already, index] }, wrongTurns: state.wrongTurns + 1 };
};

/** The shortest list of option indexes from the start to a solved ending (null if there is none). */
export const solvePath = (step) => {
  const seen = new Set([step.start]);
  const queue = [[step.start, []]];
  while (queue.length) {
    const [id, path] = queue.shift();
    const node = step.nodes?.[id];
    if (isSolved(node)) return path;
    (node?.choices || []).forEach((c, i) => {
      if (c.to && !seen.has(c.to)) { seen.add(c.to); queue.push([c.to, [...path, i]]); }
    });
  }
  return null;
};

/** Problems in a scenario step's graph ([] = fine). `where` names the step in messages. */
export const scenarioProblems = (s, where) => {
  const out = [];
  const nodes = s.nodes && typeof s.nodes === 'object' ? s.nodes : null;
  if (!s.ticket) out.push(`${where}: a scenario needs the ticket`);
  if (!nodes || !Object.keys(nodes).length) return [...out, `${where}: a scenario needs nodes`];
  if (!nodes[s.start]) return [...out, `${where}: start "${s.start}" isn't one of the nodes`];

  for (const [id, n] of Object.entries(nodes)) {
    const at = `${where} node "${id}"`;
    if (!n?.text) out.push(`${at}: needs text`);
    if (n?.end !== undefined && !isEnd(n)) out.push(`${at}: end must be true (solved) or 'retry'`);
    if (isEnd(n)) {
      if (n.choices?.length) out.push(`${at}: an ending has no choices`);
      continue;
    }
    const choices = Array.isArray(n?.choices) ? n.choices : [];
    if (choices.length < 2) out.push(`${at}: needs at least two choices (or end: true)`);
    if (!choices.some((c) => c?.to)) out.push(`${at}: no choice moves on, so the ticket would stop here`);
    const labels = new Set();
    choices.forEach((c, i) => {
      const ch = `${at} choice ${i + 1}`;
      if (!c?.label) out.push(`${ch}: needs a label`);
      if (labels.has(c?.label)) out.push(`${ch}: two choices with the same label`);
      labels.add(c?.label);
      if (c?.to !== undefined && !nodes[c.to]) out.push(`${ch}: goes to "${c.to}", which isn't a node`);
      if (c?.to === undefined && !c?.explain) out.push(`${ch}: a wrong turn must explain itself (explain)`);
    });
  }
  if (out.length) return out;

  // Every node can be reached from the start
  const reached = new Set();
  const visit = (id) => {
    if (reached.has(id)) return;
    reached.add(id);
    for (const c of nodes[id].choices || []) if (c.to) visit(c.to);
  };
  visit(s.start);
  for (const id of Object.keys(nodes)) if (!reached.has(id)) out.push(`${where} node "${id}": can't be reached from the start`);

  // No move leads back to a node already on the path: every path ends
  const state = {};
  const cycle = (id, trail) => {
    if (state[id] === 'done') return null;
    if (state[id] === 'open') return [...trail.slice(trail.indexOf(id)), id];
    state[id] = 'open';
    for (const c of nodes[id].choices || []) {
      if (!c.to) continue;
      const found = cycle(c.to, [...trail, id]);
      if (found) return found;
    }
    state[id] = 'done';
    return null;
  };
  const loop = cycle(s.start, []);
  if (loop) out.push(`${where}: the moves go round in a circle (${loop.join(' → ')}), so a path could never end`);

  if (!loop && !solvePath(s)) out.push(`${where}: no path from the start reaches a solved ending (end: true)`);
  return out;
};

/** The same graph in both languages: node ids, moves and endings (only the words change). */
export const scenarioParity = (a, b, where) => {
  const shape = (s) => JSON.stringify([s.start, Object.entries(s.nodes || {}).map(([id, n]) => [id, n.end ?? null, (n.choices || []).map((c) => c.to ?? null)])]);
  return shape(a) === shape(b) ? [] : [`${where}: the ticket's nodes or moves differ between languages`];
};
