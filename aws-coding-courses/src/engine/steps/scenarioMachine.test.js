// The scenario step's state machine and the rules validate.js applies to it.
import { describe, it, expect } from 'vitest';
import { choose, scenarioParity, scenarioProblems, solvePath, startScenario } from './scenarioMachine';
import { tutorialProblems } from '../../courses/validate';

const TICKET = () => ({
  kind: 'scenario',
  id: 'slow',
  title: 'A slow laptop',
  ticket: '"My laptop is so slow today." (Sam)',
  start: 'first',
  nodes: {
    first: {
      text: 'What do you do first?',
      choices: [
        { label: 'Order more memory', explain: 'You do not know what is slow yet.' },
        { label: 'Ask when it started', to: 'when' },
        { label: 'Wipe the laptop', to: 'wiped' },
      ],
    },
    when: {
      text: 'Since this morning. What next?',
      choices: [
        { label: 'Open Task Manager', to: 'fixed', explain: 'It shows what is busy.' },
        { label: 'Blame the network', explain: 'Nothing points at the network.' },
      ],
    },
    wiped: { text: 'Every file on it is gone.', end: 'retry' },
    fixed: { text: 'An update was running. It finished; the laptop is fast again.', end: true },
  },
});

describe('the walk through a ticket', () => {
  it('moves on a good choice and stays on a wrong turn, counting it once', () => {
    const step = TICKET();
    let w = startScenario(step);
    w = choose(step, w, 0);
    expect(w).toMatchObject({ at: 'first', tried: { first: [0] }, wrongTurns: 1 });
    w = choose(step, w, 0);
    expect(w.wrongTurns).toBe(1);
    w = choose(step, w, 1);
    expect(w).toMatchObject({ at: 'when', path: [{ node: 'first', choice: 1 }] });
    w = choose(step, w, 0);
    expect(w.at).toBe('fixed');
    expect(choose(step, w, 0)).toBe(w); // an ending takes no more choices
  });

  it('finds the shortest way to a solved ending', () => {
    expect(solvePath(TICKET())).toEqual([1, 0]);
    const t = TICKET();
    delete t.nodes.when.choices[0].to;
    expect(solvePath(t)).toBeNull();
  });
});

describe('scenarioProblems', () => {
  const problems = (change) => { const t = TICKET(); change?.(t); return scenarioProblems(t, 'x'); };

  it('accepts a sound ticket', () => expect(problems()).toEqual([]));

  it('needs the ticket, a start that exists and text on every node', () => {
    expect(problems((t) => { delete t.ticket; })).toEqual(['x: a scenario needs the ticket']);
    expect(problems((t) => { t.start = 'nope'; })).toEqual(['x: start "nope" isn\'t one of the nodes']);
    expect(problems((t) => { delete t.nodes.when.text; })).toEqual(['x node "when": needs text']);
  });

  it('wants every wrong turn to explain itself and every move to go somewhere', () => {
    expect(problems((t) => { delete t.nodes.first.choices[0].explain; })).toEqual(['x node "first" choice 1: a wrong turn must explain itself (explain)']);
    expect(problems((t) => { t.nodes.first.choices[1].to = 'gone'; })).toEqual(['x node "first" choice 2: goes to "gone", which isn\'t a node']);
  });

  it('wants a real decision at every node that is not an ending', () => {
    expect(problems((t) => { t.nodes.when.choices = [{ label: 'Go', to: 'fixed' }]; })).toEqual(['x node "when": needs at least two choices (or end: true)']);
    expect(problems((t) => { delete t.nodes.when.choices[0].to; })).toEqual(['x node "when": no choice moves on, so the ticket would stop here']);
    expect(problems((t) => { t.nodes.fixed.choices = [{ label: 'a', to: 'first' }]; })).toEqual(['x node "fixed": an ending has no choices']);
    expect(problems((t) => { t.nodes.fixed.end = 'yes'; })).toContain('x node "fixed": end must be true (solved) or \'retry\'');
  });

  it('finds a node nobody reaches', () => {
    expect(problems((t) => { t.nodes.extra = { text: 'Lost', end: true }; })).toEqual(['x node "extra": can\'t be reached from the start']);
  });

  it('proves every path ends: no move leads back round', () => {
    expect(problems((t) => { t.nodes.when.choices[1] = { label: 'Start over', to: 'first' }; }))
      .toEqual(['x: the moves go round in a circle (first → when → first), so a path could never end']);
  });

  it('wants a solved ending within reach', () => {
    expect(problems((t) => { t.nodes.fixed.end = 'retry'; })).toEqual(['x: no path from the start reaches a solved ending (end: true)']);
  });

  it('is applied to scenario steps by tutorialProblems', () => {
    const tut = { slug: 't', title: 'T', situation: 's', level: 'Beginner', hours: 1, number: 1, steps: [TICKET()] };
    expect(tutorialProblems(tut)).toEqual([]);
    tut.steps[0].start = 'nope';
    expect(tutorialProblems(tut)).toEqual(['t/slow (en): start "nope" isn\'t one of the nodes']);
  });
});

describe('scenarioParity', () => {
  it('wants the same nodes and moves in both languages', () => {
    const es = TICKET();
    es.nodes.first.choices[0].label = 'Pedir más memoria';
    expect(scenarioParity(TICKET(), es, 'x')).toEqual([]);
    es.nodes.first.choices[1].to = 'fixed';
    expect(scenarioParity(TICKET(), es, 'x')).toEqual(['x: the ticket\'s nodes or moves differ between languages']);
  });
});
