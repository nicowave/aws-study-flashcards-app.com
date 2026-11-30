// Tokenizer + parser for the practice shell's Bash subset: pipes, && || ;,
// redirects, here-documents, if/elif/else, case, for, while/until, { } groups,
// ( ) subshells, functions and (( )) arithmetic. Words keep their raw quoting; the
// interpreter expands them when the command runs.

export class ParseError extends Error {}

const OPS = ['&&', '||', ';;', '<<<', '<<-', '<<', '>>', '&>', '|', ';', '&', '>', '<', '(', ')'];
const RESERVED = new Set(['if', 'then', 'elif', 'else', 'fi', 'for', 'in', 'do', 'done', 'while', 'until', 'case', 'esac', '{', '}', 'function', '!']);

// Copies a balanced $( ... ) / $(( ... )) starting at src[i] === '(' and
// returns the index just after the closing paren.
const skipParens = (src, i) => {
  let depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') { i++; continue; }
    if (c === "'") { i = src.indexOf("'", i + 1); if (i === -1) throw new ParseError("unexpected end of input: missing '"); continue; }
    if (c === '"') { i = skipDouble(src, i + 1) - 1; continue; }
    if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i + 1;
  }
  throw new ParseError('unexpected end of input: missing )');
};

// i points just after an opening "; returns the index after the closing "
const skipDouble = (src, i) => {
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') { i++; continue; }
    if (c === '"') return i + 1;
    if (c === '$' && src[i + 1] === '(') { i = skipParens(src, i + 1) - 1; continue; }
    if (c === '`') { i = src.indexOf('`', i + 1); if (i === -1) break; }
  }
  throw new ParseError('unexpected end of input: missing "');
};

export function tokenize(src) {
  const tokens = [];
  let i = 0;
  let inTest = false; // inside [[ ... ]]: && || < > are plain words
  let atCommandStart = true;
  // Here-documents whose lines have not been read yet: cmd <<EOF. The lines
  // start after the line break that ends the command line.
  const heredocs = [];

  // Reads the lines of every waiting here-document, from src[i] on, up to the
  // line that holds only its closing word. Returns the index after them.
  const readHereDocs = (i) => {
    for (const doc of heredocs) {
      let body = '';
      for (;;) {
        if (i >= src.length) throw new ParseError(`unexpected end of input: the here-document needs a closing line with only ${doc.word}`);
        let end = src.indexOf('\n', i);
        if (end === -1) end = src.length;
        let line = src.slice(i, end).replace(/\r$/, '');
        // <<-EOF: tabs at the start of each line, the closing one included, are dropped
        if (doc.strip) line = line.replace(/^\t+/, '');
        i = Math.min(end + 1, src.length);
        if (line === doc.word) break;
        body += `${line}\n`;
        if (end === src.length) throw new ParseError(`unexpected end of input: the here-document needs a closing line with only ${doc.word}`);
      }
      doc.body = body;
    }
    heredocs.length = 0;
    return i;
  };

  const push = (tok) => {
    const prev = tokens[tokens.length - 1];
    if (tok.t === 'word' && prev?.t === 'op' && (prev.v === '<<' || prev.v === '<<-')) {
      // The closing word. Written with a quote or a backslash ('EOF', "EOF", \EOF),
      // the lines are taken as they are: no $variables, no $(commands).
      tok.heredoc = { word: tok.v.replace(/['"\\]/g, ''), expand: !/['"\\]/.test(tok.v), strip: prev.v === '<<-', body: '' };
      heredocs.push(tok.heredoc);
    }
    tokens.push(tok);
    if (tok.t === 'word') {
      if (tok.v === '[[') inTest = true;
      else if (tok.v === ']]') inTest = false;
    }
    atCommandStart = tok.t !== 'word' || RESERVED.has(tok.v);
  };

  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '\\' && src[i + 1] === '\n') { i += 2; continue; }
    if (c === '\n') {
      i++;
      if (heredocs.length) i = readHereDocs(i);
      push({ t: 'nl' });
      continue;
    }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }

    // (( arithmetic )) as a command
    if (atCommandStart && src.startsWith('((', i)) {
      const end = src.indexOf('))', i + 2);
      if (end === -1) throw new ParseError('unexpected end of input: missing ))');
      push({ t: 'arith', v: src.slice(i + 2, end) });
      i = end + 2;
      continue;
    }

    // ]] closes the test even with ; & | ) right behind it: if [[ -f x ]]; then
    if (inTest && src.startsWith(']]', i) && (i + 2 >= src.length || ' \t\r\n;&|)'.includes(src[i + 2]))) {
      push({ t: 'word', v: ']]' });
      i += 2;
      continue;
    }

    // cmd <(other) and >(other): process substitution, which real Bash has and this shell doesn't
    if (!inTest && (c === '<' || c === '>') && src[i + 1] === '(' && (i === 0 || ' \t\n;|&('.includes(src[i - 1]))) {
      throw new ParseError(`syntax error: (practice shell) ${c}( ... ) is not available here. Put the output in a variable with $( ... ), or in a file, and use that`);
    }

    if (!inTest) {
      const op = OPS.find((o) => src.startsWith(o, i));
      if (op) { push({ t: 'op', v: op }); i += op.length; continue; }
    }

    // A word: runs until unquoted whitespace or an operator
    let start = i;
    while (i < src.length) {
      const ch = src[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') break;
      // name=(a b c) and name+=(d): an array assignment is one word, parentheses included
      if (ch === '(' && /^[A-Za-z_][A-Za-z0-9_]*\+?=$/.test(src.slice(start, i))) { i = skipParens(src, i); continue; }
      if (!inTest && OPS.some((o) => src.startsWith(o, i))) {
        // 2>file, 2>>file, 2>&1: a single-digit word right before > is a file descriptor
        if ((ch === '>' || ch === '<') && i - start === 1 && /[0-9]/.test(src[start])) {
          const fd = src[start];
          let op = src.startsWith('>>', i) ? '>>' : src[i];
          i += op.length;
          if (src[i] === '&') { op += '&'; i++; }
          push({ t: 'op', v: op, fd: Number(fd) });
          start = -1;
        }
        break;
      }
      if (ch === '\\') { i += 2; continue; }
      if (ch === '$' && src[i + 1] === "'") {
        // $'...': backslash escapes are allowed inside, including \'
        let end = i + 2;
        while (end < src.length && src[end] !== "'") end += src[end] === '\\' ? 2 : 1;
        if (end >= src.length) throw new ParseError("unexpected end of input: missing '");
        i = end + 1;
        continue;
      }
      if (ch === "'") {
        const end = src.indexOf("'", i + 1);
        if (end === -1) throw new ParseError("unexpected end of input: missing '");
        i = end + 1;
        continue;
      }
      if (ch === '"') { i = skipDouble(src, i + 1); continue; }
      if (ch === '$' && src[i + 1] === '(') { i = skipParens(src, i + 1); continue; }
      if (ch === '$' && src[i + 1] === '{') {
        const end = src.indexOf('}', i);
        if (end === -1) throw new ParseError('unexpected end of input: missing }');
        i = end + 1;
        continue;
      }
      if (ch === '`') {
        const end = src.indexOf('`', i + 1);
        if (end === -1) throw new ParseError('unexpected end of input: missing `');
        i = end + 1;
        continue;
      }
      i++;
    }
    if (start !== -1 && i > start) push({ t: 'word', v: src.slice(start, i) });
  }
  if (heredocs.length) throw new ParseError(`unexpected end of input: the here-document needs a closing line with only ${heredocs[0].word}`);
  return tokens;
}

const ASSIGN = /^([A-Za-z_][A-Za-z0-9_]*)(?:\[([^\]]+)\])?(\+?)=/;

export function parse(src) {
  const tokens = tokenize(src);
  let pos = 0;

  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const isWord = (v) => peek()?.t === 'word' && peek().v === v;
  const isOp = (v) => peek()?.t === 'op' && peek().v === v;
  const skipNewlines = () => { while (peek()?.t === 'nl') pos++; };
  const expectWord = (v) => {
    skipNewlines();
    if (!isWord(v)) throw new ParseError(`syntax error: expected '${v}'${peek() ? ` near '${peek().v ?? 'newline'}'` : ' before the end'}`);
    pos++;
  };

  // A list of commands, stopping at any reserved word in `stops` or a ')'
  function parseList(stops = []) {
    const items = [];
    for (;;) {
      while (peek() && (peek().t === 'nl' || isOp(';'))) pos++;
      const tok = peek();
      if (!tok) break;
      if (tok.t === 'word' && stops.includes(tok.v)) break;
      if (tok.t === 'op' && (tok.v === ')' || tok.v === ';;')) break;
      const node = parseAndOr();
      let background = false;
      if (isOp('&')) { pos++; background = true; }
      items.push({ node, background });
    }
    return { type: 'list', items };
  }

  function parseAndOr() {
    const first = parsePipeline();
    const rest = [];
    while (isOp('&&') || isOp('||')) {
      const op = next().v;
      skipNewlines();
      rest.push({ op, node: parsePipeline() });
    }
    return rest.length ? { type: 'andor', first, rest } : first;
  }

  function parsePipeline() {
    let negate = false;
    if (isWord('!')) { pos++; negate = true; }
    const cmds = [parseCommand()];
    while (isOp('|')) {
      pos++;
      skipNewlines();
      cmds.push(parseCommand());
    }
    return cmds.length === 1 && !negate ? cmds[0] : { type: 'pipeline', cmds, negate };
  }

  function parseRedirects(node) {
    node.redirs = node.redirs || [];
    while (peek()?.t === 'op' && /^[<>]|^&>/.test(peek().v)) node.redirs.push(parseRedirect());
    return node;
  }

  function parseRedirect() {
    const tok = next();
    const fd = tok.fd ?? (tok.v.startsWith('<') ? 0 : 1);
    let op = tok.v;
    if (!tok.fd && op === '>' && isOp('&')) { pos++; op = '>&'; }
    const target = next();
    if (!target || target.t !== 'word') throw new ParseError(`syntax error near unexpected token '${target?.v ?? 'newline'}'`);
    // cmd <<EOF ... EOF: the lines up to the closing word are the command's input
    if (op === '<<' || op === '<<-') return { op: '<<', fd, body: target.heredoc.body, expand: target.heredoc.expand };
    return { op, fd, target: target.v };
  }

  function parseCommand() {
    const tok = peek();
    if (!tok) throw new ParseError('syntax error: unexpected end of input');
    if (tok.t === 'arith') { pos++; return parseRedirects({ type: 'arith', expr: tok.v }); }
    if (tok.t === 'op' && tok.v === '(') {
      pos++;
      const body = parseList();
      if (!isOp(')')) throw new ParseError("syntax error: expected ')'");
      pos++;
      return parseRedirects({ type: 'subshell', body });
    }
    if (tok.t === 'word') {
      switch (tok.v) {
        case 'if': return parseRedirects(parseIf());
        case 'case': return parseRedirects(parseCase());
        case 'for': return parseRedirects(parseFor());
        case 'while':
        case 'until': return parseRedirects(parseWhile());
        case '{': {
          pos++;
          const body = parseList(['}']);
          expectWord('}');
          return parseRedirects({ type: 'group', body });
        }
        case 'function': {
          pos++;
          const name = next().v;
          if (isOp('(')) { pos++; if (!isOp(')')) throw new ParseError("syntax error: expected ')'"); pos++; }
          skipNewlines();
          return { type: 'func', name, body: parseCommand() };
        }
        case 'then': case 'elif': case 'else': case 'fi': case 'do': case 'done': case 'esac': case '}':
          throw new ParseError(`syntax error near unexpected token '${tok.v}'`);
        default:
          // name() { ... }
          if (tokens[pos + 1]?.t === 'op' && tokens[pos + 1].v === '(' && tokens[pos + 2]?.t === 'op' && tokens[pos + 2].v === ')') {
            const name = tok.v;
            pos += 3;
            skipNewlines();
            return { type: 'func', name, body: parseCommand() };
          }
      }
    }
    return parseSimple();
  }

  function parseSimple() {
    const node = { type: 'simple', assigns: [], words: [], redirs: [] };
    for (;;) {
      const tok = peek();
      if (!tok) break;
      if (tok.t === 'op' && (/^[<>]/.test(tok.v) || tok.v === '&>')) { node.redirs.push(parseRedirect()); continue; }
      if (tok.t !== 'word') break;
      const m = !node.words.length && tok.v.match(ASSIGN);
      if (m) {
        node.assigns.push({ name: m[1], index: m[2], append: !!m[3], raw: tok.v.slice(m[0].length) });
      } else {
        node.words.push(tok.v);
      }
      pos++;
    }
    if (!node.words.length && !node.assigns.length && !node.redirs.length) {
      const tok = peek();
      throw new ParseError(`syntax error near unexpected token '${tok?.v ?? 'newline'}'`);
    }
    return node;
  }

  function parseIf() {
    pos++; // if
    const clauses = [];
    const cond = parseList(['then']);
    expectWord('then');
    clauses.push({ cond, body: parseList(['elif', 'else', 'fi']) });
    let elseBody = null;
    for (;;) {
      skipNewlines();
      if (isWord('elif')) {
        pos++;
        const c = parseList(['then']);
        expectWord('then');
        clauses.push({ cond: c, body: parseList(['elif', 'else', 'fi']) });
      } else if (isWord('else')) {
        pos++;
        elseBody = parseList(['fi']);
      } else break;
    }
    expectWord('fi');
    return { type: 'if', clauses, elseBody };
  }

  // case WORD in  pattern | pattern) commands ;;  ...  esac
  function parseCase() {
    pos++; // case
    const word = next();
    if (!word || word.t !== 'word') throw new ParseError(`syntax error near unexpected token '${word?.v ?? 'newline'}'`);
    expectWord('in');
    const clauses = [];
    for (;;) {
      skipNewlines();
      if (!peek()) throw new ParseError("syntax error: unexpected end of input (expected 'esac')");
      if (isWord('esac')) break;
      if (isOp('(')) pos++;
      const patterns = [];
      for (;;) {
        const tok = next();
        if (!tok || tok.t !== 'word') throw new ParseError(`syntax error near unexpected token '${tok?.v ?? 'newline'}'`);
        patterns.push(tok.v);
        if (!isOp('|')) break;
        pos++;
      }
      if (!isOp(')')) throw new ParseError(`syntax error: expected ')' after the pattern '${patterns[patterns.length - 1]}'`);
      pos++;
      clauses.push({ patterns, body: parseList(['esac']) });
      if (isOp(';;')) pos++;
    }
    pos++; // esac
    return { type: 'case', word: word.v, clauses };
  }

  function parseFor() {
    pos++; // for
    // for ((i = 0; i < n; i++)): the three parts are arithmetic
    if (peek()?.t === 'arith') {
      const parts = next().v.split(';');
      if (parts.length !== 3) throw new ParseError('syntax error: for (( )) needs three parts: for ((start; test; step))');
      while (peek()?.t === 'nl' || isOp(';')) pos++;
      expectWord('do');
      const body = parseList(['done']);
      expectWord('done');
      return { type: 'for', arith: parts.map((x) => x.trim()), body };
    }
    const name = next()?.v;
    if (!name || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new ParseError(`syntax error: '${name}' is not a valid loop variable name`);
    let words = null;
    skipNewlines();
    if (isWord('in')) {
      pos++;
      words = [];
      while (peek()?.t === 'word') words.push(next().v);
    }
    while (peek()?.t === 'nl' || isOp(';')) pos++;
    expectWord('do');
    const body = parseList(['done']);
    expectWord('done');
    return { type: 'for', name, words, body };
  }

  function parseWhile() {
    const until = next().v === 'until';
    const cond = parseList(['do']);
    expectWord('do');
    const body = parseList(['done']);
    expectWord('done');
    return { type: 'while', until, cond, body };
  }

  const list = parseList();
  if (pos < tokens.length) {
    const tok = peek();
    throw new ParseError(`syntax error near unexpected token '${tok.v ?? 'newline'}'`);
  }
  return list;
}

// True when the input ends inside an unfinished if/for/while or quote, so the
// terminal can ask for another line (the "> " prompt) instead of failing.
export function isIncomplete(src) {
  try {
    parse(src);
    return false;
  } catch (err) {
    return /unexpected end of input|before the end|expected '(then|fi|do|done|\})'/.test(err.message) && !/near '/.test(err.message);
  }
}

// What arrow-up puts back in the terminal's one-line input for an earlier
// command: { line, rest }. A command of several lines (if / for / while) is
// joined into one line with ";". One with a here-document can't be: its
// lines are text, not commands. Its first line goes in the input, to be edited,
// and `rest` is sent along with it, as it was.
export function recallEntry(entry) {
  if (!entry.includes('\n')) return { line: entry, rest: '' };
  let hereDoc;
  try {
    hereDoc = tokenize(entry).some((t) => t.heredoc);
  } catch {
    hereDoc = /<<-?\s*['"\\]?[A-Za-z_]/.test(entry);
  }
  if (!hereDoc) return { line: entry.split('\n').join('; ').replace(/(then|do|else);/g, '$1'), rest: '' };
  const [line, ...rest] = entry.split('\n');
  return { line, rest: rest.join('\n') };
}
