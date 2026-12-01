// Code boxes a learner pastes into their own terminal (```sh) carry no
// `# ...` comments. On a Mac the terminal runs zsh, which treats `#` as the
// start of a comment at the prompt only with its INTERACTIVE_COMMENTS option,
// and that is off by default. There a pasted `ls -l   # list files` runs `ls`
// with `#`, `list` and `files` as extra arguments, and an apostrophe in a
// comment (`# don't`) opens a quote, so the paste waits at `quote>`. Say it in
// the text around the box instead. Practice shell boxes (```bash) run in the
// page's own shell, and file contents (```deploy.sh, ```yaml) are not pasted
// at a prompt, so they may keep their comments.
import { describe, it, expect } from 'vitest';
import { localize } from '../engine/i18n';
import bash from './bash/index';
import pythonCourse from './python/index';
import javascriptCourse from './javascript/index';
import typescriptCourse from './typescript/index';
import techSpanish from './tech-spanish/index';
import reactCourse from './react/index';

const COURSES = [bash, pythonCourse, javascriptCourse, typescriptCourse, techSpanish, reactCourse];

// The fence words of code boxes run on the learner's own computer
const OWN_TERMINAL_FENCES = ['sh', 'zsh', 'shell'];

// Every ```fence block in a piece of lesson text
const codeBlocks = (text) => {
  const blocks = [];
  const re = /```([^\n`]*)\n([\s\S]*?)```/g;
  for (let m = re.exec(text); m; m = re.exec(text)) blocks.push({ fence: m[1].trim(), code: m[2] });
  return blocks;
};

// Lines of shell code with a comment. Knows enough shell to skip a `#` in
// quotes (also across lines), in `${#var}` or `$#`, inside a word (`a#b`),
// after a backslash, and in here-documents.
const commentLines = (code) => {
  const found = [];
  let quote = null;
  let heredoc = null;
  code.split('\n').forEach((line, index) => {
    if (heredoc) {
      if (line.replace(/^\t+/, '') === heredoc) heredoc = null;
      return;
    }
    let pending = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (quote === "'") { if (c === "'") quote = null; continue; }
      if (quote === '"') {
        if (c === '\\') i++;
        else if (c === '"') quote = null;
        continue;
      }
      if (c === '\\') { i++; continue; }
      if (c === "'" || c === '"') { quote = c; continue; }
      if (c === '<' && line[i + 1] === '<' && line[i + 2] !== '<') {
        const m = /^<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/.exec(line.slice(i));
        if (m) { pending = m[2]; i += m[0].length - 1; continue; }
      }
      if (c === '#' && (i === 0 || /[\s;&|()]/.test(line[i - 1]))) {
        found.push({ line: index + 1, text: line });
        break;
      }
    }
    if (pending) heredoc = pending;
  });
  return found;
};

// Every string in a course, with where it is
function* strings(value, path) {
  if (typeof value === 'string') yield [path, value];
  else if (Array.isArray(value)) for (let i = 0; i < value.length; i++) yield* strings(value[i], `${path}[${i}]`);
  else if (value && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) yield* strings(v, `${path}.${key}`);
  }
}

describe('finding comments in shell code', () => {
  const lines = (code) => commentLines(code).map((f) => f.line);

  it('finds trailing and whole-line comments', () => {
    expect(lines('ls -l   # list files\n# then\ncd ..;# up')).toEqual([1, 2, 3]);
  });

  it('leaves # alone in quotes, parameters, words and here-documents', () => {
    expect(lines([
      'echo "# not a comment" \'# nor this\'',
      'echo ${#name} $# a#b \\# done',
      'echo "two',
      'lines # still quoted"',
      "cat > notes.txt <<'EOF'",
      '# kept in the file',
      'EOF',
      'cat <<-END',
      '\t# also kept',
      '\tEND',
      'echo done',
    ].join('\n'))).toEqual([]);
  });
});

for (const course of COURSES) {
  for (const lang of course.languages || ['en']) {
    const view = course.languages ? localize(course, lang) : course;
    it(`${course.title}${course.languages ? ` (${lang})` : ''}: no comments in code boxes pasted into your own terminal`, () => {
      const problems = [];
      for (const [path, text] of strings(view, course.title)) {
        for (const block of codeBlocks(text)) {
          if (!OWN_TERMINAL_FENCES.includes(block.fence)) continue;
          for (const { text: line } of commentLines(block.code)) problems.push(`${path}: ${line.trim()}`);
        }
      }
      expect(problems).toEqual([]);
    });
  }
}

// zsh reads `$NAME:x` as NAME with the history modifier `:x`, also inside double
// quotes and unquoted here-documents: "arn:aws:iam::$ACCOUNT:role/x" becomes
// "arn:aws:iam::123456789012ole/x" (`:r` drops an "extension"). Write ${NAME}
// before a colon. Lines inside single quotes or a quoted here-document are literal.
const zshModifierLines = (code) => {
  const found = [];
  let literalDoc = null;
  code.split('\n').forEach((line, index) => {
    if (literalDoc) {
      if (line.replace(/^\t+/, '') === literalDoc) literalDoc = null;
      return;
    }
    const doc = /<<-?\s*(['"])([A-Za-z_][A-Za-z0-9_]*)\1/.exec(line);
    if (/\$[A-Za-z_][A-Za-z0-9_]*:[A-Za-z&]/.test(line.replace(/'[^']*'/g, "''"))) found.push({ line: index + 1, text: line });
    if (doc) literalDoc = doc[2];
  });
  return found;
};

describe('finding zsh history modifiers in shell code', () => {
  it('finds $NAME: before a letter, not ${NAME}: or quoted text', () => {
    expect(zshModifierLines([
      'echo "arn:aws:iam::$ACCOUNT:role/x"',
      'echo "arn:aws:iam::${ACCOUNT}:role/x"',
      "echo '$ACCOUNT:role'",
      'echo "$API_URL/decks/storage" $A:1',
      "cat > p.json <<'EOF'",
      '"arn:aws:sqs:$REGION:q"',
      'EOF',
      'cat > p.json <<EOF',
      '"arn:aws:sqs:$REGION:q"',
      'EOF',
    ].join('\n')).map((f) => f.line)).toEqual([1, 9]);
  });
});

for (const course of COURSES) {
  for (const lang of course.languages || ['en']) {
    const view = course.languages ? localize(course, lang) : course;
    it(`${course.title}${course.languages ? ` (${lang})` : ''}: no $NAME: (a zsh history modifier) in code boxes pasted into your own terminal`, () => {
      const problems = [];
      for (const [path, text] of strings(view, course.title)) {
        for (const block of codeBlocks(text)) {
          if (!OWN_TERMINAL_FENCES.includes(block.fence)) continue;
          for (const { text: line } of zshModifierLines(block.code)) problems.push(`${path}: ${line.trim()}`);
        }
      }
      expect(problems).toEqual([]);
    });
  }
}
