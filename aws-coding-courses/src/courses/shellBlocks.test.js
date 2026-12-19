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
import understandingGis from './understanding-gis/index';
import techBasics from './tech-basics/index';
import dataAnalytics from './data-analytics-basics/index';
import workingWithAi from './working-with-ai/index';
import aiSecurity from './ai-security/index';
import workingWithAiNonprofit from './working-with-ai-nonprofit/index';
import aiSecurityNonprofit from './ai-security-nonprofit/index';
import workingWithAiFinance from './working-with-ai-finance/index';
import aiSecurityFinance from './ai-security-finance/index';
import aiSecurityHealthcare from './ai-security-healthcare/index';
import aiSecurityGovernment from './ai-security-government/index';
import workingWithAiCorporate from './working-with-ai-corporate/index';
import workingWithAiTech from './working-with-ai-tech/index';
import workingWithAiData from './working-with-ai-data/index';
import techPortuguese from './tech-portuguese/index';

const COURSES = [bash, pythonCourse, javascriptCourse, typescriptCourse, techSpanish, reactCourse, understandingGis, techBasics, dataAnalytics, workingWithAi, aiSecurity, workingWithAiNonprofit, aiSecurityNonprofit, workingWithAiFinance, aiSecurityFinance, aiSecurityHealthcare, aiSecurityGovernment, workingWithAiCorporate, workingWithAiTech, workingWithAiData, techPortuguese];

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

// Lines where zsh, the Mac's shell, would read `$NAME:` and a letter as a
// history modifier (`:t`, `:h`, `:r`, `:s`...), also inside double quotes
// and unquoted here-documents: "arn:aws:iam::$ACCOUNT:role/x" prints
// `arn:aws:iam::123456789012ole/x` there, and `$ACCOUNT:function` fails
// with "bad substitution". Bash reads them as plain text. Write `${NAME}:`.
// Single-quoted text (an apostrophe inside double quotes is not a quote),
// `\$`, and quoted here-documents (<<'EOF', <<"EOF", <<\EOF) expand nothing.
const zshModifierLines = (code) => {
  const found = [];
  let quote = null;
  let doc = null;
  code.split('\n').forEach((line, index) => {
    let text = '';
    if (doc) {
      if (line.replace(/^\t+/, '') === doc.word) { doc = null; return; }
      if (doc.literal) return;
      text = line.replace(/\\./g, '  ');
    } else {
      let pending = null;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (quote === "'") { if (c === "'") quote = null; text += ' '; continue; }
        if (c === '\\') { text += '  '; i++; continue; }
        if (quote === '"') { if (c === '"') quote = null; text += c; continue; }
        if (c === "'") { quote = c; text += ' '; continue; }
        if (c === '"') { quote = c; text += c; continue; }
        if (c === '<' && line[i + 1] === '<' && line[i + 2] !== '<') {
          const m = /^<<-?\s*(\\|(['"]?))([A-Za-z_][A-Za-z0-9_]*)\2/.exec(line.slice(i));
          if (m) { pending = { word: m[3], literal: Boolean(m[1]) }; text += m[0]; i += m[0].length - 1; continue; }
        }
        text += c;
      }
      if (pending) doc = pending;
    }
    if (/\$[A-Za-z_][A-Za-z0-9_]*:[A-Za-z&]/.test(text)) found.push({ line: index + 1, text: line });
  });
  return found;
};

// Inline code in the text around the boxes that a learner may copy into a
// terminal too: a command or an option (`aws ...`, `--alarm-actions "..."`).
const SHELL_INLINE = /^(?:(?:aws|echo|export|printf|curl|sam|cdk|npx)\s|--[a-z])/;
const inlineShell = (text) => {
  const spans = [];
  const prose = text.replace(/```[^\n`]*\n[\s\S]*?```/g, '');
  const re = /`([^`\n]+)`/g;
  for (let m = re.exec(prose); m; m = re.exec(prose)) if (SHELL_INLINE.test(m[1])) spans.push(m[1]);
  return spans;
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

describe('finding zsh history modifiers in shell code', () => {
  const lines = (code) => zshModifierLines(code).map((f) => f.line);

  it('finds $NAME: followed by a letter, in or out of double quotes', () => {
    expect(lines([
      'echo "arn:aws:iam::$ACCOUNT:role/x"',
      'aws lambda invoke --function-name arn:aws:lambda:$REGION:$ACCOUNT:function:f',
      'cat > policy.json <<EOF',
      '{"Resource": "arn:aws:sqs:$REGION:$ACCOUNT:q"}',
      'EOF',
      'echo $FILE:&',
      'echo "it\'s arn:aws:iam::$ACCOUNT:role/x"',
      'echo "two',
      'lines $A:t"',
    ].join('\n'))).toEqual([1, 2, 4, 6, 7, 9]);
  });

  it('leaves ${NAME}:, other characters, single quotes and quoted here-documents alone', () => {
    expect(lines([
      'echo "arn:aws:iam::${ACCOUNT}:role/x"',
      'echo "$HOST:8080" "$A:/path" $B: "$API_URL/decks" $A:1',
      'echo \\$A:t "\\$A:t"',
      "echo 'arn:aws:iam::$ACCOUNT:role/x'",
      "cat > notes.txt <<'EOF'",
      'arn:aws:iam::$ACCOUNT:role/x',
      'EOF',
      'cat <<-"END"',
      '\t$A:b',
      '\tEND',
      'cat <<\\EOF',
      '$A:t',
      'EOF',
      'echo done',
    ].join('\n'))).toEqual([]);
  });

  it('reads inline code that starts like a command or an option, outside the boxes', () => {
    expect(inlineShell([
      'Run `aws sns publish --topic-arn "arn:aws:sns:$REGION:$ACCOUNT:t"` or add',
      '`--alarm-actions "arn:aws:sns:${REGION}:${ACCOUNT}:a"`; `f"{x}:{y}"` and `$A:b` are not commands.',
      '```sh',
      'echo "$A:b"',
      '```',
    ].join('\n'))).toEqual([
      'aws sns publish --topic-arn "arn:aws:sns:$REGION:$ACCOUNT:t"',
      '--alarm-actions "arn:aws:sns:${REGION}:${ACCOUNT}:a"',
    ]);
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
    it(`${course.title}${course.languages ? ` (${lang})` : ''}: no $NAME: before a letter in code boxes or inline commands pasted into your own terminal (zsh reads a history modifier)`, () => {
      const problems = [];
      for (const [path, text] of strings(view, course.title)) {
        for (const block of codeBlocks(text)) {
          if (!OWN_TERMINAL_FENCES.includes(block.fence)) continue;
          for (const { text: line } of zshModifierLines(block.code)) problems.push(`${path}: ${line.trim()}`);
        }
        for (const span of inlineShell(text)) {
          if (zshModifierLines(span).length) problems.push(`${path}: \`${span}\``);
        }
      }
      expect(problems).toEqual([]);
    });
  }
}
