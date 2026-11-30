// @vitest-environment jsdom
// The command line above a Python file: edited like a terminal line, Enter runs it,
// and "Start over" puts it back with the code.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React, { useState } from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import Editor from './Editor';

const FILE = { path: 'ops/report.py', starter: 'print("hi")\n', command: 'python -m ops.report' };

// The parent keeps the line, as StepView does
const Host = ({ onRun }) => {
  const [command, setCommand] = useState(FILE.command);
  return <Editor file={FILE} storageId={`editor-test-${Math.random()}`} onChange={() => {}} onRun={() => onRun(command)} runLabel="Run" command={command} onCommand={setCommand} />;
};

const line = () => screen.getByRole('textbox', { name: `Command line for ${FILE.path}` });

describe('Editor command line', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('shows the file\'s command and runs on Enter with the edited text', () => {
    const onRun = vi.fn();
    render(<Host onRun={onRun} />);
    expect(line().value).toBe(FILE.command);
    fireEvent.change(line(), { target: { value: 'python ops/report.py' } });
    fireEvent.keyDown(line(), { key: 'Enter' });
    expect(onRun).toHaveBeenCalledWith('python ops/report.py');
  });

  it('"Start over" restores the command line too', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<Host onRun={() => {}} />);
    fireEvent.change(line(), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(line().value).toBe(FILE.command);
  });

  it('has no command line for a file without a command', () => {
    render(<Editor file={{ path: 'app.py', starter: '' }} storageId="editor-test-plain" onChange={() => {}} onRun={() => {}} runLabel="Run app.py" />);
    expect(screen.queryByRole('textbox', { name: /Command line/ })).toBeNull();
  });
});
