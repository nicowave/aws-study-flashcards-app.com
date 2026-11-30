// Commands for the practice shell. Each takes a context
// { name, args, stdin, out, err, io, shell, fs } and returns an exit status.
// Output mimics GNU/Linux, since that's what AWS servers run.
import { FsError, baseOf, parentOf, globToRegex } from './fs';
import { AccountError } from './accounts';
import { runAwk } from './awk';
import { evaluate } from './arith';
import { SIGNALS, signalName, signalTable } from './signals';

export class UsageError extends Error {}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Short/long option parser. spec: { flags: 'abc', values: 'nk', long: { lines: 'n', all: 'a' } }
export function getopts(name, args, { flags = '', values = '', long = {} } = {}) {
  const opts = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { rest.push(...args.slice(i + 1)); break; }
    if (a.startsWith('--') && a.length > 2) {
      const [key, inline] = a.slice(2).split(/=(.*)/s);
      const short = long[key];
      if (short === undefined) throw new UsageError(`${name}: unrecognized option '--${key}'`);
      if (values.includes(short)) opts[short] = inline ?? args[++i];
      else opts[short] = true;
      continue;
    }
    if (a.startsWith('-') && a.length > 1 && !/^-\d/.test(a)) {
      for (let j = 1; j < a.length; j++) {
        const f = a[j];
        if (values.includes(f)) {
          opts[f] = a.slice(j + 1) || args[++i];
          if (opts[f] === undefined) throw new UsageError(`${name}: option requires an argument -- '${f}'`);
          break;
        }
        if (!flags.includes(f)) throw new UsageError(`${name}: invalid option -- '${f}'`);
        opts[f] = true;
      }
      continue;
    }
    rest.push(a);
  }
  return { opts, rest };
}

const lines = (text) => {
  if (!text) return [];
  const ls = text.split('\n');
  if (ls[ls.length - 1] === '') ls.pop();
  return ls;
};
const joinLines = (ls) => (ls.length ? ls.join('\n') + '\n' : '');

// Reads the named files, or stdin when there are none (or for "-")
function readInputs(ctx, files) {
  if (!files.length) return [{ name: null, text: ctx.stdin }];
  return files.map((f) => (f === '-' ? { name: '-', text: ctx.stdin } : { name: f, text: ctx.fs.read(f) }));
}

const human = (bytes) => {
  if (bytes < 1024) return String(bytes);
  const units = ['K', 'M', 'G', 'T'];
  let v = bytes;
  let u = -1;
  do { v /= 1024; u++; } while (v >= 1024 && u < units.length - 1);
  return (v < 10 ? v.toFixed(1).replace(/\.0$/, '') : Math.round(v)) + units[u];
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n, w = 2, c = '0') => String(n).padStart(w, c);

export function formatDate(d, fmt) {
  return fmt.replace(/%(\d?)N|%([a-zA-Z%])/g, (_, width, c) => {
    // GNU date's %N: nanoseconds, 9 digits; %3N keeps the first 3 (milliseconds)
    if (width !== undefined) return pad((((d.getTime() % 1000) + 1000) % 1000) * 1e6, 9).slice(0, Number(width) || 9);
    switch (c) {
      case 'Y': return d.getUTCFullYear();
      case 'y': return pad(d.getUTCFullYear() % 100);
      case 'm': return pad(d.getUTCMonth() + 1);
      case 'd': return pad(d.getUTCDate());
      case 'e': return pad(d.getUTCDate(), 2, ' ');
      case 'H': return pad(d.getUTCHours());
      case 'I': return pad(d.getUTCHours() % 12 || 12);
      case 'p': return d.getUTCHours() < 12 ? 'AM' : 'PM';
      case 'M': return pad(d.getUTCMinutes());
      case 'S': return pad(d.getUTCSeconds());
      case 'F': return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
      case 'T': return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
      case 'R': return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
      case 'D': return `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${pad(d.getUTCFullYear() % 100)}`;
      case 's': return Math.floor(d.getTime() / 1000);
      case 'a': return DAYS[d.getUTCDay()];
      case 'A': return DAYS_LONG[d.getUTCDay()];
      case 'b': case 'h': return MONTHS[d.getUTCMonth()];
      case 'B': return MONTHS_LONG[d.getUTCMonth()];
      case 'u': return d.getUTCDay() || 7;
      case 'w': return d.getUTCDay();
      case 'j': return pad(Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1, 3);
      case 'Z': return 'UTC';
      case 'z': return '+0000';
      case 'n': return '\n';
      case 't': return '\t';
      case '%': return '%';
      default: return `%${c}`;
    }
  });
}

function parseDateString(s, now) {
  const t = s.trim().toLowerCase();
  const day = 864e5;
  if (t === 'now' || t === 'today') return now;
  if (t === 'yesterday') return new Date(now - day);
  if (t === 'tomorrow') return new Date(+now + day);
  let m;
  if ((m = t.match(/^@(\d+)$/))) return new Date(Number(m[1]) * 1000);
  if ((m = t.match(/^(-?\d+)\s*(second|minute|hour|day|week|month|year)s?(\s+ago)?$/))) {
    const sizes = { second: 1e3, minute: 6e4, hour: 36e5, day, week: 7 * day, month: 30 * day, year: 365 * day };
    const n = Number(m[1]) * sizes[m[2]] * (m[3] ? -1 : 1);
    return new Date(+now + n);
  }
  const parsed = new Date(/z$|[+-]\d\d:?\d\d$/.test(t) ? s : `${s.trim().replace(' ', 'T')}${s.includes(':') ? '' : 'T00:00:00'}Z`);
  if (!isNaN(parsed)) return parsed;
  return null;
}

// Basic/extended POSIX regular expression -> JavaScript RegExp
export function toRegex(pattern, { extended = false, ignoreCase = false, word = false, fixed = false, global = false } = {}) {
  let src;
  if (fixed) src = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  else {
    src = pattern
      .replace(/\[\[:digit:\]\]/g, '[0-9]').replace(/\[:digit:\]/g, '0-9')
      .replace(/\[\[:space:\]\]/g, '\\s').replace(/\[:space:\]/g, '\\s')
      .replace(/\[\[:alpha:\]\]/g, '[A-Za-z]').replace(/\[:alpha:\]/g, 'A-Za-z')
      .replace(/\[\[:alnum:\]\]/g, '[A-Za-z0-9]').replace(/\[:alnum:\]/g, 'A-Za-z0-9')
      .replace(/\[\[:upper:\]\]/g, '[A-Z]').replace(/\[:upper:\]/g, 'A-Z')
      .replace(/\[\[:lower:\]\]/g, '[a-z]').replace(/\[:lower:\]/g, 'a-z')
      .replace(/\[\[:punct:\]\]/g, '[!-/:-@[-`{-~]');
    if (!extended) {
      // In basic regex, + ? | ( ) { } are literal unless backslashed
      let out = '';
      for (let i = 0; i < src.length; i++) {
        const c = src[i];
        if (c === '\\' && i + 1 < src.length) {
          const n = src[++i];
          out += '+?|(){}'.includes(n) ? n : `\\${n}`;
        } else out += '+?|(){}'.includes(c) ? `\\${c}` : c;
      }
      src = out;
    }
  }
  if (word) src = `\\b(?:${src})\\b`;
  return new RegExp(src, (ignoreCase ? 'i' : '') + (global ? 'g' : ''));
}

const modeString = (node) => {
  const m = node.mode;
  const bits = 'rwxrwxrwx'.split('').map((ch, i) => (m & (1 << (8 - i)) ? ch : '-'));
  // setuid, setgid and the sticky bit (the t at the end of /tmp's drwxrwxrwt) take the place of an x
  const special = (i, bit, ch) => { if (m & bit) bits[i] = bits[i] === 'x' ? ch : ch.toUpperCase(); };
  special(2, 0o4000, 's');
  special(5, 0o2000, 's');
  special(8, 0o1000, 't');
  return (node.type === 'dir' ? 'd' : '-') + bits.join('');
};

// A path found under `start` (as the command was given it), shown the same way: start + the rest
const shownUnder = (start, startAbs, path) => (path === startAbs ? start : start.replace(/\/$/, '') + path.slice(startAbs.length === 1 ? 0 : startAbs.length));

const lsDate = (ms, now) => {
  const d = new Date(ms);
  const recent = Math.abs(now - d) < 180 * 864e5;
  return `${MONTHS[d.getUTCMonth()]} ${pad(d.getUTCDate(), 2, ' ')} ${recent ? `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : ` ${d.getUTCFullYear()}`}`;
};

const unescapeEcho = (s) =>
  s.replace(/\\(\\|n|t|r|a|b|e|0[0-7]{0,3}|c)/g, (m, c) => ({ '\\': '\\', n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', e: '\x1b', c: '\u0000STOP' })[c] ?? String.fromCharCode(parseInt(c.slice(1) || '0', 8)));

function printfFormat(fmt, args) {
  const f = unescapeEcho(fmt);
  let out = '';
  let ai = 0;
  const spec = /%([-+ 0#]*)(\d+|\*)?(?:\.(\d+))?([sdifxXoceEgG%b])/g;
  do {
    let consumed = false;
    out += f.replace(spec, (_, flags, width, prec, conv) => {
      if (conv === '%') return '%';
      consumed = true;
      let arg = args[ai++];
      let s;
      switch (conv) {
        case 's': s = arg ?? ''; if (prec !== undefined) s = s.slice(0, Number(prec)); break;
        case 'b': s = unescapeEcho(arg ?? ''); break;
        case 'c': s = (arg ?? '').charAt(0); break;
        case 'd': case 'i': {
          const n = Math.trunc(Number(arg ?? 0)) || 0;
          s = String(Math.abs(n));
          if (prec !== undefined) s = s.padStart(Number(prec), '0');
          s = (n < 0 ? '-' : flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '') + s;
          break;
        }
        case 'f': case 'e': case 'E': case 'g': case 'G': {
          const n = Number(arg ?? 0) || 0;
          const p = prec === undefined ? 6 : Number(prec);
          s = conv === 'f' ? n.toFixed(p) : conv.toLowerCase() === 'e' ? n.toExponential(p) : String(Number(n.toPrecision(p || 1)));
          if (conv === 'E' || conv === 'G') s = s.toUpperCase();
          if (flags.includes('+') && n >= 0) s = `+${s}`;
          break;
        }
        case 'x': s = (Math.trunc(Number(arg ?? 0)) || 0).toString(16); break;
        case 'X': s = (Math.trunc(Number(arg ?? 0)) || 0).toString(16).toUpperCase(); break;
        case 'o': s = (Math.trunc(Number(arg ?? 0)) || 0).toString(8); break;
        default: s = '';
      }
      const w = width ? Number(width) : 0;
      if (s.length < w) {
        if (flags.includes('-')) s = s.padEnd(w);
        else if (flags.includes('0') && /[dfieEgGxXo]/.test(conv)) {
          const sign = /^[-+ ]/.test(s) ? s[0] : '';
          s = sign + s.slice(sign.length).padStart(w - sign.length, '0');
        } else s = s.padStart(w);
      }
      return s;
    });
    if (!consumed) break;
  } while (ai < args.length);
  const stop = out.indexOf('\u0000STOP');
  return stop === -1 ? out : out.slice(0, stop);
}

// ---------------------------------------------------------------------------
// test / [ / [[
// ---------------------------------------------------------------------------
// `lazy` (only for [[ ]] as written on a command line): the words arrive as
// they were typed, and each is expanded when the test gets to it. That is how
// Bash does it: in [[ -f x || $(cat x) != y ]] the part after || never runs when
// the first part is true, and a quoted right side of == or != is plain text,
// not a pattern.
function evalTest(ctx, args, extended, lazy = false, shown = []) {
  const { fs, shell } = ctx;
  let pos = 0;
  const peek = () => args[pos];
  const next = () => args[pos++];
  // The word at position i, expanded now. `shown` keeps it for set -x.
  const value = (i, pattern = false) => {
    if (!lazy) return args[i];
    const text = shell.expandWord(args[i], { split: false, glob: false, pattern }).join(' ');
    shown[i] = pattern ? text.replace(/\\(.)/gs, '$1') : text;
    return text;
  };
  const toInt = (s) => {
    if (!/^\s*-?\d+\s*$/.test(s ?? '')) throw new UsageError(`${extended ? '[[' : '['}: ${s}: integer expression expected`);
    return Number(s);
  };
  // A file behind a folder the one asking may not enter is not there for them
  const seen = (a) => !fs.denied(a);
  const unary = {
    '-e': (a) => seen(a) && fs.exists(a), '-f': (a) => seen(a) && fs.isFile(a), '-d': (a) => seen(a) && fs.isDir(a),
    '-s': (a) => seen(a) && fs.isFile(a) && fs.node(a).content.length > 0,
    // -r -w -x: may the one running this read, write, run (or enter) it?
    '-r': (a) => fs.can(a, 'r'), '-w': (a) => fs.can(a, 'w'), '-x': (a) => fs.can(a, 'x'),
    '-z': (a) => a.length === 0, '-n': (a) => a.length > 0,
    '-L': () => false, '-h': () => false,
  };
  // In [[ ]] the right side of = == != is a pattern, where * also covers / and line breaks
  const like = (a, b) => new RegExp(globToRegex(b).source.replace(/\[\^\/\]/g, '[^]')).test(a);
  const binary = {
    '=': (a, b) => (extended ? like(a, b) : a === b),
    '==': (a, b) => (extended ? like(a, b) : a === b),
    '!=': (a, b) => (extended ? !like(a, b) : a !== b),
    '=~': (a, b) => new RegExp(b).test(a),
    '<': (a, b) => a < b, '>': (a, b) => a > b,
    '-eq': (a, b) => toInt(a) === toInt(b), '-ne': (a, b) => toInt(a) !== toInt(b),
    '-lt': (a, b) => toInt(a) < toInt(b), '-le': (a, b) => toInt(a) <= toInt(b),
    '-gt': (a, b) => toInt(a) > toInt(b), '-ge': (a, b) => toInt(a) >= toInt(b),
    '-nt': (a, b) => (fs.node(a)?.mtime ?? 0) > (fs.node(b)?.mtime ?? 0),
    '-ot': (a, b) => (fs.node(a)?.mtime ?? 0) < (fs.node(b)?.mtime ?? 0),
  };
  const PATTERN_OPS = new Set(['=', '==', '!=']);
  const OR = extended ? '||' : '-o';
  const AND = extended ? '&&' : '-a';

  // `active` is false for a part whose answer no longer matters (the right
  // side of || after a true, of && after a false): it is read past, not run
  function orExpr(active) {
    let v = andExpr(active);
    while (peek() === OR) { next(); const r = andExpr(active && !v); v = v || r; }
    return v;
  }
  function andExpr(active) {
    let v = notExpr(active);
    while (peek() === AND) { next(); const r = notExpr(active && v); v = v && r; }
    return v;
  }
  function notExpr(active) {
    if (peek() === '!') { next(); return !notExpr(active); }
    return primary(active);
  }
  function primary(active) {
    const a = next();
    if (a === undefined) return false;
    if (a === '(') {
      const v = orExpr(active);
      if (next() !== ')') throw new UsageError(`${extended ? '[[' : '['}: missing ')'`);
      return v;
    }
    const at = pos - 1;
    if (unary[a] && peek() !== undefined && !binary[peek()]) {
      next();
      return active && unary[a](value(at + 1));
    }
    if (binary[peek()]) {
      const op = next();
      const b = next();
      if (b === undefined) throw new UsageError(`${extended ? '[[' : '['}: ${op}: argument expected`);
      return active && binary[op](value(at), value(at + 2, extended && PATTERN_OPS.has(op)));
    }
    if (unary[a] && peek() === undefined) return true; // [ -n ] is true: "-n" is a non-empty string
    return active && value(at).length > 0;
  }
  const result = orExpr(true);
  if (pos < args.length) throw new UsageError(`${extended ? '[[' : '['}: too many arguments`);
  return result;
}

const testCmd = (ctx, args, extended = false, lazy = false) => {
  const shown = [...args];
  try {
    return evalTest(ctx, args, extended, lazy, shown) ? 0 : 1;
  } catch (e) {
    if (e instanceof UsageError) { ctx.err(`bash: ${e.message}\n`); return 2; }
    throw e;
  } finally {
    // set -x shows [[ ]] with the values it compared (execSimple left the line to us)
    if (lazy && ctx.shell.options.xtrace) ctx.err(`+ [[ ${shown.join(' ')} ]]\n`);
  }
};

// ---------------------------------------------------------------------------
// find
// ---------------------------------------------------------------------------

// Real find has these; the practice shell says so, in its own words
const FIND_NOT_HERE = new Set(['-o', '-or', '(', ')', '-prune', '-printf', '-fprintf', '-fprint', '-ls', '-quit', '-regex', '-iregex', '-ok', '-execdir', '-okdir',
  '-links', '-inum', '-samefile', '-atime', '-ctime', '-amin', '-cmin', '-newermt', '-anewer', '-cnewer', '-executable', '-readable', '-writable', '-depth', '-xdev', '-mount',
  '-follow', '-nouser', '-nogroup', '-uid', '-gid', '-true', '-false', '-daystart', '-lname', '-ilname', '-ipath', '-wholename', '-iwholename', '-fstype', '-used']);

// find -exec, xargs and sudo start programs. A shell function, or a builtin
// that exists only inside the shell (cd, export), is not a program.
const PROGRAM_BUILTINS = new Set(['echo', 'printf', 'pwd', 'test', '[', 'true', 'false']);
const startable = (shell, name) => {
  const found = shell.locate(name);
  return !!found && found.kind !== 'function' && (found.kind !== 'builtin' || PROGRAM_BUILTINS.has(name));
};

function findCmd(ctx) {
  const { args, fs, shell } = ctx;
  const paths = [];
  let i = 0;
  while (i < args.length && !args[i].startsWith('-') && args[i] !== '!' && args[i] !== '(') paths.push(args[i++]);
  if (!paths.length) paths.push('.');
  const tests = [];
  let maxdepth = Infinity;
  let mindepth = 0;
  let action = null;
  let negateNext = false;
  for (; i < args.length; i++) {
    const a = args[i];
    const val = () => {
      const v = args[++i];
      if (v === undefined) throw new UsageError(`find: missing argument to \`${a}'`);
      return v;
    };
    let t = null;
    switch (a) {
      case '!': case '-not': negateNext = true; continue;
      case '-name': { const re = globToRegex(val()); t = (p) => re.test(baseOf(p.path)); break; }
      case '-iname': { const re = new RegExp(globToRegex(val()).source, 'i'); t = (p) => re.test(baseOf(p.path)); break; }
      case '-path': { const re = new RegExp(globToRegex(val()).source.replace(/\[\^\/\]\*/g, '.*')); t = (p) => re.test(p.shown); break; }
      case '-type': {
        const ty = val();
        // d and f are what the pretend disk has; links, devices and the like exist on a real one, and match nothing here
        if (!/^[dfbclps]$/.test(ty)) throw new UsageError(`find: Unknown argument to -type: ${ty}`);
        t = (p) => (ty === 'd' ? p.node.type === 'dir' : ty === 'f' && p.node.type === 'file');
        break;
      }
      case '-mtime': case '-mmin': {
        const v = val();
        const unit = a === '-mtime' ? 864e5 : 6e4;
        const n = Number(v.replace(/^[+-]/, ''));
        t = (p) => {
          const age = Math.floor((shell.now() - p.node.mtime) / unit);
          return v.startsWith('+') ? age > n : v.startsWith('-') ? age < n : age === n;
        };
        break;
      }
      case '-size': {
        const v = val();
        const m = v.match(/^([+-]?)(\d+)([ckMG]?)$/);
        if (!m) throw new UsageError(`find: invalid -size '${v}'`);
        const mult = { c: 1, k: 1024, M: 1024 ** 2, G: 1024 ** 3, '': 512 }[m[3]];
        t = (p) => {
          const size = p.node.type === 'file' ? p.node.content.length : 0;
          const lim = Number(m[2]) * mult;
          return m[1] === '+' ? size > lim : m[1] === '-' ? size < lim : Math.ceil(size / mult) === Number(m[2]);
        };
        break;
      }
      case '-empty': t = (p) => (p.node.type === 'file' ? !p.node.content.length : !Object.keys(p.node.children).length); break;
      case '-newer': { const ref = fs.node(val()); t = (p) => p.node.mtime > (ref?.mtime ?? 0); break; }
      // -perm 640: exactly this mode. -perm -640: at least these bits.
      case '-perm': {
        const v = val();
        const m = v.match(/^(-?)([0-7]{1,4})$/);
        if (!m && /^[-/]?[ugoa]*[+=-]|^\//.test(v)) throw new UsageError(`find: (practice shell) -perm takes a number here: -perm 640 (exactly) or -perm -640 (at least these bits)`);
        if (!m) throw new UsageError(`find: invalid mode '${v}'`);
        const want = parseInt(m[2], 8);
        t = m[1] ? (p) => (p.node.mode & want) === want : (p) => (p.node.mode & 0o7777) === want;
        break;
      }
      // -user and -group take a name or a number (-user 0 is root). A number
      // no account has is accepted, as by GNU find, and matches nothing here.
      case '-user': {
        const v = val();
        const user = shell.accounts.user(v);
        if (!user && !/^\d+$/.test(v)) throw new UsageError(`find: '${v}' is not the name of a known user`);
        t = (p) => !!user && p.node.owner === user.name;
        break;
      }
      case '-group': {
        const v = val();
        const group = shell.accounts.group(v);
        if (!group && !/^\d+$/.test(v)) throw new UsageError(`find: '${v}' is not the name of an existing group`);
        t = (p) => !!group && p.node.group === group.name;
        break;
      }
      // Tests in a row already mean "and"
      case '-a': case '-and': continue;
      case '-maxdepth': maxdepth = Number(val()); continue;
      case '-mindepth': mindepth = Number(val()); continue;
      case '-print': action = action || 'print'; continue;
      case '-print0': action = action || 'print0'; continue;
      case '-delete': action = 'delete'; continue;
      case '-exec': {
        // The command ends at \; (once per file) or at {} + (once, with every
        // file). Without that ending find refuses, and nothing is run.
        const cmd = [];
        while (++i < args.length && args[i] !== ';' && !(args[i] === '+' && cmd[cmd.length - 1] === '{}')) cmd.push(args[i]);
        if (i >= args.length || !cmd.length) throw new UsageError("find: missing argument to `-exec'");
        action = { exec: cmd, batch: args[i] === '+' };
        continue;
      }
      default:
        if (FIND_NOT_HERE.has(a)) throw new UsageError(`find: (practice shell) ${a} is not available here. Tests: -name -iname -path -type -perm -user -group -size -mtime -mmin -newer -empty -maxdepth -mindepth, each with ! in front for "not". Actions: -print -print0 -exec -delete.`);
        throw new UsageError(`find: unknown predicate \`${a}'`);
    }
    if (negateNext) { const inner = t; t = (p) => !inner(p); negateNext = false; }
    tests.push(t);
  }

  // What find itself could not do (a missing start folder, a folder it may
  // not open) makes it end with 1; it still reports everything else
  let status = 0;
  const matches = [];
  for (const start of paths) {
    if (fs.denied(start)) { ctx.err(`find: '${start}': Permission denied\n`); status = 1; continue; }
    if (!fs.exists(start)) { ctx.err(`find: '${start}': No such file or directory\n`); status = 1; continue; }
    const startAbs = fs.resolve(start);
    const onDenied = (path) => { ctx.err(`find: '${shownUnder(start, startAbs, path)}': Permission denied\n`); status = 1; };
    for (const { path, node } of fs.walk(start, { onDenied, maxDepth: maxdepth })) {
      const rel = shownUnder(start, startAbs, path);
      const depth = path === startAbs ? 0 : path.slice(startAbs.length).split('/').filter(Boolean).length;
      if (depth < mindepth) continue;
      const p = { path, node, shown: rel };
      if (tests.every((t) => t(p))) matches.push(p);
    }
  }
  if (action === 'delete') {
    for (const p of [...matches].reverse()) {
      if (!fs.exists(p.path)) continue;
      try {
        fs.remove(p.path, { recursive: true });
      } catch (e) {
        if (!(e instanceof FsError)) throw e;
        ctx.err(`find: cannot delete '${p.shown}': Permission denied\n`);
        status = 1;
      }
    }
    return status;
  }
  if (action?.exec) {
    // -exec cmd {} \;  runs once per file, and a failing run does not change
    // find's exit status. -exec cmd {} +  runs once with every file, and does.
    // With \; every {} is replaced, also inside a word ({}.bak); with + only the {} that stands alone
    const run = (files) => {
      const words = action.batch
        ? action.exec.flatMap((w) => (w === '{}' ? files : [w]))
        : action.exec.map((w) => w.split('{}').join(files[0]));
      if (words[0] && !words[0].includes('/') && !startable(shell, words[0])) {
        ctx.err(`find: '${words[0]}': No such file or directory\n`);
        return 127;
      }
      return shell.invoke(words, ctx.io);
    };
    if (action.batch) {
      if (matches.length && run(matches.map((m) => m.shown)) !== 0) status = 1;
    } else for (const m of matches) run([m.shown]);
    return status;
  }
  if (action === 'print0') ctx.out(matches.map((m) => `${m.shown}\0`).join(''));
  else ctx.out(joinLines(matches.map((m) => m.shown)));
  return status;
}

// ---------------------------------------------------------------------------
// tar (archives are stored as JSON inside the fake file)
// ---------------------------------------------------------------------------
const TAR_MAGIC = '\u0000PRACTICE-TAR\u0000';

function tarCmd(ctx) {
  const { fs } = ctx;
  let args = [...ctx.args];
  // "tar czf x.tgz dir" (no dash) is common
  if (args[0] && !args[0].startsWith('-') && /^[cxtzvfC]+$/.test(args[0])) args[0] = `-${args[0]}`;
  const { opts, rest } = getopts('tar', args, { flags: 'cxtzvjp', values: 'fC', long: { create: 'c', extract: 'x', list: 't', gzip: 'z', verbose: 'v', file: 'f', directory: 'C' } });
  if (!opts.f) throw new UsageError('tar: Refusing to write archive contents to terminal (missing -f option?)');
  if (opts.c) {
    if (!rest.length) throw new UsageError('tar: Cowardly refusing to create an empty archive');
    const base = opts.C ? fs.resolve(opts.C) : fs.cwd;
    const entries = {};
    let failed = false;
    for (const item of rest) {
      const abs = fs.resolve(item, base);
      if (!fs.exists(abs)) { ctx.err(`tar: ${item}: Cannot stat: No such file or directory\n`); continue; }
      const absBase = fs.resolve(item.startsWith('/') ? '/' : '.', base);
      const relOf = (path) => path.slice(absBase === '/' ? 1 : absBase.length + 1);
      // A file or folder the one running tar may not read is reported and left out
      const cannot = (path) => { ctx.err(`tar: ${relOf(path)}: Cannot open: Permission denied\n`); failed = true; };
      if (fs.denied(abs)) { cannot(abs); continue; }
      for (const { path, node } of fs.walk(abs, { onDenied: cannot })) {
        if (node.type === 'file' && fs.denied(path, 'r')) { cannot(path); continue; }
        const rel = relOf(path) + (node.type === 'dir' ? '/' : '');
        entries[rel] = node.type === 'dir' ? null : node.content;
        if (opts.v) ctx.out(`${rel}\n`);
      }
    }
    // A gzip'd archive is about a third of the size for text
    const body = JSON.stringify(entries);
    const padding = opts.z ? '' : ' '.repeat(Math.round(body.length * 0.2));
    fs.write(opts.f, TAR_MAGIC + body + padding);
    if (failed) { ctx.err('tar: Exiting with failure status due to previous errors\n'); return 2; }
    return 0;
  }
  const raw = fs.read(opts.f);
  if (!raw.startsWith(TAR_MAGIC)) throw new UsageError(`tar: ${opts.f}: This does not look like a tar archive`);
  const entries = JSON.parse(raw.slice(TAR_MAGIC.length).trimEnd());
  if (opts.t) { ctx.out(joinLines(Object.keys(entries))); return 0; }
  if (opts.x) {
    const base = opts.C ? fs.resolve(opts.C) : fs.cwd;
    for (const [rel, content] of Object.entries(entries)) {
      const abs = fs.resolve(rel, base);
      if (content === null) fs.mkdir(abs, { parents: true });
      else { fs.mkdir(parentOf(abs), { parents: true }); fs.write(abs, content); }
      if (opts.v) ctx.out(`${rel}\n`);
    }
    return 0;
  }
  throw new UsageError('tar: You must specify one of the -c, -t, -x options');
}

// ---------------------------------------------------------------------------
// curl against the scenario's pretend web
// ---------------------------------------------------------------------------
function curlCmd(ctx) {
  const { shell, fs } = ctx;
  const { opts, rest } = getopts('curl', ctx.args, {
    flags: 'sSIifLkvO', values: 'owmXHdAu',
    long: { silent: 's', 'show-error': 'S', head: 'I', include: 'i', fail: 'f', location: 'L', insecure: 'k', output: 'o', 'write-out': 'w', 'max-time': 'm', 'connect-timeout': 'm', request: 'X', header: 'H', data: 'd', 'user-agent': 'A', verbose: 'v', 'remote-name': 'O' },
  });
  const url = rest[0];
  const fail = (code, msg) => {
    if (!opts.s || opts.S) ctx.err(`curl: (${code}) ${msg}\n`);
    return code;
  };
  if (!url) { ctx.err("curl: try 'curl --help' for more information\n"); return 2; }
  const normalized = url.replace(/^(?!https?:\/\/)/, 'http://');
  let site = shell.web[normalized] ?? shell.web[normalized.replace(/\/$/, '')] ?? shell.web[`${normalized.replace(/\/$/, '')}/`];
  if (!site) {
    // The host is known when the scenario has another address on it: then the
    // server answers, with 404 for a page it does not have
    const origin = (u) => u.match(/^https?:\/\/[^/?#]+/)?.[0];
    const known = Object.keys(shell.web).some((u) => origin(u) === origin(normalized));
    const [, host, port] = normalized.match(/^https?:\/\/([^/:?#]+)(?::(\d+))?/) || [];
    // This machine itself is always found; with no program listening on the port, the connection is refused
    if (!known && (host === 'localhost' || host === '127.0.0.1')) return fail(7, `Failed to connect to ${host} port ${port ?? (normalized.startsWith('https') ? 443 : 80)} after 0 ms: Couldn't connect to server`);
    if (!known) return fail(6, `Could not resolve host: ${host}`);
    site = { status: 404, body: 'Not Found\n', headers: { 'content-type': 'text/plain; charset=utf-8' } };
  }
  const ms = site.ms ?? 120;
  const maxTime = opts.m ? Number(opts.m) * 1000 : Infinity;
  if (site.timeout || ms > maxTime) return fail(28, `Operation timed out after ${Math.min(ms, maxTime)} milliseconds with 0 bytes received`);
  const status = site.status ?? 200;
  const body = site.body ?? '';
  const headers = { 'content-type': 'text/html; charset=utf-8', ...(site.headers || {}) };
  const headerText = `HTTP/2 ${status}\r\n${Object.entries(headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`;
  if (opts.f && status >= 400) {
    const code = fail(22, `The requested URL returned error: ${status}`);
    if (opts.w) ctx.out(writeOut(opts.w, { status, ms, size: 0, url: normalized }));
    return code;
  }
  const payload = opts.I ? headerText : (opts.i ? headerText : '') + body;
  if (opts.o) { if (opts.o !== '/dev/null') fs.write(opts.o, payload); }
  else if (opts.O) fs.write(baseOf(normalized) || 'index.html', payload);
  else ctx.out(payload);
  if (opts.w) ctx.out(writeOut(opts.w, { status, ms, size: body.length, url: normalized }));
  return 0;
}

const writeOut = (fmt, r) =>
  unescapeEcho(fmt).replace(/%\{(\w+)\}/g, (m, k) => ({
    http_code: String(r.status), response_code: String(r.status), time_total: (r.ms / 1000).toFixed(6),
    size_download: String(r.size), url_effective: r.url,
  })[k] ?? m);

// ---------------------------------------------------------------------------
// jq (just enough: paths, [], |, keys, length, -r)
// ---------------------------------------------------------------------------
function jqCmd(ctx) {
  const { opts, rest } = getopts('jq', ctx.args, { flags: 'rcne', long: { 'raw-output': 'r', 'compact-output': 'c' } });
  const filter = rest[0] ?? '.';
  const inputs = readInputs(ctx, rest.slice(1));
  const results = [];
  const applyPath = (values, segment) => {
    segment = segment.trim();
    if (segment === '.' || segment === '') return values;
    if (segment === 'keys') return values.map((v) => Object.keys(v).sort());
    if (segment === 'length') return values.map((v) => (v == null ? 0 : typeof v === 'object' ? Object.keys(v).length : String(v).length));
    if (!segment.startsWith('.')) throw new UsageError(`jq: error: unsupported filter '${segment}'`);
    const parts = segment.slice(1).match(/[^.[\]]+|\[\d*\]/g) || [];
    let cur = values;
    for (const part of parts) {
      if (part === '[]') cur = cur.flatMap((v) => (v && typeof v === 'object' ? Object.values(v) : []));
      else if (/^\[\d+\]$/.test(part)) cur = cur.map((v) => v?.[Number(part.slice(1, -1))] ?? null);
      else cur = cur.map((v) => (v && typeof v === 'object' ? v[part.replace(/^"|"$/g, '')] ?? null : null));
    }
    return cur;
  };
  for (const { text } of inputs) {
    let docs;
    try {
      docs = [JSON.parse(text)];
    } catch {
      ctx.err('jq: error: input is not valid JSON\n');
      return 2;
    }
    for (const seg of filter.split('|')) docs = applyPath(docs, seg);
    results.push(...docs);
  }
  for (const v of results) {
    if (opts.r && typeof v === 'string') ctx.out(`${v}\n`);
    else ctx.out(`${JSON.stringify(v, null, opts.c ? 0 : 2)}\n`);
  }
  return 0;
}

// ---------------------------------------------------------------------------
// sed (s, d, p with optional address)
// ---------------------------------------------------------------------------
function sedCmd(ctx) {
  const { fs } = ctx;
  const usage = (message) => {
    if (message) ctx.err(`${message}\n`);
    ctx.err('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n');
    return 1;
  };
  const scripts = [];
  const files = [];
  let quiet = false;
  let extended = false;
  let inPlace = null; // null: print the result. '' or a suffix: change the file itself (-i, -i.bak)
  const args = ctx.args;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { files.push(...args.slice(i + 1)); break; }
    if (a.startsWith('--')) {
      const [key, value] = a.slice(2).split(/=(.*)/s);
      if (key === 'quiet' || key === 'silent') quiet = true;
      else if (key === 'regexp-extended') extended = true;
      else if (key === 'in-place') inPlace = value ?? '';
      else if (key === 'expression') scripts.push(value ?? args[++i] ?? '');
      else if (key !== 'separate') return usage(`sed: unrecognized option '--${key}'`);
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const f = a[j];
        if (f === 'n') quiet = true;
        else if (f === 'E' || f === 'r') extended = true;
        else if (f === 's') continue;
        // -i.bak: what follows the i, in the same word, is the suffix of a backup copy
        else if (f === 'i') { inPlace = a.slice(j + 1); break; }
        else if (f === 'e') {
          const value = a.slice(j + 1) || args[++i];
          if (value === undefined) return usage("sed: option requires an argument -- 'e'");
          scripts.push(value);
          break;
        } else return usage(`sed: invalid option -- '${f}'`);
      }
      continue;
    }
    files.push(a);
  }
  // Without -e, the first word that is not an option is the script
  let macForm = false;
  if (!scripts.length) {
    if (!files.length) return usage();
    scripts.push(files.shift());
    macForm = inPlace === '' && scripts[0] === '';
  }
  // Every -e is kept, in the order given. A script sed can't read is refused
  // before any file is opened, so nothing is half changed.
  let commands;
  try {
    commands = splitSed(scripts.join('\n')).map((c) => parseSedCommand(c.trim(), extended)).filter(Boolean);
  } catch (e) {
    if (!(e instanceof SedScriptError)) throw e;
    ctx.err(`sed: -e expression #1, char ${e.at}: ${e.message}\n`);
    return 1;
  }
  const process = (text) => {
    const out = [];
    const ls = lines(text);
    ls.forEach((line, idx) => {
      let deleted = false;
      let printedExtra = [];
      for (const c of commands) {
        if (!c.match(line, idx + 1, idx === ls.length - 1)) continue;
        if (c.op === 'd') { deleted = true; break; }
        if (c.op === 'p') printedExtra.push(line);
        if (c.op === 's') {
          const before = line;
          if (c.nth) {
            // s/a/b/2: the second match on the line; s/a/b/2g: the second and every later one
            let seen = 0;
            line = line.replace(c.all, (found) => (++seen === c.nth || (c.global && seen > c.nth) ? found.replace(c.one, c.replacement) : found));
          } else line = line.replace(c.re, c.replacement);
          if (c.print && before !== line) printedExtra.push(line);
        }
      }
      if (!deleted) {
        out.push(...printedExtra);
        if (!quiet) out.push(line);
      }
    });
    return joinLines(out);
  };

  let status = 0;
  // A file sed can't read: a message, exit status 2, and the other files are still done
  const readable = (f) => {
    const node = fs.node(f);
    if (fs.denied(f) || (node && fs.denied(f, 'r'))) { ctx.err(`sed: can't read ${f}: Permission denied\n`); status = 2; return null; }
    if (!node) { ctx.err(`sed: can't read ${f}: No such file or directory\n`); status = 2; return null; }
    return node;
  };

  if (inPlace !== null) {
    if (!files.length) { ctx.err('sed: no input files\n'); return 4; }
    for (const f of files) {
      const node = readable(f);
      if (!node) continue;
      if (node.type === 'dir') { ctx.err(`sed: couldn't edit ${f}: not a regular file\n`); status = 4; continue; }
      // sed writes a new file next to the old one and swaps them, so it is the
      // folder that has to be writable. The file keeps its mode and its owner.
      const abs = fs.resolve(f);
      if (fs.denied(parentOf(abs), 'w')) {
        const name = Array.from({ length: 6 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 62)]).join('');
        ctx.err(`sed: couldn't open temporary file ${f.includes('/') ? f.replace(/\/[^/]*$/, '') : '.'}/sed${name}: Permission denied\n`);
        return 4;
      }
      if (inPlace) fs.node(parentOf(abs)).children[baseOf(abs) + inPlace] = { ...node };
      node.content = process(node.content);
      node.mtime = Date.now();
      // The new file is made by whoever runs sed: root hands it back to the
      // old owner, anyone else ends up owning it
      if (!fs.who.root && node.owner !== fs.who.user) Object.assign(node, { owner: fs.who.user, group: fs.who.group });
    }
    if (macForm) ctx.err("sed: (practice shell) sed -i '' is how the Mac writes it. This is a Linux server (GNU sed): leave the '' out, as in sed -i 's/old/new/' file\n");
    return status;
  }
  if (!files.length) { ctx.out(process(ctx.stdin)); return 0; }
  for (const f of files) {
    if (f === '-') { ctx.out(process(ctx.stdin)); continue; }
    const node = readable(f);
    if (!node) continue;
    if (node.type === 'dir') { ctx.err(`sed: read error on ${f}: Is a directory\n`); status = 4; continue; }
    ctx.out(process(node.content));
  }
  return status;
}

const splitSed = (script) => {
  const parts = [];
  let cur = '';
  let inS = 0;
  for (let i = 0; i < script.length; i++) {
    const c = script[i];
    if (c === '\\') { cur += c + (script[++i] ?? ''); continue; }
    if (inS === 0 && c === 's' && /^[^a-zA-Z0-9\s\\]/.test(script[i + 1] ?? '') && !/[a-zA-Z]$/.test(cur.trim())) { inS = 3; cur += c; const d = script[++i]; cur += d; parts.delim = d; continue; }
    if (inS > 0 && c === parts.delim) { inS--; cur += c; if (inS === 1) inS = 0; continue; }
    if (inS === 0 && (c === ';' || c === '\n')) { parts.push(cur); cur = ''; continue; }
    cur += c;
  }
  parts.push(cur);
  return parts;
};

// A substitution GNU sed refuses: `at` is the character it points at, counted
// from 1 in the command (exact when the script is one command, as it mostly is)
class SedScriptError extends Error {
  constructor(message, at) { super(message); this.at = at; }
}

function parseSedCommand(cmd, extended) {
  if (!cmd) return null;
  const whole = cmd.length;
  let match = () => true;
  let m;
  if ((m = cmd.match(/^\/((?:\\.|[^/])*)\//))) {
    const re = toRegex(m[1], { extended });
    match = (line) => re.test(line);
    cmd = cmd.slice(m[0].length).trim();
  } else if ((m = cmd.match(/^(\d+|\$)(?:,(\d+|\$))?/))) {
    const a = m[1];
    const b = m[2];
    match = (line, n, last) => {
      const at = (x) => (x === '$' ? last : n === Number(x));
      if (b === undefined) return at(a);
      const lo = a === '$' ? Infinity : Number(a);
      return n >= lo && (b === '$' || n <= Number(b));
    };
    cmd = cmd.slice(m[0].length).trim();
  }
  if (cmd === 'd' || cmd === 'p') return { op: cmd, match };
  if (cmd.startsWith('s')) {
    const delim = cmd[1];
    const before = whole - cmd.length; // an address in front of the s
    const parts = [];
    let cur = '';
    let i = 2;
    // The pattern and the replacement each end at the delimiter; what is left are the flags
    for (; i < cmd.length && parts.length < 2; i++) {
      if (cmd[i] === '\\' && cmd[i + 1] === delim) { cur += delim; i++; continue; }
      if (cmd[i] === '\\' && i + 1 < cmd.length) { cur += cmd[i] + cmd[i + 1]; i++; continue; }
      if (cmd[i] === delim) { parts.push(cur); cur = ''; continue; }
      cur += cmd[i];
    }
    if (parts.length < 2) throw new SedScriptError("unterminated `s' command", before + cmd.length);
    const [pattern, replacement] = parts;
    const flags = cmd.slice(i);
    // s/^DIR=.*/DIR=/var/log/ : the third / ends the replacement, and "var/log/" is not a flag
    const bad = flags.search(/[^gpiIemM0-9 ]/);
    if (bad !== -1) throw new SedScriptError("unknown option to `s'", before + i + bad + 1);
    const notHere = flags.match(/[emM]/);
    if (notHere) throw new UsageError(`sed: (practice shell) the ${notHere[0]} flag of s/// is not available here. Flags here: g, i, p and a number (s/a/b/2: the second match).`);
    const ignoreCase = flags.includes('i') || flags.includes('I');
    const global = flags.includes('g');
    const nth = Number(flags.match(/\d+/)?.[0] ?? 0);
    const re = toRegex(pattern, { extended, ignoreCase, global });
    // sed uses & and \1; JavaScript uses $& and $1
    const jsReplacement = replacement.replace(/\$/g, '$$$$').replace(/\\([0-9])/g, '$$$1').replace(/(^|[^\\])&/g, '$1$$&').replace(/\\&/g, '&').replace(/\\n/g, '\n').replace(/\\\//g, '/');
    return {
      op: 's', match, re, replacement: jsReplacement, print: flags.includes('p'), nth, global,
      all: toRegex(pattern, { extended, ignoreCase, global: true }), one: toRegex(pattern, { extended, ignoreCase }),
    };
  }
  throw new UsageError(`sed: unsupported command: ${cmd}`);
}

// ---------------------------------------------------------------------------
// tr
// ---------------------------------------------------------------------------
const expandTrSet = (set) => {
  const s = set
    .replace(/\[:upper:\]/g, 'A-Z').replace(/\[:lower:\]/g, 'a-z').replace(/\[:digit:\]/g, '0-9')
    .replace(/\[:alpha:\]/g, 'a-zA-Z').replace(/\[:alnum:\]/g, 'a-zA-Z0-9').replace(/\[:space:\]/g, ' \t\n\r')
    .replace(/\[:punct:\]/g, '!-/:-@[-`{-~');
  const chars = [];
  const unesc = unescapeEcho(s);
  for (let i = 0; i < unesc.length; i++) {
    if (unesc[i + 1] === '-' && i + 2 < unesc.length) {
      for (let c = unesc.charCodeAt(i); c <= unesc.charCodeAt(i + 2); c++) chars.push(String.fromCharCode(c));
      i += 2;
    } else chars.push(unesc[i]);
  }
  return chars;
};

// ---------------------------------------------------------------------------
// The command table
// ---------------------------------------------------------------------------
const wrap = (fn) => (ctx) => {
  try {
    return fn(ctx);
  } catch (e) {
    if (e instanceof UsageError) { ctx.err(`${e.message}\n`); return 2; }
    if (e instanceof FsError) { ctx.err(`${ctx.name}: ${e.message}\n`); return 1; }
    throw e;
  }
};

const C = {};

C.echo = (ctx) => {
  const args = [...ctx.args];
  let newline = true;
  let escapes = false;
  while (args[0] && /^-[neE]+$/.test(args[0])) {
    const f = args.shift();
    if (f.includes('n')) newline = false;
    if (f.includes('e')) escapes = true;
    if (f.includes('E')) escapes = false;
  }
  let text = args.join(' ');
  if (escapes) {
    text = unescapeEcho(text);
    const stop = text.indexOf('\u0000STOP');
    if (stop !== -1) { ctx.out(text.slice(0, stop)); return 0; }
  }
  ctx.out(text + (newline ? '\n' : ''));
  return 0;
};

C.printf = (ctx) => {
  const [fmt, ...args] = ctx.args;
  if (fmt === undefined) { ctx.err('printf: usage: printf format [arguments]\n'); return 2; }
  ctx.out(printfFormat(fmt, args));
  return 0;
};

C.pwd = (ctx) => { ctx.out(`${ctx.fs.cwd}\n`); return 0; };

C.cd = (ctx) => {
  const { fs, shell } = ctx;
  let target = ctx.args[0] ?? shell.vars.HOME;
  if (target === '-') { target = shell.vars.OLDPWD; ctx.out(`${target}\n`); }
  if (!fs.exists(target)) { ctx.err(`bash: cd: ${target}: No such file or directory\n`); return 1; }
  if (!fs.isDir(target)) { ctx.err(`bash: cd: ${target}: Not a directory\n`); return 1; }
  // Entering a folder takes x on it, and on every folder above it
  if (fs.denied(target, 'x')) { ctx.err(`bash: cd: ${target}: Permission denied\n`); return 1; }
  shell.vars.OLDPWD = fs.cwd;
  fs.cwd = fs.resolve(target);
  shell.vars.PWD = fs.cwd;
  return 0;
};

C.ls = wrap((ctx) => {
  const { fs, shell } = ctx;
  const { opts, rest } = getopts('ls', ctx.args, { flags: 'lahtr1dRS', long: { all: 'a', 'human-readable': 'h' } });
  const targets = rest.length ? rest : ['.'];
  const now = shell.now();
  let status = 0;
  const blocks = [];
  const fileTargets = [];
  const dirTargets = [];
  for (const t of targets) {
    if (fs.denied(t)) { ctx.err(`ls: cannot access '${t}': Permission denied\n`); status = 2; continue; }
    if (!fs.exists(t)) { ctx.err(`ls: cannot access '${t}': No such file or directory\n`); status = 2; continue; }
    (fs.isDir(t) && !opts.d ? dirTargets : fileTargets).push(t);
  }
  const fmtEntries = (entries) => {
    let sorted = entries;
    if (opts.t) sorted = [...entries].sort((a, b) => b.node.mtime - a.node.mtime);
    if (opts.S) sorted = [...entries].sort((a, b) => (b.node.content?.length ?? 4096) - (a.node.content?.length ?? 4096));
    if (opts.r) sorted = [...sorted].reverse();
    if (!opts.l) {
      const names = sorted.map((e) => e.name);
      return ctx.io.tty && !opts['1'] ? (names.length ? names.join('  ') + '\n' : '') : joinLines(names);
    }
    const rows = sorted.map(({ name, node }) => {
      const size = node.type === 'dir' ? 4096 : node.content.length;
      return [modeString(node), '1', node.owner, node.group, opts.h ? human(size) : String(size), lsDate(node.mtime, now), name];
    });
    // Owner, group and size each get a column as wide as its longest entry
    const width = (i) => Math.max(1, ...rows.map((r) => r[i].length));
    const [owner, group, size] = [width(2), width(3), width(4)];
    return joinLines(rows.map((r) => `${r[0]} ${r[1]} ${r[2].padEnd(owner)} ${r[3].padEnd(group)} ${r[4].padStart(size)} ${r[5]} ${r[6]}`));
  };
  if (fileTargets.length) blocks.push(fmtEntries(fileTargets.map((t) => ({ name: t, node: fs.node(t) }))));
  // -R: every folder below the ones named gets a block of its own, under its path
  const queue = [...dirTargets];
  const titled = targets.length > 1 || opts.R;
  while (queue.length) {
    const d = queue.shift();
    // Listing a folder takes r on it
    if (fs.denied(d, 'r')) { ctx.err(`ls: cannot open directory '${d}': Permission denied\n`); status = 2; continue; }
    let names = fs.list(d);
    if (!opts.a) names = names.filter((n) => !n.startsWith('.'));
    const entries = names.map((n) => ({ name: n, node: fs.node(`${fs.resolve(d)}/${n}`) }));
    if (opts.R) queue.unshift(...entries.filter((e) => e.node.type === 'dir').map((e) => `${d.replace(/\/$/, '')}/${e.name}`));
    let block = '';
    if (titled) block += `${d}:\n`;
    if (opts.l) {
      const blocksUsed = entries.reduce((s, e) => s + Math.ceil((e.node.type === 'dir' ? 4096 : e.node.content.length) / 4096) * 4, 0);
      block += `total ${blocksUsed}\n`;
    }
    block += fmtEntries(entries);
    blocks.push(block);
  }
  ctx.out(blocks.join(titled ? '\n' : ''));
  return status;
});

C.cat = wrap((ctx) => {
  const { opts, rest } = getopts('cat', ctx.args, { flags: 'nA' });
  let status = 0;
  let n = 0;
  for (const f of rest.length ? rest : ['-']) {
    let text;
    try {
      text = f === '-' ? ctx.stdin : ctx.fs.read(f);
    } catch (e) {
      ctx.err(`cat: ${e.message}\n`);
      status = 1;
      continue;
    }
    if (opts.n) text = joinLines(lines(text).map((l) => `${String(++n).padStart(6)}\t${l}`));
    ctx.out(text);
  }
  return status;
});

const headTail = (which) => wrap((ctx) => {
  const args = ctx.args.map((a) => (/^-\d+$/.test(a) ? `-n${a.slice(1)}` : a));
  const { opts, rest } = getopts(which, args, { flags: 'qvf', values: 'nc', long: { lines: 'n', bytes: 'c', follow: 'f' } });
  const inputs = readInputs(ctx, rest);
  inputs.forEach(({ name, text }, i) => {
    if (inputs.length > 1) ctx.out(`${i ? '\n' : ''}==> ${name} <==\n`);
    if (opts.c) {
      const c = Number(opts.c);
      ctx.out(which === 'head' ? text.slice(0, c) : text.slice(-c));
      return;
    }
    const nSpec = String(opts.n ?? '10');
    const ls = lines(text);
    let picked;
    if (which === 'head') {
      const n = Number(nSpec);
      picked = n < 0 ? ls.slice(0, Math.max(0, ls.length + n)) : ls.slice(0, n);
    } else if (nSpec.startsWith('+')) picked = ls.slice(Math.max(0, Number(nSpec.slice(1)) - 1));
    else picked = ls.slice(Math.max(0, ls.length - Math.abs(Number(nSpec))));
    ctx.out(joinLines(picked));
  });
  if (which === 'tail' && opts.f) ctx.err('tail: (practice shell) -f would keep watching the file here; press Ctrl+C on a real server to stop\n');
  return 0;
});
C.head = headTail('head');
C.tail = headTail('tail');

C.wc = wrap((ctx) => {
  const { opts, rest } = getopts('wc', ctx.args, { flags: 'lwcm', long: { lines: 'l', words: 'w', bytes: 'c', chars: 'm' } });
  const which = opts.l || opts.w || opts.c || opts.m ? opts : { l: true, w: true, c: true };
  const inputs = readInputs(ctx, rest);
  const totals = { l: 0, w: 0, c: 0 };
  const rows = inputs.map(({ name, text }) => {
    const counts = { l: (text.match(/\n/g) || []).length, w: (text.match(/\S+/g) || []).length, c: text.length };
    for (const k of Object.keys(totals)) totals[k] += counts[k];
    return { name, counts };
  });
  if (inputs.length > 1) rows.push({ name: 'total', counts: totals });
  const keys = ['l', 'w', 'c'].filter((k) => which[k] || (k === 'c' && which.m));
  const single = keys.length === 1 && inputs.length === 1;
  const width = single ? 0 : Math.max(...rows.flatMap((r) => keys.map((k) => String(r.counts[k]).length)), inputs[0].name === null ? 7 : 1);
  for (const r of rows) {
    ctx.out(keys.map((k) => String(r.counts[k]).padStart(width)).join(' ') + (r.name ? ` ${r.name}` : '') + '\n');
  }
  return 0;
});

C.grep = wrap((ctx) => {
  const { opts, rest } = getopts('grep', ctx.args, {
    flags: 'ivcnEFoqwlLrhHsx', values: 'eABCm',
    long: { 'ignore-case': 'i', 'invert-match': 'v', count: 'c', 'line-number': 'n', 'extended-regexp': 'E', 'fixed-strings': 'F', 'only-matching': 'o', quiet: 'q', silent: 'q', 'word-regexp': 'w', 'files-with-matches': 'l', recursive: 'r', 'no-filename': 'h', 'with-filename': 'H', 'max-count': 'm', regexp: 'e' },
  });
  const patterns = opts.e !== undefined ? [opts.e] : [rest.shift()];
  if (patterns[0] === undefined) throw new UsageError('Usage: grep [OPTION]... PATTERNS [FILE]...');
  const re = toRegex(patterns.join('|'), { extended: opts.E || patterns.length > 1, ignoreCase: opts.i, word: opts.w, fixed: opts.F });
  const lineRe = opts.x ? new RegExp(`^(?:${re.source})$`, re.flags) : re;
  let files = rest;
  if (opts.r) {
    files = (files.length ? files : ['.']).flatMap((f) => (ctx.fs.isDir(f) ? ctx.fs.walk(f).filter((w) => w.node.type === 'file').map((w) => (f === '.' ? w.path.slice(ctx.fs.cwd.length + 1) : f.replace(/\/$/, '') + w.path.slice(ctx.fs.resolve(f).length))) : [f]));
  }
  const showName = !opts.h && (opts.H || files.length > 1 || opts.r);
  let any = false;
  let status = 0;
  for (const f of files.length ? files : ['-']) {
    let text;
    try {
      text = f === '-' ? ctx.stdin : ctx.fs.read(f);
    } catch (e) {
      if (!opts.s) ctx.err(`grep: ${e.message}\n`);
      status = 2;
      continue;
    }
    let count = 0;
    const prefix = showName ? `${f === '-' ? '(standard input)' : f}:` : '';
    const ls = lines(text);
    for (let i = 0; i < ls.length; i++) {
      const line = ls[i];
      const hit = lineRe.test(line) !== !!opts.v;
      if (!hit) continue;
      count++;
      any = true;
      if (opts.q || opts.c || opts.l || opts.L) continue;
      const num = opts.n ? `${i + 1}:` : '';
      if (opts.o && !opts.v) {
        for (const m of line.matchAll(new RegExp(re.source, re.flags + 'g'))) if (m[0]) ctx.out(`${prefix}${num}${m[0]}\n`);
      } else ctx.out(`${prefix}${num}${line}\n`);
      if (opts.m && count >= Number(opts.m)) break;
    }
    if (opts.c) ctx.out(`${prefix}${count}\n`);
    if (opts.l && count) ctx.out(`${f}\n`);
    if (opts.L && !count) ctx.out(`${f}\n`);
  }
  if (status === 2 && !any) return 2;
  return any ? 0 : 1;
});
C.egrep = (ctx) => C.grep({ ...ctx, args: ['-E', ...ctx.args] });

const humanValue = (s) => {
  const m = String(s).trim().match(/^(-?[\d.]+)([KMGTP]?)/i);
  if (!m) return 0;
  return Number(m[1]) * 1024 ** ' KMGTP'.indexOf((m[2] || ' ').toUpperCase());
};

C.sort = wrap((ctx) => {
  const { opts, rest } = getopts('sort', ctx.args, { flags: 'nruhfbVM', values: 'kto', long: { numeric: 'n', reverse: 'r', unique: 'u', 'human-numeric-sort': 'h', 'ignore-case': 'f', key: 'k', 'field-separator': 't', output: 'o' } });
  const all = readInputs(ctx, rest).flatMap(({ text }) => lines(text));
  const sep = opts.t;
  const keyOf = (line) => {
    if (!opts.k) return line;
    const [startSpec, endSpec] = String(opts.k).split(',');
    const start = parseInt(startSpec, 10);
    const end = endSpec ? parseInt(endSpec, 10) : null;
    const fields = sep ? line.split(sep) : line.trim().split(/\s+/);
    return fields.slice(start - 1, end ?? undefined).join(sep || ' ');
  };
  const numeric = opts.n || /n/.test(String(opts.k ?? ''));
  const humanSort = opts.h || /h/.test(String(opts.k ?? ''));
  const reverseKey = /r/.test(String(opts.k ?? '').replace(/^\d+/, ''));
  const cmp = (a, b) => {
    let ka = keyOf(a);
    let kb = keyOf(b);
    let r;
    if (humanSort) r = humanValue(ka) - humanValue(kb);
    else if (numeric) r = (parseFloat(ka) || 0) - (parseFloat(kb) || 0);
    else {
      if (opts.f) { ka = ka.toLowerCase(); kb = kb.toLowerCase(); }
      r = ka < kb ? -1 : ka > kb ? 1 : 0;
    }
    if (r === 0 && opts.k && !opts.u) r = a < b ? -1 : a > b ? 1 : 0;
    return (opts.r || reverseKey) ? -r : r;
  };
  let sorted = [...all].sort(cmp);
  if (opts.u) sorted = sorted.filter((l, i) => i === 0 || cmp(sorted[i - 1], l) !== 0);
  if (opts.o) ctx.fs.write(opts.o, joinLines(sorted));
  else ctx.out(joinLines(sorted));
  return 0;
});

C.uniq = wrap((ctx) => {
  const { opts, rest } = getopts('uniq', ctx.args, { flags: 'cdui', long: { count: 'c', repeated: 'd', unique: 'u', 'ignore-case': 'i' } });
  const ls = readInputs(ctx, rest.slice(0, 1)).flatMap(({ text }) => lines(text));
  const groups = [];
  for (const l of ls) {
    const last = groups[groups.length - 1];
    const same = last && (opts.i ? last.line.toLowerCase() === l.toLowerCase() : last.line === l);
    if (same) last.count++;
    else groups.push({ line: l, count: 1 });
  }
  const out = groups
    .filter((g) => (opts.d ? g.count > 1 : opts.u ? g.count === 1 : true))
    .map((g) => (opts.c ? `${String(g.count).padStart(7)} ${g.line}` : g.line));
  if (rest[1]) ctx.fs.write(rest[1], joinLines(out));
  else ctx.out(joinLines(out));
  return 0;
});

const parseRanges = (spec) => spec.split(',').map((part) => {
  const [a, b] = part.split('-');
  if (!part.includes('-')) return [Number(a), Number(a)];
  return [a ? Number(a) : 1, b ? Number(b) : Infinity];
});

C.cut = wrap((ctx) => {
  const { opts, rest } = getopts('cut', ctx.args, { flags: 's', values: 'dfcb', long: { delimiter: 'd', fields: 'f', characters: 'c', bytes: 'b' } });
  const ranges = parseRanges(opts.f ?? opts.c ?? opts.b ?? (() => { throw new UsageError('cut: you must specify a list of bytes, characters, or fields'); })());
  const inRange = (n) => ranges.some(([a, b]) => n >= a && n <= b);
  const delim = opts.d ?? '\t';
  const out = [];
  for (const { text } of readInputs(ctx, rest)) {
    for (const line of lines(text)) {
      if (opts.f) {
        if (!line.includes(delim)) { if (!opts.s) out.push(line); continue; }
        out.push(line.split(delim).filter((_, i) => inRange(i + 1)).join(delim));
      } else out.push([...line].filter((_, i) => inRange(i + 1)).join(''));
    }
  }
  ctx.out(joinLines(out));
  return 0;
});

C.tr = wrap((ctx) => {
  const { opts, rest } = getopts('tr', ctx.args, { flags: 'dsc', long: { delete: 'd', 'squeeze-repeats': 's' } });
  const set1 = expandTrSet(rest[0] ?? '');
  const set2 = rest[1] !== undefined ? expandTrSet(rest[1]) : null;
  let text = ctx.stdin;
  if (opts.d) {
    text = [...text].filter((c) => !set1.includes(c)).join('');
    if (opts.s && set2) text = text.replace(new RegExp(`([${set2.map((c) => c.replace(/[\]\\^-]/g, '\\$&')).join('')}])\\1+`, 'g'), '$1');
  } else {
    if (set2) {
      const map = new Map(set1.map((c, i) => [c, set2[Math.min(i, set2.length - 1)]]));
      text = [...text].map((c) => map.get(c) ?? c).join('');
    }
    if (opts.s) {
      const squeeze = set2 ?? set1;
      text = [...text].filter((c, i, arr) => !(i && c === arr[i - 1] && squeeze.includes(c))).join('');
    }
  }
  ctx.out(text);
  return 0;
});

C.sed = wrap(sedCmd);
C.awk = wrap((ctx) => runAwk(ctx, { getopts, readInputs, printfFormat }));
// find's own mistakes (an unknown test, a bad mode) end with 1, as GNU find does
C.find = (ctx) => {
  try {
    return findCmd(ctx);
  } catch (e) {
    if (e instanceof UsageError) { ctx.err(`${e.message}\n`); return 1; }
    if (e instanceof FsError) { ctx.err(`find: ${e.message}\n`); return 1; }
    throw e;
  }
};
C.tar = wrap(tarCmd);
C.curl = wrap(curlCmd);
C.jq = wrap(jqCmd);

C.date = wrap((ctx) => {
  const { shell } = ctx;
  const args = [...ctx.args];
  let d = shell.now();
  let fmt = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('+')) fmt = a.slice(1);
    else if (a === '-u' || a === '--utc' || a === '-j') continue; // -j: the Mac's "don't set the clock", often written with -v
    else if (a === '-I' || a === '--iso-8601') fmt = '%F';
    else if (a === '-Iseconds') fmt = '%FT%T+00:00';
    else if (a === '-d' || a === '--date') {
      const parsed = parseDateString(args[++i] ?? '', d);
      if (!parsed) { ctx.err(`date: invalid date '${args[i]}'\n`); return 1; }
      d = parsed;
    } else if (/^-v[+-]\d+[ymwdHMS]$/.test(a)) {
      // date -v-30d: the Mac's (BSD) way to say "30 days ago". Linux says date -d "30 days ago".
      const n = Number(a.slice(2, -1));
      const unit = a.slice(-1);
      d = new Date(d);
      if (unit === 'y' || unit === 'm') {
        // Like the Mac's date: January 31 plus a month is the last day of February, not March 3
        const day = d.getUTCDate();
        d.setUTCDate(1);
        if (unit === 'y') d.setUTCFullYear(d.getUTCFullYear() + n);
        else d.setUTCMonth(d.getUTCMonth() + n);
        d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
      } else d = new Date(+d + n * { w: 7 * 864e5, d: 864e5, H: 36e5, M: 6e4, S: 1e3 }[unit]);
    } else if (a.startsWith('--date=') || a.startsWith('-d')) {
      const v = a.startsWith('--date=') ? a.slice(7) : a.slice(2);
      const parsed = parseDateString(v, d);
      if (!parsed) { ctx.err(`date: invalid date '${v}'\n`); return 1; }
      d = parsed;
    } else { ctx.err(`date: invalid option '${a}'\n`); return 1; }
  }
  ctx.out(`${formatDate(d, fmt ?? '%a %b %e %T %Z %Y')}\n`);
  return 0;
});

C.sleep = () => 0;

// trap ACTION SIGNAL...: run ACTION on EXIT (when this shell or script ends) or
// when a signal arrives. trap '' SIG ignores it, trap - SIG puts it back.
// trap and trap -p print them the way Bash does: trap -- 'rm -f "$tmp"' EXIT
const quoteTrap = (action) => `'${action.replace(/'/g, "'\\''")}'`;
const trapLine = (name, action) => `trap -- ${quoteTrap(action)} ${name === 'EXIT' ? 'EXIT' : `SIG${name}`}\n`;
const trapOrder = (names) => names.sort((a, b) => (a === 'EXIT' ? -1 : b === 'EXIT' ? 1 : SIGNALS[a] - SIGNALS[b]));
C.trap = (ctx) => {
  const { shell } = ctx;
  const args = [...ctx.args];
  if (args[0] === '--') args.shift();
  if (args[0] === '-l') { ctx.out(signalTable()); return 0; }
  if (!args.length || args[0] === '-p') {
    const wanted = args.slice(1);
    let status = 0;
    const names = [];
    for (const spec of wanted) {
      const name = signalName(spec);
      if (!name) { ctx.err(`bash: trap: ${spec}: invalid signal specification\n`); status = 1; } else names.push(name);
    }
    const shown = wanted.length ? names : Object.keys(shell.traps);
    for (const name of trapOrder([...new Set(shown)])) if (shell.traps[name] !== undefined) ctx.out(trapLine(name, shell.traps[name]));
    return status;
  }
  if (/^-./.test(args[0]) && args[0] !== '-') { ctx.err(`bash: trap: ${args[0]}: invalid option\ntrap: usage: trap [-lp] [[arg] signal_spec ...]\n`); return 2; }
  // One word that is a signal: put that signal back (like trap - SIG)
  const reset = args[0] === '-' || (args.length === 1 && signalName(args[0]));
  const action = reset ? null : args.shift();
  if (args[0] === '-' && reset) args.shift();
  if (!args.length) { ctx.err('trap: usage: trap [-lp] [[arg] signal_spec ...]\n'); return 2; }
  let status = 0;
  for (const spec of args) {
    const name = signalName(spec);
    if (!name) { ctx.err(`bash: trap: ${spec}: invalid signal specification\n`); status = 1; continue; }
    if (['ERR', 'DEBUG', 'RETURN'].includes(name)) { ctx.err(`bash: trap: (practice shell) a trap on ${name} isn't available here. This practice shell has EXIT and the signals (INT, TERM, HUP ...).\n`); status = 1; continue; }
    if (action === null) delete shell.traps[name];
    else shell.traps[name] = action;
  }
  return status;
};

// kill [-s SIG | -SIG | -n NUM] PID...: send a signal (TERM if none is named).
// The only processes here are this terminal and the scripts running now: $$ is
// the one you are in.
C.kill = (ctx) => {
  const { shell } = ctx;
  const args = [...ctx.args];
  const usage = () => { ctx.err('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n'); return 2; };
  if (args[0] === '-l' || args[0] === '-L') {
    if (args.length === 1) { ctx.out(signalTable()); return 0; }
    for (const a of args.slice(1)) {
      const name = /^\d+$/.test(a) ? signalName(Number(a) > 128 ? Number(a) - 128 : a, { exit: false }) : signalName(a, { exit: false });
      if (!name) { ctx.err(`bash: kill: ${a}: invalid signal specification\n`); return 1; }
      ctx.out(/^\d+$/.test(a) ? `${name}\n` : `${SIGNALS[name]}\n`);
    }
    return 0;
  }
  let sig = 'TERM';
  if (args[0] === '-s' || args[0] === '-n') {
    const spec = args[1];
    if (spec === undefined) return usage();
    sig = spec === '0' ? 0 : signalName(spec, { exit: false });
    if (sig === null) { ctx.err(`bash: kill: ${spec}: invalid signal specification\n`); return 1; }
    args.splice(0, 2);
  } else if (/^-\w+$/.test(args[0] ?? '')) {
    const spec = args[0].slice(1);
    sig = spec === '0' ? 0 : signalName(spec, { exit: false });
    if (sig === null) { ctx.err(`bash: kill: ${spec}: invalid signal specification\n`); return 1; }
    args.shift();
  }
  if (args[0] === '--') args.shift();
  if (!args.length) return usage();
  let status = 0;
  for (const a of args) {
    if (!/^\d+$/.test(a)) { ctx.err(`bash: kill: ${a}: arguments must be process or job IDs\n`); status = 1; continue; }
    const pid = Number(a);
    if (!shell.hasPid(pid)) { ctx.err(`bash: kill: (${a}) - No such process\n`); status = 1; continue; }
    // Signal 0 sends nothing: kill -0 only asks whether the process is there
    if (sig !== 0) shell.signal(sig, pid, ctx.io);
  }
  return status;
};

// mktemp [-d] [-q] [-u] [-p DIR] [TEMPLATE]: makes a new, empty file (or with -d
// a folder) that nobody else may read, under a name nobody can guess, and prints
// the name. Without a template: tmp.XXXXXXXXXX in $TMPDIR, or /tmp.
const TEMP_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
C.mktemp = wrap((ctx) => {
  const { shell, fs } = ctx;
  const { opts, rest } = getopts('mktemp', ctx.args, { flags: 'dqut', values: 'p', long: { directory: 'd', quiet: 'q', 'dry-run': 'u', tmpdir: 'p' } });
  if (rest.length > 1) throw new UsageError(`mktemp: too many templates\nTry 'mktemp --help' for more information.`);
  const given = rest[0];
  const template = given ?? 'tmp.XXXXXXXXXX';
  const xs = template.match(/X+$/)?.[0].length ?? 0;
  if (xs < 3 || template.slice(template.lastIndexOf('/') + 1).length === 0) {
    if (!opts.q) ctx.err(`mktemp: too few X's in template '${template}'\n`);
    return 1;
  }
  const tmpdir = () => (shell.exported.has('TMPDIR') && shell.vars.TMPDIR ? shell.vars.TMPDIR : '/tmp');
  const dir = opts.p !== undefined ? (opts.p || tmpdir()) : given === undefined || opts.t ? tmpdir() : null;
  const base = dir === null ? template : `${dir.replace(/\/+$/, '')}/${template}`;
  for (let tries = 0; tries < 50; tries++) {
    let n = Math.imul(++shell.tempCount + 7919, 2654435761) >>> 0;
    let fill = '';
    for (let i = 0; i < xs; i++) { fill += TEMP_CHARS[n % 62]; n = Math.imul(n ^ (n >>> 15), 2246822519) >>> 0; n = (n + i * 97) >>> 0; }
    const path = base.slice(0, base.length - xs) + fill;
    if (fs.exists(path)) continue;
    if (!opts.u) {
      try {
        if (opts.d) fs.mkdir(path);
        else fs.write(path, '');
        fs.node(path).mode = opts.d ? 0o700 : 0o600;
      } catch (e) {
        if (!(e instanceof FsError)) throw e;
        if (!opts.q) ctx.err(`mktemp: failed to create ${opts.d ? 'directory' : 'file'} via template '${base}': ${/denied/i.test(e.message) ? 'Permission denied' : 'No such file or directory'}\n`);
        return 1;
      }
    }
    ctx.out(`${path}\n`);
    return 0;
  }
  if (!opts.q) ctx.err(`mktemp: failed to create file via template '${base}': File exists\n`);
  return 1;
});

C.true = () => 0;
C[':'] = () => 0;
C.false = () => 1;

C.exit = (ctx) => ctx.shell.exit(ctx.args[0] !== undefined ? Number(ctx.args[0]) & 255 : ctx.shell.status);
C.return = (ctx) => ctx.shell.doReturn(ctx.args[0] !== undefined ? Number(ctx.args[0]) & 255 : ctx.shell.status);
C.break = (ctx) => { ctx.shell.loopControl('break', Number(ctx.args[0] ?? 1)); return 0; };
C.continue = (ctx) => { ctx.shell.loopControl('continue', Number(ctx.args[0] ?? 1)); return 0; };

const assignArgs = (ctx, fn) => {
  for (const a of ctx.args) {
    if (a.startsWith('-')) continue;
    const m = a.match(/^([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/s);
    if (!m) { ctx.err(`bash: ${ctx.name}: \`${a}': not a valid identifier\n`); return 1; }
    fn(m[1], m[2]);
  }
  return 0;
};
// export NAME, export NAME=value: the variable is handed on to every program
// started from here. export -n NAME takes that back (the variable stays).
C.export = (ctx) => {
  const off = ctx.args.includes('-n');
  return assignArgs(ctx, (n, v) => {
    if (v !== undefined) ctx.shell.assign(n, v);
    if (off) ctx.shell.exported.delete(n);
    else ctx.shell.exported.add(n);
  });
};
C.readonly = (ctx) => assignArgs(ctx, (n, v) => { if (v !== undefined) ctx.shell.assign(n, v); });
// declare -x NAME=value is another way to write export
C.declare = (ctx) => {
  const exporting = ctx.args.some((a) => /^-[A-Za-z]*x/.test(a));
  return assignArgs(ctx, (n, v) => {
    if (v !== undefined) ctx.shell.assign(n, v);
    if (exporting) ctx.shell.exported.add(n);
  });
};
C.typeset = C.declare;
C.local = (ctx) => {
  try {
    return assignArgs(ctx, (n, v) => ctx.shell.declareLocal(n, v));
  } catch (e) {
    ctx.err(`bash: ${e.message}\n`);
    return 1;
  }
};
C.unset = (ctx) => {
  for (const a of ctx.args) {
    if (a.startsWith('-')) continue;
    delete ctx.shell.vars[a];
    delete ctx.shell.arrays[a];
    delete ctx.shell.functions[a];
    ctx.shell.exported.delete(a);
  }
  return 0;
};

// let "n += 1": arithmetic as a command. Like (( )), it fails when the last result is 0.
C.let = (ctx) => {
  if (!ctx.args.length) { ctx.err('bash: let: expression expected\n'); return 1; }
  let value = 0;
  for (const expr of ctx.args) value = evaluate(expr, ctx.shell.varAccess());
  return value === 0 ? 1 : 0;
};

C.set = (ctx) => {
  const { shell } = ctx;
  const args = [...ctx.args];
  if (!args.length) {
    ctx.out(joinLines(Object.entries(shell.vars).sort().map(([k, v]) => `${k}=${/[\s'"$]/.test(v) ? `'${v}'` : v}`)));
    return 0;
  }
  const names = { e: 'errexit', u: 'nounset', x: 'xtrace' };
  while (args.length) {
    const a = args.shift();
    if (a === '--') { shell.positional = args.splice(0); break; }
    if (a === '-o' || a === '+o') {
      const opt = args.shift();
      if (!['errexit', 'nounset', 'pipefail', 'xtrace'].includes(opt)) { ctx.err(`bash: set: ${opt}: invalid option name\n`); return 1; }
      shell.options[opt] = a === '-o';
      continue;
    }
    if (/^[-+][a-zA-Z]+$/.test(a)) {
      for (const f of a.slice(1)) {
        if (f === 'o') {
          // set -euo pipefail: -o takes the next word
          const opt = args.shift();
          if (!['errexit', 'nounset', 'pipefail', 'xtrace'].includes(opt)) { ctx.err(`bash: set: ${opt}: invalid option name\n`); return 1; }
          shell.options[opt] = a[0] === '-';
          continue;
        }
        if (!names[f]) { ctx.err(`bash: set: -${f}: invalid option\n`); return 2; }
        shell.options[names[f]] = a[0] === '-';
      }
      continue;
    }
    shell.positional = [a, ...args.splice(0)];
  }
  return 0;
};

// getopts optstring name [args]: reads the options of a script one at a time.
// Each call puts the next option letter in `name` (and its value in OPTARG),
// and OPTIND keeps the place. A leading ":" in optstring means "no messages
// from me": then name is "?" for an unknown letter and ":" for a missing value,
// with the letter in OPTARG.
C.getopts = (ctx) => {
  const { shell } = ctx;
  const [optstring, name, ...given] = ctx.args;
  if (optstring === undefined || name === undefined) { ctx.err('bash: getopts: usage: getopts optstring name [arg ...]\n'); return 2; }
  const args = given.length ? given : shell.positional;
  const silent = optstring.startsWith(':');
  const letters = silent ? optstring.slice(1) : optstring;
  let index = Number(shell.getVar('OPTIND') ?? 1) || 1;
  const arg = args[index - 1];
  // The place inside a group such as -nr, kept between calls while OPTIND stays on that word
  const kept = shell.optState;
  let at = kept && kept.index === index && kept.arg === arg ? kept.at : 1;
  shell.optState = null;
  const finish = (letter, optarg, status = 0) => {
    shell.setVar(name, letter);
    const group = shell.optState; // setVar('OPTIND') forgets the place in a group, as an OPTIND=1 typed by hand must
    shell.setVar('OPTIND', index);
    shell.optState = group;
    if (optarg === undefined) delete shell.vars.OPTARG;
    else shell.setVar('OPTARG', optarg);
    return status;
  };
  if (arg === undefined || arg === '-' || !arg.startsWith('-')) return finish('?', undefined, 1);
  if (arg === '--') { index++; return finish('?', undefined, 1); }
  const letter = arg[at];
  const step = () => {
    if (at + 1 < arg.length) shell.optState = { index, arg, at: at + 1 };
    else index++;
  };
  const found = letter === ':' ? -1 : letters.indexOf(letter);
  if (found === -1) {
    step();
    if (silent) return finish('?', letter);
    ctx.err(`${shell.scriptName}: illegal option -- ${letter}\n`);
    return finish('?', undefined);
  }
  if (letters[found + 1] !== ':') { step(); return finish(letter, undefined); }
  // The option takes a value: the rest of this word (-rus-east-1) or the next word (-r us-east-1)
  if (at + 1 < arg.length) { index++; return finish(letter, arg.slice(at + 1)); }
  if (args[index] !== undefined) { index += 2; return finish(letter, args[index - 2]); }
  index++;
  if (silent) return finish(':', letter);
  ctx.err(`${shell.scriptName}: option requires an argument -- ${letter}\n`);
  return finish('?', undefined);
};

C.shift = (ctx) => {
  const n = Number(ctx.args[0] ?? 1);
  if (n > ctx.shell.positional.length) return 1;
  ctx.shell.positional = ctx.shell.positional.slice(n);
  return 0;
};

C.read = (ctx) => {
  const { opts, rest } = getopts('read', ctx.args, { flags: 'rs', values: 'pa' });
  if (opts.p && ctx.io.tty) ctx.err(opts.p);
  let line;
  if (ctx.io.input) {
    const t = ctx.io.input.text;
    if (!t) return 1;
    const nl = t.indexOf('\n');
    line = nl === -1 ? t : t.slice(0, nl);
    ctx.io.input.text = nl === -1 ? '' : t.slice(nl + 1);
  } else if (ctx.stdin) {
    const nl = ctx.stdin.indexOf('\n');
    line = nl === -1 ? ctx.stdin : ctx.stdin.slice(0, nl);
  } else {
    if (ctx.io.tty) ctx.err('read: (practice shell) there is no keyboard input here; set the variable directly instead, e.g. NAME=value\n');
    for (const n of rest.length ? rest : ['REPLY']) ctx.shell.setVar(n, '');
    return 1;
  }
  if (!opts.r) line = line.replace(/\\(.)/g, '$1');
  const names = rest.length ? rest : ['REPLY'];
  const ifs = ctx.shell.vars.IFS ?? ' \t\n';
  if (names.length === 1 && names[0] === 'REPLY' && !rest.length && !opts.a) { ctx.shell.setVar('REPLY', line); return 0; }
  const isWs = (c) => ifs.includes(c) && ' \t\n'.includes(c);
  let fields;
  if ([...ifs].every((c) => ' \t\n'.includes(c))) fields = line.trim().split(/[ \t\n]+/).filter((x, i, a) => x !== '' || a.length === 1);
  else fields = line.split(new RegExp(`[${ifs.replace(/[\]\\^-]/g, '\\$&')}]`));
  // read -a list: every word of the line becomes one item of the array
  if (opts.a) { ctx.shell.setArray(opts.a, fields.filter((f, i, all) => f !== '' || all.length > 1)); return 0; }
  names.forEach((n, i) => {
    if (i === names.length - 1) {
      // The last variable gets the rest of the line
      let restText = fields.slice(i).join(ifs[0] === ' ' ? ' ' : ifs[0]);
      if ([...restText].length && isWs(restText[0])) restText = restText.trim();
      ctx.shell.setVar(n, restText);
    } else ctx.shell.setVar(n, fields[i] ?? '');
  });
  return 0;
};

C.test = (ctx) => testCmd(ctx, ctx.args);
C['['] = (ctx) => {
  if (ctx.args[ctx.args.length - 1] !== ']') { ctx.err("bash: [: missing `]'\n"); return 2; }
  return testCmd(ctx, ctx.args.slice(0, -1));
};
C['[['] = (ctx) => {
  // Written on a command line, the words come as typed (see execSimple) and are expanded one by one
  const lazy = ctx.shell.lazyTest === true;
  ctx.shell.lazyTest = false;
  if (ctx.args[ctx.args.length - 1] !== ']]') { ctx.err("bash: syntax error: missing `]]'\n"); return 2; }
  return testCmd(ctx, ctx.args.slice(0, -1), true, lazy);
};

C.source = (ctx) => {
  const [file, ...args] = ctx.args;
  if (!file) { ctx.err('bash: source: filename argument required\n'); return 2; }
  return ctx.shell.runScriptFile(file, args, ctx.io, { source: true });
};
C['.'] = C.source;

C.bash = (ctx) => {
  const args = [...ctx.args];
  const flags = [];
  while (args[0]?.startsWith('-') && args[0] !== '-c') flags.push(args.shift());
  if (args[0] === '-c') {
    const src = args[1] ?? '';
    const { shell } = ctx;
    // A new program: it gets the exported variables, not this shell's options or functions
    return shell.childProcess(() => {
      if (flags.some((f) => /^-[a-z]*x/.test(f))) shell.options.xtrace = true;
      if (flags.some((f) => /^-[a-z]*e/.test(f))) shell.options.errexit = true;
      if (flags.some((f) => /^-[a-z]*u/.test(f))) shell.options.nounset = true;
      const savedName = shell.scriptName;
      if (args[2] !== undefined) shell.scriptName = args[2];
      shell.positional = args.slice(3);
      try {
        return shell.execList(parseOrThrow(src), ctx.io);
      } finally {
        shell.scriptName = savedName;
      }
    });
  }
  if (!args.length) { ctx.err('bash: (practice shell) you are already in bash. Run a script with: bash script.sh\n'); return 0; }
  if (flags.includes('-n')) {
    try {
      parseOrThrow(ctx.fs.read(args[0]));
      return 0;
    } catch (e) {
      ctx.err(`${args[0]}: ${e.message}\n`);
      return 2;
    }
  }
  const { shell } = ctx;
  if (flags.includes('-x')) {
    return shell.childProcess(() => {
      shell.options.xtrace = true;
      return shell.runScriptFile(args[0], args.slice(1), ctx.io, { source: true });
    });
  }
  return shell.runScriptFile(args[0], args.slice(1), ctx.io);
};
C.sh = C.bash;
C.zsh = C.bash;

let parseOrThrow = null;
export const setParser = (fn) => { parseOrThrow = fn; };

C.type = (ctx) => {
  let status = 0;
  // type -t name: one word (function, builtin, file), nothing when not found
  const brief = ctx.args[0] === '-t';
  for (const n of brief ? ctx.args.slice(1) : ctx.args) {
    const found = ctx.shell.locate(n);
    if (brief) {
      if (found) ctx.out(`${found.kind === 'program' ? 'file' : found.kind}\n`);
      else status = 1;
      continue;
    }
    if (found?.kind === 'function') ctx.out(`${n} is a function\n`);
    else if (found?.kind === 'builtin') ctx.out(`${n} is a shell builtin\n`);
    else if (found) ctx.out(`${n} is ${found.path}\n`);
    else { ctx.err(`bash: type: ${n}: not found\n`); status = 1; }
  }
  return status;
};
C.which = (ctx) => {
  let status = 0;
  for (const n of ctx.args) {
    const found = ctx.shell.locate(n);
    if (found?.path) ctx.out(`${found.path}\n`);
    else status = 1;
  }
  return status;
};
C.command = (ctx) => {
  if (ctx.args[0] === '-v') {
    const n = ctx.args[1];
    const found = ctx.shell.locate(n ?? '');
    if (!found) return 1;
    ctx.out(`${found.path ?? n}\n`);
    return 0;
  }
  return ctx.shell.invoke(ctx.args, ctx.io);
};

C.mkdir = wrap((ctx) => {
  const { opts, rest } = getopts('mkdir', ctx.args, { flags: 'pv', values: 'm', long: { parents: 'p', mode: 'm', verbose: 'v' } });
  // -m MODE: the mode of the folder named (folders made on the way with -p keep the usual 755)
  const mode = opts.m === undefined ? null : chmodMode(opts.m);
  if (opts.m !== undefined && !mode) throw new UsageError(`mkdir: invalid mode '${opts.m}'`);
  let status = 0;
  for (const d of rest) {
    try {
      const existed = ctx.fs.exists(d);
      ctx.fs.mkdir(d, { parents: !!opts.p });
      if (mode && !existed) { const node = ctx.fs.node(d); node.mode = mode(0o777, true) & 0o7777; }
      if (opts.v) ctx.out(`mkdir: created directory '${d}'\n`);
    } catch (e) {
      ctx.err(`mkdir: ${e.message}\n`);
      status = 1;
    }
  }
  return status;
});

C.touch = wrap((ctx) => { for (const f of ctx.args.filter((a) => !a.startsWith('-'))) ctx.fs.touch(f); return 0; });

C.rm = wrap((ctx) => {
  const { opts, rest } = getopts('rm', ctx.args, { flags: 'rRfvid', long: { recursive: 'r', force: 'f' } });
  let status = 0;
  for (const f of rest) {
    // An empty name is no file at all (it is not the current folder)
    if (f === '' || !ctx.fs.exists(f)) { if (!opts.f) { ctx.err(`rm: cannot remove '${f}': No such file or directory\n`); status = 1; } continue; }
    try {
      ctx.fs.remove(f, { recursive: !!(opts.r || opts.R) });
      if (opts.v) ctx.out(`removed '${f}'\n`);
    } catch (e) {
      ctx.err(`rm: ${e.message}\n`);
      if (/dangerous to operate recursively/.test(e.message)) ctx.err('rm: use --no-preserve-root to override this failsafe\n');
      status = 1;
    }
  }
  return status;
});
C.rmdir = wrap((ctx) => {
  for (const d of ctx.args) {
    if (d === '') { ctx.err('rmdir: failed to remove \'\': No such file or directory\n'); return 1; }
    if (Object.keys(ctx.fs.node(d)?.children ?? { x: 1 }).length) { ctx.err(`rmdir: failed to remove '${d}': Directory not empty\n`); return 1; }
    ctx.fs.remove(d, { recursive: true });
  }
  return 0;
});

C.cp = wrap((ctx) => {
  const { opts, rest } = getopts('cp', ctx.args, { flags: 'rRavpf', long: { recursive: 'r' } });
  const dest = rest.pop();
  if (!rest.length) throw new UsageError(`cp: missing destination file operand after '${dest ?? ''}'`);
  let status = 0;
  // In a folder copied with -r, what the one copying may not read is reported and left out
  const onDenied = (path, kind) => {
    ctx.err(kind === 'dir' ? `cp: cannot access '${path}': Permission denied\n` : `cp: cannot open '${path}' for reading: Permission denied\n`);
    status = 1;
  };
  for (const src of rest) ctx.fs.copy(src, dest, { recursive: !!(opts.r || opts.R || opts.a), onDenied });
  return status;
});
C.mv = wrap((ctx) => {
  const { rest } = getopts('mv', ctx.args, { flags: 'fvin' });
  const dest = rest.pop();
  if (!rest.length) throw new UsageError(`mv: missing destination file operand after '${dest ?? ''}'`);
  for (const src of rest) ctx.fs.move(src, dest);
  return 0;
});

// chmod's MODE as a function (old mode, is it a folder) -> new mode, or null
// when it is not a mode. 640 or 0640 sets all of it; u=rw,g=r,o= and g+w,o-rwx
// change the classes named (u owner, g group, o others, a all) and leave the
// rest. With no class letter (+x, =r) the change covers all three, except the
// bits the umask 022 holds back: +w adds w for the owner only.
function chmodMode(text) {
  if (/^[0-7]{1,4}$/.test(text)) {
    const value = parseInt(text, 8);
    return () => value;
  }
  const clauses = [];
  for (const clause of text.split(',')) {
    const m = clause.match(/^([ugoa]*)((?:[+\-=][rwxXst]*)+)$/);
    if (!m) return null;
    clauses.push({ who: m[1], ops: [...m[2].matchAll(/([+\-=])([rwxXst]*)/g)].map(([, op, perms]) => ({ op, perms })) });
  }
  const shift = { u: 6, g: 3, o: 0 };
  return (mode, isDir) => {
    for (const { who, ops } of clauses) {
      const classes = !who || who.includes('a') ? 'ugo' : who;
      const held = who ? 0 : 0o022;
      for (const { op, perms } of ops) {
        let mask = 0;
        for (const p of perms) {
          if (p === 's') mask |= (classes.includes('u') ? 0o4000 : 0) | (classes.includes('g') ? 0o2000 : 0);
          else if (p === 't') mask |= classes.includes('o') ? 0o1000 : 0;
          // X: x for folders, and for files that someone may already run
          else if (p !== 'X' || isDir || mode & 0o111) for (const c of classes) mask |= { r: 4, w: 2, x: 1, X: 1 }[p] << shift[c];
        }
        mask &= ~held;
        if (op === '+') mode |= mask;
        else if (op === '-') mode &= ~mask;
        else {
          let named = 0;
          for (const c of classes) named |= 7 << shift[c];
          mode = (mode & ~named) | mask;
        }
      }
    }
    return mode;
  };
}

// chmod and chown: the files named, and with -R everything under them
function eachTarget(ctx, name, files, recursive, change) {
  const { fs } = ctx;
  let status = 0;
  for (const f of files) {
    if (fs.denied(f)) { ctx.err(`${name}: cannot access '${f}': Permission denied\n`); status = 1; continue; }
    if (!fs.exists(f)) { ctx.err(`${name}: cannot access '${f}': No such file or directory\n`); status = 1; continue; }
    const startAbs = fs.resolve(f);
    const found = recursive ? fs.walk(f) : [{ path: startAbs, node: fs.node(f) }];
    for (const { path, node } of found) {
      if (!change(node, shownUnder(f, startAbs, path))) status = 1;
    }
  }
  return status;
}

const tryHelp = (ctx, name, message) => {
  ctx.err(`${name}: ${message}\nTry '${name} --help' for more information.\n`);
  return 1;
};

C.chmod = (ctx) => {
  const { fs } = ctx;
  let recursive = false;
  const rest = [];
  ctx.args.forEach((a, i) => {
    if (a === '-R' || a === '--recursive') recursive = true;
    else if (['-v', '-c', '-f', '--'].includes(a) && i < ctx.args.length - 1) return;
    else rest.push(a);
  });
  const [mode, ...files] = rest;
  if (mode === undefined) return tryHelp(ctx, 'chmod', 'missing operand');
  const apply = chmodMode(mode);
  if (!apply) return tryHelp(ctx, 'chmod', `invalid mode: '${mode}'`);
  if (!files.length) return tryHelp(ctx, 'chmod', `missing operand after '${mode}'`);
  // Only a file's owner, or root, may change its mode
  return eachTarget(ctx, 'chmod', files, recursive, (node, shown) => {
    if (!fs.who.root && node.owner !== fs.who.user) { ctx.err(`chmod: changing permissions of '${shown}': Operation not permitted\n`); return false; }
    node.mode = apply(node.mode, node.type === 'dir');
    return true;
  });
};

// chown user file, chown user:group file, chown user: file (the user's login
// group), chown :group file. Handing a file to someone else takes root.
C.chown = (ctx) => {
  const { fs, shell } = ctx;
  let recursive = false;
  const rest = [];
  ctx.args.forEach((a, i) => {
    if (a === '-R' || a === '--recursive') recursive = true;
    else if (['-v', '-c', '-f', '-h', '--'].includes(a) && i < ctx.args.length - 1) return;
    else rest.push(a);
  });
  const [spec, ...files] = rest;
  if (spec === undefined) return tryHelp(ctx, 'chown', 'missing operand');
  const colon = spec.indexOf(':');
  const userName = colon === -1 ? spec : spec.slice(0, colon);
  const groupName = colon === -1 ? null : spec.slice(colon + 1);
  const user = userName ? shell.accounts.user(userName) : null;
  if (userName && !user) { ctx.err(`chown: invalid user: '${spec}'\n`); return 1; }
  // "user:" means that user's login group
  const group = groupName === null ? null : groupName === '' ? (user ? shell.accounts.group(user.group) : null) : shell.accounts.group(groupName);
  if (groupName && !group) { ctx.err(`chown: invalid group: '${spec}'\n`); return 1; }
  if (!files.length) return tryHelp(ctx, 'chown', `missing operand after '${spec}'`);
  return eachTarget(ctx, 'chown', files, recursive, (node, shown) => {
    const owner = user ? user.name : node.owner;
    const grp = group ? group.name : node.group;
    // Without root: only your own file, and only to a group you are in
    const allowed = fs.who.root || (node.owner === fs.who.user && owner === node.owner && (grp === node.group || fs.who.groups.includes(grp)));
    if (!allowed) { ctx.err(`chown: changing ${user ? 'ownership' : 'group'} of '${shown}': Operation not permitted\n`); return false; }
    node.owner = owner;
    node.group = grp;
    return true;
  });
};

// chgrp group file: the group only, like chown :group file
C.chgrp = (ctx) => {
  const { fs, shell } = ctx;
  let recursive = false;
  const rest = [];
  ctx.args.forEach((a, i) => {
    if (a === '-R' || a === '--recursive') recursive = true;
    else if (['-v', '-c', '-f', '-h', '--'].includes(a) && i < ctx.args.length - 1) return;
    else rest.push(a);
  });
  const [name, ...files] = rest;
  if (name === undefined) return tryHelp(ctx, 'chgrp', 'missing operand');
  const group = shell.accounts.group(name);
  if (!group) { ctx.err(`chgrp: invalid group: '${name}'\n`); return 1; }
  if (!files.length) return tryHelp(ctx, 'chgrp', `missing operand after '${name}'`);
  return eachTarget(ctx, 'chgrp', files, recursive, (node, shown) => {
    // Without root: only your own file, and only to a group you are in
    const allowed = fs.who.root || (node.owner === fs.who.user && (group.name === node.group || fs.who.groups.includes(group.name)));
    if (!allowed) { ctx.err(`chgrp: changing group of '${shown}': Operation not permitted\n`); return false; }
    node.group = group.name;
    return true;
  });
};
// cmp and diff written wrong: exit status 2, the way GNU diffutils says it
const diffUsage = (ctx, name, message) => {
  ctx.err(`${name}: ${message}\n${name}: Try '${name} --help' for more information.\n`);
  return 2;
};

// cmp a b: are two files the same, byte for byte? Exit status 0 same, 1 different, 2 trouble.
C.cmp = (ctx) => {
  let opts;
  let rest;
  try {
    ({ opts, rest } = getopts('cmp', ctx.args, { flags: 'sl', long: { silent: 's', quiet: 's' } }));
  } catch (e) {
    if (e instanceof UsageError) return diffUsage(ctx, 'cmp', e.message.replace(/^cmp: /, ''));
    throw e;
  }
  if (!rest.length) return diffUsage(ctx, 'cmp', "missing operand after 'cmp'");
  const [a, b = '-'] = rest;
  const texts = [];
  for (const f of [a, b]) {
    try {
      texts.push(f === '-' ? ctx.stdin : ctx.fs.read(f));
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      if (!opts.s) ctx.err(`cmp: ${e.message}\n`);
      return 2;
    }
  }
  const [x, y] = texts;
  if (x === y) return 0;
  if (opts.s) return 1;
  let at = 0;
  while (at < x.length && at < y.length && x[at] === y[at]) at++;
  const line = x.slice(0, at).split('\n').length;
  if (at === x.length || at === y.length) {
    const shorter = at === x.length ? a : b;
    ctx.err(at === 0 ? `cmp: EOF on ${shorter} which is empty\n` : `cmp: EOF on ${shorter} after byte ${at}, ${x[at - 1] === '\n' ? `line ${line - 1}` : `in line ${line}`}\n`);
  } else ctx.out(`${a} ${b} differ: byte ${at + 1}, line ${line}\n`);
  return 1;
};

// The lines two texts have in common, as pairs of positions (longest common subsequence)
function commonLines(a, b) {
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  }
  const pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) pairs.push([i++, j++]);
    else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

// diff a b: what differs, line by line. Plain format (2c2, < old, > new), -u
// (unified), -q (only say whether). Exit status 0 same, 1 different, 2 trouble.
C.diff = (ctx) => {
  let opts;
  let rest;
  try {
    ({ opts, rest } = getopts('diff', ctx.args, { flags: 'qusNrbwiBa', values: 'U', long: { brief: 'q', unified: 'u', 'report-identical-files': 's' } }));
  } catch (e) {
    if (e instanceof UsageError) return diffUsage(ctx, 'diff', e.message.replace(/^diff: /, ''));
    throw e;
  }
  const unsupported = ['r', 'b', 'w', 'i', 'B'].find((f) => opts[f]);
  if (unsupported) { ctx.err(`diff: (practice shell) -${unsupported} is not available here. Options here: -q, -u, -s.\n`); return 2; }
  if (rest.length !== 2) return diffUsage(ctx, 'diff', rest.length < 2 ? `missing operand after '${rest[rest.length - 1] ?? 'diff'}'` : `extra operand '${rest[2]}'`);
  const [a, b] = rest;
  const texts = [];
  for (const f of [a, b]) {
    try {
      if (f !== '-' && ctx.fs.isDir(f) && !ctx.fs.denied(f)) { ctx.err('diff: (practice shell) two files are compared here, not folders\n'); return 2; }
      texts.push(f === '-' ? ctx.stdin : ctx.fs.read(f));
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`diff: ${e.message}\n`);
      return 2;
    }
  }
  if (texts[0] === texts[1]) {
    if (opts.s) ctx.out(`Files ${a} and ${b} are identical\n`);
    return 0;
  }
  if (opts.q) { ctx.out(`Files ${a} and ${b} differ\n`); return 1; }
  const [x, y] = texts.map(lines);
  const noEnd = texts.map((t) => t !== '' && !t.endsWith('\n'));
  // Stretches that differ: lines i..i2 of the first file against j..j2 of the second (end not included)
  const changes = [];
  let i = 0;
  let j = 0;
  for (const [ci, cj] of [...commonLines(x, y), [x.length, y.length]]) {
    if (ci > i || cj > j) changes.push({ i, i2: ci, j, j2: cj });
    i = ci + 1;
    j = cj + 1;
  }
  // The last line of a file without a line break at its end differs from the same line with one
  if (!changes.length) changes.push({ i: x.length - 1, i2: x.length, j: y.length - 1, j2: y.length });
  const mark = (side, n) => (noEnd[side] && n === (side ? y : x).length - 1 ? '\n\\ No newline at end of file' : '');
  const out = [];
  if (opts.u || opts.U !== undefined) {
    const context = opts.U !== undefined ? Number(opts.U) || 0 : 3;
    const stamp = formatDate(ctx.shell.now(), '%F %T.000000000 %z');
    out.push(`--- ${a}\t${stamp}`, `+++ ${b}\t${stamp}`);
    // Changes closer together than twice the context share one block
    const blocks = [];
    for (const c of changes) {
      const last = blocks[blocks.length - 1];
      if (last && c.i - last[last.length - 1].i2 <= context * 2) last.push(c);
      else blocks.push([c]);
    }
    const span = (start, count) => (count === 1 ? `${start + 1}` : `${count ? start + 1 : start},${count}`);
    for (const block of blocks) {
      const first = block[0];
      const last = block[block.length - 1];
      const from = Math.max(0, first.i - context);
      const to = Math.min(x.length, last.i2 + context);
      const fromB = first.j - (first.i - from);
      const toB = last.j2 + (to - last.i2);
      out.push(`@@ -${span(from, to - from)} +${span(fromB, toB - fromB)} @@`);
      let at = from;
      for (const c of block) {
        for (; at < c.i; at++) out.push(` ${x[at]}${mark(0, at)}`);
        for (let k = c.i; k < c.i2; k++) out.push(`-${x[k]}${mark(0, k)}`);
        for (let k = c.j; k < c.j2; k++) out.push(`+${y[k]}${mark(1, k)}`);
        at = c.i2;
      }
      for (; at < to; at++) out.push(` ${x[at]}${mark(0, at)}`);
    }
  } else {
    const range = (start, end) => (end - start <= 1 ? `${end - start ? start + 1 : start}` : `${start + 1},${end}`);
    for (const c of changes) {
      const kind = c.i === c.i2 ? 'a' : c.j === c.j2 ? 'd' : 'c';
      out.push(`${range(c.i, c.i2)}${kind}${range(c.j, c.j2)}`);
      for (let k = c.i; k < c.i2; k++) out.push(`< ${x[k]}${mark(0, k)}`);
      if (kind === 'c') out.push('---');
      for (let k = c.j; k < c.j2; k++) out.push(`> ${y[k]}${mark(1, k)}`);
    }
  }
  ctx.out(`${out.join('\n')}\n`);
  return 1;
};

C.ln = (ctx) => { ctx.err('ln: (practice shell) links are not supported here\n'); return 1; };

C.basename = (ctx) => {
  const [p, suffix] = ctx.args;
  if (p === undefined) { ctx.err('basename: missing operand\n'); return 1; }
  let b = p.replace(/\/+$/, '').split('/').pop() || '/';
  if (suffix && b.endsWith(suffix) && b !== suffix) b = b.slice(0, -suffix.length);
  ctx.out(`${b}\n`);
  return 0;
};
C.dirname = (ctx) => {
  const p = (ctx.args[0] ?? '').replace(/\/+$/, '');
  ctx.out(`${p.includes('/') ? p.replace(/\/[^/]*$/, '') || '/' : '.'}\n`);
  return 0;
};
C.realpath = (ctx) => { for (const a of ctx.args) ctx.out(`${ctx.fs.resolve(a)}\n`); return 0; };

C.seq = wrap((ctx) => {
  const { opts, rest } = getopts('seq', ctx.args, { flags: 'w', values: 's' });
  const nums = rest.map(Number);
  const [first, step, last] = nums.length === 1 ? [1, 1, nums[0]] : nums.length === 2 ? [nums[0], 1, nums[1]] : nums;
  const out = [];
  for (let n = first; step > 0 ? n <= last : n >= last; n += step) {
    out.push(opts.w ? String(n).padStart(String(last).length, '0') : String(n));
    if (out.length > 100000) break;
  }
  ctx.out(out.length ? out.join(opts.s ?? '\n') + '\n' : '');
  return 0;
});

C.tee = wrap((ctx) => {
  const { opts, rest } = getopts('tee', ctx.args, { flags: 'a', long: { append: 'a' } });
  let status = 0;
  // A file tee can't write is reported; the text still goes on to the screen and the other files
  for (const f of rest) {
    try {
      ctx.fs.write(f, ctx.stdin, { append: !!opts.a });
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`tee: ${e.message}\n`);
      status = 1;
    }
  }
  ctx.out(ctx.stdin);
  return status;
});

// xargs reads names from its input and hands them to a command as arguments.
// By default it splits on spaces and line breaks (so "rotate logs.sh" becomes
// two names) and treats quotes specially; with -0 only the NUL character ends
// a name, which is what find -print0 writes.
const XARGS_QUOTE = { "'": 'single', '"': 'double' };
function xargsItems(text) {
  const items = [];
  let cur = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === ' ' || c === '\t' || c === '\n') {
      if (cur !== null) items.push(cur);
      cur = null;
    } else if (XARGS_QUOTE[c]) {
      const end = text.indexOf(c, i + 1);
      if (end === -1 || text.slice(i + 1, end).includes('\n')) throw new UsageError(`xargs: unmatched ${XARGS_QUOTE[c]} quote; by default quotes are special to xargs unless you use the -0 option`);
      cur = (cur ?? '') + text.slice(i + 1, end);
      i = end;
    } else if (c === '\\' && i + 1 < text.length) cur = (cur ?? '') + text[++i];
    else cur = (cur ?? '') + c;
  }
  if (cur !== null) items.push(cur);
  return items;
}

// One line for xargs -I: quotes and backslashes are read as usual, blanks stay
function xargsLine(line) {
  let out = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (XARGS_QUOTE[c]) {
      const end = line.indexOf(c, i + 1);
      if (end === -1) throw new UsageError(`xargs: unmatched ${XARGS_QUOTE[c]} quote; by default quotes are special to xargs unless you use the -0 option`);
      out += line.slice(i + 1, end);
      i = end;
    } else if (c === '\\' && i + 1 < line.length) out += line[++i];
    else out += c;
  }
  return out;
}

const XARGS_HERE = 'Options here: -0 (--null), -r (--no-run-if-empty), -n N, -I {}, -d CHAR, -t.';
// Real xargs has these too; the practice shell says so, in its own words
const XARGS_NOT_HERE = new Set(['L', 'l', 'a', 'i', 'E', 'e', 's', 'x', 'p', 'o']);
const xargsDelimiter = (text) => ({ '\\n': '\n', '\\t': '\t', '\\0': '\0', '\\\\': '\\' })[text] ?? text[0];

C.xargs = (ctx) => {
  const opts = {};
  const args = ctx.args;
  let i = 0;
  const bad = (message) => tryHelp(ctx, 'xargs', message);
  const notHere = (option) => { ctx.err(`xargs: (practice shell) ${option} is not available here. ${XARGS_HERE}\n`); return 1; };
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { i++; break; }
    if (a.startsWith('--')) {
      const [key, inline] = a.slice(2).split(/=(.*)/s);
      if (key === 'null') opts.zero = true;
      else if (key === 'no-run-if-empty') opts.r = true;
      else if (key === 'verbose') opts.t = true;
      else if (key === 'max-args') opts.n = inline ?? args[++i];
      else if (key === 'replace') opts.I = inline ?? '{}';
      else if (key === 'delimiter') opts.d = inline ?? args[++i];
      else if (key === 'max-procs') { if (inline === undefined) i++; }
      else if (key === 'help') { ctx.out(`Usage: xargs [OPTION]... COMMAND [INITIAL-ARGS]...\n(practice shell) ${XARGS_HERE}\n`); return 0; }
      else if (['max-lines', 'arg-file', 'eof', 'max-chars', 'exit', 'interactive', 'open-tty', 'process-slot-var', 'show-limits'].includes(key)) return notHere(`--${key}`);
      else return bad(`unrecognized option '--${key}'`);
      continue;
    }
    if (!a.startsWith('-') || a === '-') break;
    for (let j = 1; j < a.length; j++) {
      const f = a[j];
      if (f === '0') opts.zero = true;
      else if (f === 'r') opts.r = true;
      else if (f === 't') opts.t = true;
      else if (f === 'n' || f === 'I' || f === 'd' || f === 'P') {
        // -P N (how many at once) changes nothing here: commands run one after the other
        opts[f] = a.slice(j + 1) || args[++i];
        if (opts[f] === undefined) return bad(`option requires an argument -- '${f}'`);
        break;
      } else if (XARGS_NOT_HERE.has(f)) return notHere(`-${f}`);
      else return bad(`invalid option -- '${f}'`);
    }
  }
  const cmd = args.slice(i);
  if (!cmd.length) cmd.push('echo');
  const zeroItems = () => {
    const parts = ctx.stdin.split('\0');
    if (parts[parts.length - 1] === '') parts.pop();
    return parts;
  };
  // -d CHAR: only that character ends a name, and quotes mean nothing (like -0)
  const cutItems = opts.zero ? zeroItems : opts.d !== undefined ? () => {
    const parts = ctx.stdin.split(xargsDelimiter(opts.d));
    if (parts[parts.length - 1] === '') parts.pop();
    return parts;
  } : null;
  let items;
  try {
    if (opts.I !== undefined) items = cutItems ? cutItems() : lines(ctx.stdin).map((l) => xargsLine(l.replace(/^[ \t]+/, ''))).filter(Boolean);
    else items = cutItems ? cutItems() : xargsItems(ctx.stdin);
  } catch (e) {
    if (e instanceof UsageError) { ctx.err(`${e.message}\n`); return 1; }
    throw e;
  }
  // With nothing to pass on, the command still runs once, unless -r says not to
  if (!items.length && (opts.r || opts.I !== undefined)) return 0;
  // xargs starts programs: a shell function or a builtin such as cd is not one
  if (!cmd[0].includes('/') && !startable(ctx.shell, cmd[0])) { ctx.err(`xargs: ${cmd[0]}: No such file or directory\n`); return 127; }
  let status = 0;
  const run = (words) => {
    if (opts.t) ctx.err(`${words.join(' ')}\n`);
    const s = ctx.shell.invoke(words, { ...ctx.io, stdin: '' });
    if (s === 126 || s === 127) status = s;
    else if (s !== 0 && status === 0) status = 123;
  };
  if (opts.I !== undefined) {
    for (const item of items) run(cmd.map((w) => w.split(opts.I).join(item)));
  } else if (opts.n) {
    const n = Math.max(1, Number(opts.n) || 1);
    for (let k = 0; k < items.length || k === 0; k += n) run([...cmd, ...items.slice(k, k + n)]);
  } else run([...cmd, ...items]);
  return status;
};

C.du = wrap((ctx) => {
  const { opts, rest } = getopts('du', ctx.args, { flags: 'shac', values: 'd', long: { summarize: 's', 'human-readable': 'h', 'max-depth': 'd' } });
  const fmt = (bytes) => (opts.h ? human(Math.max(bytes, 4096)) : String(Math.ceil(Math.max(bytes, 4096) / 1024)));
  for (const t of rest.length ? rest : ['.']) {
    if (!ctx.fs.exists(t)) { ctx.err(`du: cannot access '${t}': No such file or directory\n`); continue; }
    if (opts.s || !ctx.fs.isDir(t)) { ctx.out(`${fmt(ctx.fs.size(t))}\t${t}\n`); continue; }
    const base = ctx.fs.resolve(t);
    const maxDepth = opts.d !== undefined ? Number(opts.d) : Infinity;
    const dirs = ctx.fs.walk(t).filter((w) => w.node.type === 'dir');
    for (const w of dirs.reverse()) {
      const depth = w.path === base ? 0 : w.path.slice(base.length).split('/').filter(Boolean).length;
      if (depth > maxDepth) continue;
      ctx.out(`${fmt(ctx.fs.size(w.path))}\t${w.path === base ? t : t.replace(/\/$/, '') + w.path.slice(base.length)}\n`);
    }
  }
  return 0;
});

C.df = wrap((ctx) => {
  const { opts, rest } = getopts('df', ctx.args, { flags: 'hPkTm', long: { 'human-readable': 'h' } });
  let disks = ctx.shell.disk;
  if (rest.length) {
    const target = ctx.fs.resolve(rest[0]);
    const best = [...disks].sort((a, b) => b.mount.length - a.mount.length).find((d) => target === d.mount || target.startsWith(d.mount === '/' ? '/' : `${d.mount}/`));
    disks = best ? [best] : [];
  }
  const gb = (v) => (opts.h ? `${v >= 10 ? Math.round(v) : v.toFixed(1)}G` : String(Math.round(v * 1024 * 1024)));
  const rows = [['Filesystem', opts.h ? 'Size' : '1K-blocks', 'Used', opts.h ? 'Avail' : 'Available', 'Use%', 'Mounted on']];
  for (const d of disks) {
    rows.push([d.fs, gb(d.size), gb(d.used), gb(d.size - d.used), `${Math.ceil((d.used / d.size) * 100)}%`, d.mount]);
  }
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  ctx.out(joinLines(rows.map((r) => r.map((c, i) => (i === 0 || i === 5 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join(' ').trimEnd())));
  return 0;
});

C.free = wrap((ctx) => {
  const { opts } = getopts('free', ctx.args, { flags: 'hmgk' });
  const { total, used } = ctx.shell.memory;
  const f = (mb) => (opts.h ? (mb >= 1024 ? `${(mb / 1024).toFixed(1)}Gi` : `${mb}Mi`) : opts.m ? String(mb) : String(mb * 1024));
  const free = Math.round((total - used) * 0.4);
  const cache = total - used - free;
  ctx.out(`               total        used        free      shared  buff/cache   available\n`);
  ctx.out(`Mem:   ${[f(total), f(used), f(free), f('12'), f(cache), f(total - used)].map((x) => x.padStart(12)).join('')}\n`);
  ctx.out(`Swap:  ${[f(0), f(0), f(0)].map((x) => x.padStart(12)).join('')}\n`);
  return 0;
});

C.uptime = (ctx) => {
  ctx.out(` ${formatDate(ctx.shell.now(), '%T')} up 12 days,  3:41,  1 user,  load average: 0.08, 0.12, 0.10\n`);
  return 0;
};
C.whoami = (ctx) => { ctx.out(`${ctx.fs.who.user}\n`); return 0; };
C.hostname = (ctx) => { ctx.out(`${ctx.shell.vars.HOSTNAME}\n`); return 0; };
C.uname = (ctx) => { ctx.out(ctx.args.includes('-a') ? `Linux ${ctx.shell.vars.HOSTNAME} 6.1.0-amzn #1 SMP x86_64 GNU/Linux\n` : 'Linux\n'); return 0; };
// ---------------------------------------------------------------------------
// Accounts: id, getent, groupadd, useradd, usermod (pretend, see accounts.js)
// ---------------------------------------------------------------------------
C.id = (ctx) => {
  const { accounts } = ctx.shell;
  let opts;
  let rest;
  try {
    ({ opts, rest } = getopts('id', ctx.args, { flags: 'ugGnr', long: { user: 'u', group: 'g', groups: 'G', name: 'n', real: 'r' } }));
  } catch (e) {
    if (e instanceof UsageError) return tryHelp(ctx, 'id', e.message.replace(/^id: /, ''));
    throw e;
  }
  const name = rest[0] ?? ctx.fs.who.user;
  const user = accounts.user(name);
  if (!user) { ctx.err(`id: '${name}': no such user\n`); return 1; }
  const groups = user.groups.map((g) => accounts.group(g)).filter(Boolean);
  if (opts.n && !(opts.u || opts.g || opts.G)) { ctx.err('id: cannot print only names or real IDs in default format\n'); return 1; }
  if (opts.u) ctx.out(`${opts.n ? user.name : user.uid}\n`);
  else if (opts.g) ctx.out(`${opts.n ? user.group : user.gid}\n`);
  else if (opts.G) ctx.out(`${groups.map((g) => (opts.n ? g.name : g.gid)).join(' ')}\n`);
  else ctx.out(`uid=${user.uid}(${user.name}) gid=${user.gid}(${user.group}) groups=${groups.map((g) => `${g.gid}(${g.name})`).join(',')}\n`);
  return 0;
};

// getent passwd [name], getent group [name]: the account's line, as /etc/passwd
// and /etc/group hold it. A name that is not there: no output, exit status 2.
C.getent = (ctx) => {
  const { accounts } = ctx.shell;
  const [database, ...keys] = ctx.args;
  const tryGetent = (message) => { ctx.err(`${message}\nTry \`getent --help' or \`getent --usage' for more information.\n`); return 1; };
  if (database === undefined) return tryGetent('getent: wrong number of arguments');
  if (database !== 'passwd' && database !== 'group') return tryGetent(`Unknown database: ${database}`);
  if (!keys.length) { ctx.out(accounts.text(database)); return 0; }
  let status = 0;
  for (const key of keys) {
    const found = database === 'passwd' ? accounts.user(key) : accounts.group(key);
    const line = found && (database === 'passwd' ? accounts.passwdLine(found.name) : accounts.groupLine(found.name));
    if (line) ctx.out(`${line}\n`);
    else status = 2;
  }
  return status;
};

// The account commands change /etc/passwd and /etc/group, so they take root
const accountCommand = (name, file, usageLine, spec, act) => (ctx) => {
  let parsed;
  try {
    parsed = getopts(name, ctx.args, spec);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    ctx.err(`${e.message}\n${usageLine}\n`);
    return 2;
  }
  if (!ctx.fs.who.root) {
    ctx.err(`${name}: Permission denied.\n${name}: cannot lock ${file}; try again later.\n`);
    return name === 'groupadd' ? 10 : 1;
  }
  try {
    return act(ctx, parsed.opts, parsed.rest) ?? 0;
  } catch (e) {
    if (!(e instanceof AccountError)) throw e;
    ctx.err(`${name}: ${e.message}\n`);
    return e.code;
  }
};

C.groupadd = accountCommand('groupadd', '/etc/group', 'Usage: groupadd [options] GROUP', { flags: 'rf', values: 'g', long: { system: 'r', force: 'f', gid: 'g' } }, (ctx, opts, rest) => {
  const { accounts } = ctx.shell;
  if (rest.length !== 1) { ctx.err('Usage: groupadd [options] GROUP\n'); return 2; }
  // -f: a group that is already there is not an error
  if (opts.f && accounts.group(rest[0])) return 0;
  accounts.addGroup(rest[0], { system: !!opts.r, gid: opts.g === undefined ? undefined : Number(opts.g) });
  return 0;
});

C.useradd = accountCommand('useradd', '/etc/passwd', 'Usage: useradd [options] LOGIN', {
  flags: 'rmMNU', values: 'gdscuG',
  long: { system: 'r', 'create-home': 'm', 'no-create-home': 'M', 'no-user-group': 'N', 'user-group': 'U', gid: 'g', 'home-dir': 'd', shell: 's', comment: 'c', uid: 'u', groups: 'G' },
}, (ctx, opts, rest) => {
  const { accounts } = ctx.shell;
  if (rest.length !== 1) { ctx.err('Usage: useradd [options] LOGIN\n'); return 2; }
  const name = rest[0];
  const home = opts.d ?? `/home/${name}`;
  accounts.addUser(name, {
    system: !!opts.r, group: opts.g, home, shell: opts.s, comment: opts.c ?? '',
    uid: opts.u === undefined ? undefined : Number(opts.u), groups: opts.G ? opts.G.split(',').filter(Boolean) : [],
  });
  // -m: the home folder is made too, and handed to the new user
  if (opts.m && !ctx.fs.exists(home)) {
    const user = accounts.user(name);
    ctx.fs.load({ [home]: { dir: true, mode: 0o700, owner: user.name, group: user.group } });
  }
  return 0;
});

// usermod -aG group user: one more group for an account that exists
C.usermod = accountCommand('usermod', '/etc/passwd', 'Usage: usermod [options] LOGIN', { flags: 'a', values: 'G', long: { append: 'a', groups: 'G' } }, (ctx, opts, rest) => {
  const { accounts } = ctx.shell;
  if (rest.length !== 1) { ctx.err('Usage: usermod [options] LOGIN\n'); return 2; }
  if (!accounts.user(rest[0])) throw new AccountError(`user '${rest[0]}' does not exist`, 6);
  if (opts.G === undefined || !opts.a) {
    ctx.err('usermod: (practice shell) only adding to a group is practiced here: usermod -aG GROUP USER. Without -a, -G would replace the groups the user has.\n');
    return 2;
  }
  for (const g of opts.G.split(',').filter(Boolean)) accounts.addToGroup(rest[0], g);
  return 0;
});

C.umask = (ctx) => {
  if (!ctx.args.length) { ctx.out('0022\n'); return 0; }
  ctx.err('umask: (practice shell) the umask stays 0022 here: new files start as 644, new folders as 755\n');
  return 1;
};

C.systemctl = (ctx) => ctx.shell.systemd.run(ctx);
C.journalctl = (ctx) => ctx.shell.systemd.journalctl(ctx);
C.nproc = (ctx) => { ctx.out('2\n'); return 0; };
// env and printenv show what a program started from here would receive: the exported variables
C.env = (ctx) => { ctx.out(joinLines(Object.entries(ctx.shell.vars).filter(([k]) => ctx.shell.exported.has(k)).map(([k, v]) => `${k}=${v}`))); return 0; };
C.printenv = (ctx) => {
  if (!ctx.args.length) return C.env(ctx);
  const v = ctx.shell.exported.has(ctx.args[0]) ? ctx.shell.vars[ctx.args[0]] : undefined;
  if (v === undefined) return 1;
  ctx.out(`${v}\n`);
  return 0;
};

C.logger = (ctx) => {
  const msg = ctx.args.filter((a, i, arr) => !a.startsWith('-') && !(i > 0 && arr[i - 1] === '-t')).join(' ');
  const tagIdx = ctx.args.indexOf('-t');
  const tag = tagIdx !== -1 ? ctx.args[tagIdx + 1] : 'learner';
  // The system log takes a line from anyone, whoever may read the file
  ctx.fs.unrestricted(() => ctx.fs.write('/var/log/syslog', `${formatDate(ctx.shell.now(), '%b %e %T')} ${ctx.shell.vars.HOSTNAME} ${tag}: ${msg}\n`, { append: true }));
  return 0;
};

C.crontab = (ctx) => {
  const { shell } = ctx;
  const a = ctx.args[0];
  if (a === '-l') {
    if (!shell.crontab) { ctx.err('no crontab for learner\n'); return 1; }
    ctx.out(shell.crontab);
    return 0;
  }
  if (a === '-r') { shell.crontab = ''; return 0; }
  if (a === '-e') { ctx.err('crontab: (practice shell) there is no editor here. Write the schedule to a file, then run: crontab myjobs.txt\n'); return 1; }
  if (a === undefined) { ctx.err('usage: crontab file | crontab -l | crontab -r\n'); return 1; }
  const text = a === '-' ? ctx.stdin : ctx.fs.read(a);
  for (const line of lines(text)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^(@(reboot|hourly|daily|weekly|monthly|yearly)|(\S+\s+){4}\S+)\s+\S/.test(line.trim())) {
      ctx.err(`crontab: bad schedule line: "${line}"\nerrors in crontab file, can't install.\n`);
      return 1;
    }
  }
  shell.crontab = text.endsWith('\n') || !text ? text : `${text}\n`;
  return 0;
};

C.aws = (ctx) => ctx.shell.aws.run(ctx);

C.history = (ctx) => {
  ctx.out(joinLines(ctx.shell.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h.command}`)));
  return 0;
};

C.clear = (ctx) => { ctx.out('\u001bc'); return 0; };

const EDITORS = ['nano', 'vim', 'vi', 'code', 'emacs'];
for (const e of EDITORS) {
  C[e] = (ctx) => {
    ctx.err(`${e}: (practice shell) edit files in the Editor panel next to this terminal. On your own computer, ${e} works as usual.\n`);
    return 1;
  };
}
C.man = (ctx) => { ctx.err(`man: (practice shell) no manual pages here. Try: ${ctx.args[0] ?? 'grep'} --help on a real terminal, or type help\n`); return 1; };
// sudo command: runs one command as root. sudo -u USER command: as that account.
// Only the command changes hands: a redirect on the same line (sudo echo x > /etc/f)
// is still opened by the shell that typed it.
const ONE_AT_A_TIME = '(practice shell) one command at a time here: sudo <command>, or sudo -u USER <command>';
C.sudo = (ctx) => {
  const { shell, fs } = ctx;
  const args = [...ctx.args];
  let user = 'root';
  while (args[0]?.startsWith('-')) {
    const a = args.shift();
    if (a === '--') break;
    if (a === '-u' || a === '--user') user = args.shift();
    else if (a.startsWith('--user=')) user = a.slice(7);
    else if (/^-u./.test(a)) user = a.slice(2);
    else if (['-i', '-s', '--login', '--shell'].includes(a)) { ctx.err(`sudo: ${ONE_AT_A_TIME}\n`); return 1; }
    else if (!['-n', '-E', '-H', '-k', '--non-interactive', '--preserve-env'].includes(a)) { ctx.err(`sudo: invalid option -- '${a.replace(/^-+/, '')}'\n`); return 1; }
  }
  if (user === undefined || !args.length) { ctx.err('usage: sudo [-u user] command\n'); return 1; }
  if (!shell.accounts.user(user)) { ctx.err(`sudo: unknown user ${user}\n`); return 1; }
  // On the server, sudo is for root and the members of the wheel group
  if (shell.server && !fs.who.root && !fs.who.groups.includes('wheel')) { ctx.err(`${fs.who.user} is not in the sudoers file.\n`); return 1; }
  // sudo starts a program. cd, export and the like live inside the shell and are not programs.
  // A path (./setup.sh) has to lead to a file that may be run. sudo says
  // "command not found" for one that is missing and for one without x alike.
  const node = args[0].includes('/') ? fs.node(args[0]) : null;
  const runnable = args[0].includes('/') ? !!node && node.type === 'file' && !!(node.mode & 0o111) : startable(shell, args[0]);
  if (!runnable) {
    ctx.err(`sudo: ${args[0]}: command not found\n`);
    return 1;
  }
  return shell.asUser(user, () => shell.invoke(args, ctx.io));
};
C.su = (ctx) => { ctx.err(`su: ${ONE_AT_A_TIME}\n`); return 1; };
C.ssh = (ctx) => { ctx.err('ssh: (practice shell) you are already "on the server" here\n'); return 255; };
C.ping = (ctx) => {
  const host = ctx.args.filter((a) => !a.startsWith('-') && !/^\d+$/.test(a)).pop();
  if (!host) { ctx.err('ping: usage error: Destination address required\n'); return 2; }
  ctx.out(`PING ${host}: 56 data bytes\n64 bytes from ${host}: icmp_seq=0 ttl=57 time=11.2 ms\n\n--- ${host} ping statistics ---\n1 packets transmitted, 1 packets received, 0.0% packet loss\n`);
  return 0;
};
C.expr = (ctx) => {
  try {
    const v = evaluate(ctx.args.join(' ').replace(/\\\*/g, '*'), ctx.shell.varAccess());
    ctx.out(`${v}\n`);
    return v === 0 ? 1 : 0;
  } catch (e) {
    ctx.err(`expr: ${e.message}\n`);
    return 2;
  }
};

C.help = (ctx) => {
  ctx.out(
    'This practice shell understands the Bash you need for these tutorials:\n\n' +
    '  files      ls cd pwd cat head tail touch mkdir cp mv rm chmod chown chgrp find du tar cmp diff\n' +
    '  text       echo printf grep sort uniq wc cut tr sed awk tee xargs jq\n' +
    '  system     date df free uptime whoami hostname env sleep crontab logger kill mktemp\n' +
    '  accounts   id getent groupadd useradd usermod sudo umask\n' +
    '  services   systemctl journalctl (a pretend systemd)\n' +
    '  web        curl\n' +
    '  aws        aws s3, aws ec2, aws logs, aws cloudwatch, aws cloudfront, aws secretsmanager, aws sts (a pretend account)\n' +
    '  scripts    bash file.sh, ./file.sh, source, if, case, for, while, functions, arrays, getopts, trap, $(( )), << here-documents\n\n' +
    'Nothing here touches your real computer or a real AWS account.\n'
  );
  return 0;
};

export const BUILTINS = new Set(['echo', 'printf', 'cd', 'pwd', 'exit', 'return', 'break', 'continue', 'export', 'readonly', 'declare', 'typeset', 'let', 'local', 'unset', 'set', 'shift', 'getopts', 'read', 'test', '[', '[[', 'source', '.', 'type', 'command', 'true', 'false', ':', 'help', 'history', 'umask', 'trap', 'kill']);

export const COMMANDS = C;
export const COMMAND_NAMES = Object.keys(C).sort();
