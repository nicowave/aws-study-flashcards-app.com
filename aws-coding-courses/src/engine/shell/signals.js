// Signal names and numbers as Bash 5.2 on Linux (x86_64) lists them with `kill -l`.
// EXIT (0) is not a signal: it is the trap that runs when the shell ends.
const LIST = ['HUP', 'INT', 'QUIT', 'ILL', 'TRAP', 'ABRT', 'BUS', 'FPE', 'KILL', 'USR1', 'SEGV', 'USR2', 'PIPE', 'ALRM', 'TERM', 'STKFLT', 'CHLD', 'CONT', 'STOP', 'TSTP', 'TTIN', 'TTOU', 'URG', 'XCPU', 'XFSZ', 'VTALRM', 'PROF', 'WINCH', 'IO', 'PWR', 'SYS'];

export const SIGNALS = Object.fromEntries(LIST.map((name, i) => [name, i + 1]));

// HUP, SIGHUP, hup, 1 -> 'HUP'; EXIT and 0 -> 'EXIT'. Anything else: null.
// ERR, DEBUG and RETURN come back as themselves, for trap to refuse in its own words.
export function signalName(spec, { exit = true } = {}) {
  const text = String(spec).toUpperCase().replace(/^SIG/, '');
  if (/^\d+$/.test(String(spec))) {
    const n = Number(spec);
    if (n === 0) return exit ? 'EXIT' : null;
    return LIST[n - 1] ?? null;
  }
  if (text === 'EXIT') return exit ? 'EXIT' : null;
  if (['ERR', 'DEBUG', 'RETURN'].includes(text)) return exit ? text : null;
  return SIGNALS[text] ? text : null;
}

// The table `kill -l` and `trap -l` print (the first 31 signals: the real-time
// ones that follow on Linux are left out here)
export const signalTable = () => {
  const cells = LIST.map((name, i) => `${String(i + 1).padStart(2)}) SIG${name}`);
  const rows = [];
  for (let i = 0; i < cells.length; i += 5) rows.push(cells.slice(i, i + 5).join('\t'));
  return `${rows.join('\n')}\n`;
};
