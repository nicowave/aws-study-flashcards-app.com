// @vitest-environment jsdom
// The ticket on the page: wrong turns explain themselves, moves stay in the log,
// the step is done at a solved ending, and a bad ending starts over.
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import Scenario from './Scenario';
import { LangProvider, STRINGS } from '../i18n';

const STEP = {
  kind: 'scenario',
  id: 'slow',
  ticket: '"My laptop is so slow today."',
  start: 'first',
  nodes: {
    first: {
      text: 'What do you do first?',
      choices: [
        { label: 'Order more memory', explain: 'You do not know what is slow yet.' },
        { label: 'Ask when it started', to: 'when', explain: 'Timing is a clue.' },
        { label: 'Wipe the laptop', to: 'wiped' },
      ],
    },
    when: {
      text: 'Since this morning.',
      choices: [
        { label: 'Open Task Manager', to: 'fixed' },
        { label: 'Blame the network', explain: 'Nothing points at the network.' },
      ],
    },
    wiped: { text: 'Every file on it is gone.', end: 'retry' },
    fixed: { text: 'An update was running.', end: true },
  },
};

const show = (onDone = () => {}, lang = 'en') => render(
  <LangProvider languages={[lang]} defaultLanguage={lang}><Scenario step={STEP} done={false} onDone={onDone} /></LangProvider>,
);
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));

describe('Scenario', () => {
  afterEach(cleanup);

  it('shows the ticket and explains a wrong turn without moving on', () => {
    show();
    expect(screen.getByText('"My laptop is so slow today."')).toBeTruthy();
    click('Order more memory');
    expect(screen.getByRole('status').textContent).toContain('You do not know what is slow yet.');
    expect(screen.getByRole('button', { name: 'Order more memory' }).disabled).toBe(true);
    expect(screen.getByText('What do you do first?')).toBeTruthy();
  });

  it('keeps the moves in a log, focuses what happens next and finishes the step at the fix', () => {
    const onDone = vi.fn();
    show(onDone);
    click('Ask when it started');
    expect(document.activeElement.className).toContain('scenario-now');
    expect(screen.getByText('Timing is a clue.')).toBeTruthy();
    click('Blame the network');
    click('Open Task Manager');
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toBe(`✓ ${STRINGS.en['scenario.solved'](2, 1)}`);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    click(STRINGS.en['scenario.again']);
    expect(screen.getByText('What do you do first?')).toBeTruthy();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('a bad ending is not done and starts the ticket again', () => {
    const onDone = vi.fn();
    show(onDone);
    click('Wipe the laptop');
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe(STRINGS.en['scenario.retryEnd']);
    click(STRINGS.en['scenario.retry']);
    expect(screen.getByRole('button', { name: 'Ask when it started' })).toBeTruthy();
  });

  it('speaks the interface language', () => {
    show(() => {}, 'es');
    expect(screen.getByText(STRINGS.es['scenario.ticket'])).toBeTruthy();
    expect(screen.getByText(STRINGS.es['scenario.what'])).toBeTruthy();
  });

  it('counts its words right', () => {
    expect(STRINGS.en['scenario.solved'](1, 0)).toBe('Ticket solved in 1 move, with no wrong turns.');
    expect(STRINGS.en['scenario.solved'](3, 2)).toBe('Ticket solved in 3 moves, after 2 wrong turns.');
    expect(STRINGS.es['scenario.solved'](3, 1)).toBe('Ticket resuelto en 3 pasos, después de 1 intento equivocado.');
  });
});
