// @vitest-environment jsdom
// The check-the-AI step: mark lines, pick reasons, check; feedback counts the
// problems without naming lines; passing marks the step done once.
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import Spot from './Spot';
import { LangProvider, STRINGS } from '../i18n';

const STEP = {
  kind: 'spot', id: 's', title: 'Check',
  reasons: ['Made up a number', 'Changed what is measured'],
  lines: [
    { text: 'Sales were **1,200** in March.' },
    { text: 'That is a record for the company.', wrong: true, reason: 0, explain: 'The table has only this year.' },
    { text: 'April was lower than March.' },
  ],
  success: 'Well caught.',
};
const show = (lang = 'en', onDone = () => {}, step = STEP) => render(
  <LangProvider languages={[lang]} defaultLanguage={lang}><Spot step={step} storageId="spot-test" done={false} onDone={onDone} /></LangProvider>,
);
const markButtons = () => screen.getAllByRole('button', { name: /Mark as wrong|Marked wrong/ });

describe('Spot', () => {
  afterEach(cleanup);

  it('passes when the wrong line is marked with its reason', () => {
    const onDone = vi.fn();
    show('en', onDone);
    fireEvent.click(markButtons()[1]);
    expect(markButtons()[1].getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(screen.getByLabelText('Why is it wrong?'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check my marks' }));
    expect(screen.getByRole('status').textContent).toMatch(/caught every mistake/);
    expect(screen.getByText('The table has only this year.')).toBeTruthy();
    expect(screen.getByText('Well caught.')).toBeTruthy();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('counts what is off, never which line, and offers the answer', () => {
    const onDone = vi.fn();
    show('en', onDone);
    fireEvent.click(markButtons()[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Check my marks' }));
    const status = screen.getByRole('status').textContent;
    expect(status).toMatch(/1 wrong line is still unmarked/);
    expect(status).toMatch(/1 line you marked is fine/);
    expect(onDone).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Show the answer' }));
    expect(screen.getByText('The table has only this year.')).toBeTruthy();
    // Seeing the answer doesn't finish the step: try again does it
    expect(onDone).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(markButtons().every((b) => b.getAttribute('aria-pressed') === 'false')).toBe(true);
  });

  it('says how it is checked and that the AI answer is written in advance, in Spanish too', () => {
    show('es');
    expect(screen.getByText(STRINGS.es['spot.howReasons'])).toBeTruthy();
    expect(screen.getByText(STRINGS.es['spot.source'])).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /Marcar como error/ })).toHaveLength(3);
  });

  it('names each mark button with its line number', () => {
    show();
    expect(screen.getByRole('button', { name: /^Mark as wrong\s*\(line 2\)$/ })).toBeTruthy();
  });
});
