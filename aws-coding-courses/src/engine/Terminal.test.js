// @vitest-environment jsdom
// Arrow-up in the practice terminal. A command with a here-document has lines
// that are text, not commands: joined with ";" into the one-line input (as an
// if or a for is) it became a broken command that emptied the file it wrote.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Terminal from './Terminal';
import { Shell } from './shell/shell';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const UNIT = '[Unit]\nDescription=Study Cards app\n\n[Install]\nWantedBy=multi-user.target\n';
const HERE = `sudo tee /etc/systemd/system/app.service > /dev/null <<EOF\n${UNIT}EOF`;

let container;
let root;
let shell;
let ref;

const input = () => container.querySelector('.t-input');
const queued = () => [...container.querySelectorAll('.t-queued')].map((el) => el.textContent);
const press = (key, extra = {}) => act(() => { input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra })); });
// Typing into a React input: set the value the way the browser does, then tell React
const type = (text) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input(), text);
  input().dispatchEvent(new Event('input', { bubbles: true }));
});
const enter = (text) => { type(text); press('Enter'); };

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  shell = new Shell({ system: {} });
  ref = React.createRef();
  act(() => root.render(React.createElement(Terminal, { shell, ref })));
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('the practice terminal: arrow-up', () => {
  it('brings a one-line command back as it was', () => {
    enter('echo one');
    press('ArrowUp');
    expect(input().value).toBe('echo one');
    expect(queued()).toEqual([]);
  });

  it('brings a for loop typed over several lines back as one line', () => {
    enter('for f in a b; do');
    enter('echo $f');
    enter('done');
    expect(shell.history.at(-1).stdout).toBe('a\nb\n');
    press('ArrowUp');
    expect(input().value).toBe('for f in a b; do echo $f; done');
    press('Enter');
    expect(shell.history.at(-1)).toMatchObject({ stdout: 'a\nb\n', status: 0 });
  });

  it('a here-document typed line by line comes back whole, and Enter runs the same command', () => {
    for (const line of HERE.split('\n')) enter(line);
    expect(shell.fs.read('/etc/systemd/system/app.service')).toBe(UNIT);
    const before = shell.history.length;
    press('ArrowUp');
    // The first line is in the input, the other lines wait under it
    expect(input().value).toBe('sudo tee /etc/systemd/system/app.service > /dev/null <<EOF');
    expect(queued()).toEqual(HERE.split('\n').slice(1).map((l) => `> ${l}`));
    press('Enter');
    expect(shell.history.length).toBe(before + 1);
    expect(shell.history.at(-1)).toMatchObject({ command: HERE, status: 0, stderr: '' });
    expect(shell.fs.read('/etc/systemd/system/app.service')).toBe(UNIT);
    expect(queued()).toEqual([]);
    expect(input().value).toBe('');
  });

  it('the first line of a recalled here-document can be edited before it is sent', () => {
    act(() => { ref.current.run(HERE.replace('sudo tee /etc', 'sudo tee -a /etc')); });
    act(() => { ref.current.run(HERE.replace('sudo tee /etc', 'sudo tee -a /etc')); });
    expect(shell.fs.read('/etc/systemd/system/app.service')).toBe(UNIT + UNIT);
    press('ArrowUp');
    expect(input().value).toContain('tee -a');
    type(input().value.replace('tee -a', 'tee'));
    press('Enter');
    expect(shell.history.at(-1).status).toBe(0);
    expect(shell.fs.read('/etc/systemd/system/app.service')).toBe(UNIT);
  });

  it('the lines that wait are dropped by arrow-down, by Ctrl+C and by emptying the input', () => {
    act(() => { ref.current.run(HERE); });
    press('ArrowUp');
    expect(queued().length).toBeGreaterThan(0);
    press('ArrowDown');
    expect(queued()).toEqual([]);
    press('ArrowUp');
    press('c', { ctrlKey: true });
    expect(queued()).toEqual([]);
    press('ArrowUp');
    type('');
    expect(queued()).toEqual([]);
    // What is typed next is a command of its own
    const before = shell.history.length;
    enter('echo alone');
    expect(shell.history.length).toBe(before + 1);
    expect(shell.history.at(-1)).toMatchObject({ command: 'echo alone', stdout: 'alone\n' });
  });
});
