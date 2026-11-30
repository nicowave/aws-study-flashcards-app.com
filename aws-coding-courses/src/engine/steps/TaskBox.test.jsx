// @vitest-environment jsdom
// A check's "not yet" message: `code` between backticks shows as code, the
// rest stays plain text, and nothing in it can become HTML.
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { TaskBox, withInlineCode } from './TaskBox';

afterEach(cleanup);

const step = { task: 'Print the date.' };
const feedbackOf = (text) => {
  const { container } = render(<TaskBox step={step} passed={false} feedback={{ ok: false, text }} onRun={() => {}} />);
  return container.querySelector('.task-feedback');
};

describe('TaskBox feedback', () => {
  it('shows text between single backticks as code', () => {
    const box = feedbackOf('Run `date`, then `echo $?`.');
    expect([...box.querySelectorAll('code')].map((c) => c.textContent)).toEqual(['date', 'echo $?']);
    expect(box.textContent).toBe('Run date, then echo $?.');
  });

  it('keeps everything else as plain text, HTML included', () => {
    const box = feedbackOf('Use `<b>` here, not <img src=x onerror="alert(1)"> or **bold** or `a`b`.');
    expect(box.querySelectorAll('img, b, strong').length).toBe(0);
    expect([...box.querySelectorAll('code')].map((c) => c.textContent)).toEqual(['<b>', 'a']);
    expect(box.textContent).toBe('Use <b> here, not <img src=x onerror="alert(1)"> or **bold** or ab`.');
  });

  it('leaves a lone backtick, an empty pair and a message without backticks alone', () => {
    expect(withInlineCode('no code here')).toEqual(['no code here']);
    for (const text of ['only one ` backtick', 'an empty `` pair']) {
      const box = feedbackOf(text);
      expect(box.querySelectorAll('code').length).toBe(0);
      expect(box.textContent).toBe(text);
      cleanup();
    }
  });

  it('shows no feedback once the task has passed', () => {
    const { container } = render(<TaskBox step={step} passed feedback={{ ok: true }} onRun={() => {}} />);
    expect(container.querySelector('.task-feedback')).toBeNull();
  });
});
