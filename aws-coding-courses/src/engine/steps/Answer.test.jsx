// @vitest-environment jsdom
// The answer step: each question checks on its own; the step is done once all are right.
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import Answer from './Answer';
import { LangProvider } from '../i18n';

const STEP = {
  kind: 'answer', id: 'a', title: 'Work it out',
  questions: [
    { q: 'How many tickets?', answer: 35, explain: 'Count the rows.', hint: 'Leave out the header.' },
    { q: 'Which region sold most?', answer: 'North', explain: 'North had 480.' },
  ],
};
const show = (onDone = () => {}, lang = 'en') => render(
  <LangProvider languages={[lang]} defaultLanguage={lang}><Answer step={STEP} storageId="answer-test" done={false} onDone={onDone} /></LangProvider>,
);
const typeAndCheck = (label, value) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const form = screen.getByLabelText(label).closest('form');
  fireEvent.submit(form);
};

describe('Answer', () => {
  afterEach(cleanup);

  it('gives a hint for a wrong number, then the explanation, and finishes when all are right', () => {
    const onDone = vi.fn();
    show(onDone);
    typeAndCheck(/How many tickets/, '36');
    expect(screen.getByText(/Not quite/).closest('[role=status]').textContent).toMatch(/Leave out the header/);
    expect(screen.getByLabelText(/How many tickets/).getAttribute('aria-invalid')).toBe('true');
    typeAndCheck(/How many tickets/, '35');
    expect(screen.getByText('Count the rows.')).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
    typeAndCheck(/Which region/, ' north ');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('asks for a number when the text is not one, and can show the answer', () => {
    show();
    typeAndCheck(/How many tickets/, 'thirty');
    expect(screen.getByText(/Type a number/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show the answer' }));
    expect(screen.getByText('The answer is 35.')).toBeTruthy();
  });

  it('speaks Spanish in a Spanish interface', () => {
    show(() => {}, 'es');
    typeAndCheck(/How many tickets/, 'x');
    expect(screen.getByText(/Escribe un número/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Revisar' })).toHaveLength(2);
  });
});
