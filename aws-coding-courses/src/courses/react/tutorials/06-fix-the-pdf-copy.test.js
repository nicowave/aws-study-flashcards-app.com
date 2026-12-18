// Tutorial 6's checks, tried the way learners will try them: for each practice
// step, the starter and wrong answers that must not pass (with the feedback they
// should get), right answers in other styles, a second Check, how long each check
// takes; the downloaded tools run on real files (print-copy.js on a temporary
// dist/, check-pdf.js on the captured PDF texts); the font inside icons.css; the
// texts' own counts the lesson quotes; and the literal text of the Build step's
// commands and workflow.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { jsAttempt } from '../../../engine/js/stepAttempt';
import { tutorialProblems } from '../../validate';
import course from '../index';
import { FINAL as SHIP_IT } from './05-ship-it';
import tutorial, {
  ICONS_CSS, STYLE_CSS, APP, STATUS_ICON, STATUS_ICON_STARTER, MAIN, MAIN_PRINT, PRINT_CSS, PRINT_CSS_FIXED, FILTER,
  BEFORE, AFTER, LEAKS, LEAKS_STARTER, RUN_JS, TEXTS_JS, LEAK_CASES, PRINT_COPY_JS, CHECK_PDF_JS, WORKFLOW, PATHS_IGNORE,
  FINAL, FONT_WOFF2_BASE64,
} from './06-fix-the-pdf-copy';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};

const press = async (id, changes = {}) => {
  const s = step(id);
  const started = performance.now();
  const r = await jsAttempt(s, { ...s.solution, ...changes });
  return { ...r, ms: performance.now() - started };
};

const expectVerdict = async (id, changes, expected) => {
  const { verdict, probe, result } = await press(id, changes);
  const got = verdict === true ? 'PASS' : String(verdict);
  const detail = `${String(JSON.stringify(probe ?? result?.probe)).slice(0, 2500)}\n${String(JSON.stringify(result?.errors ?? result?.error)).slice(0, 800)}`;
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`expected feedback like ${expected}, got: ${got}\n${detail}`);
  } else if (got !== expected) {
    throw new Error(`expected ${expected}, got: ${got}\n${detail}`);
  }
};

const cases = (id, list) => {
  describe(`fix the pdf copy / ${id}`, () => {
    for (const [name, expected, changes] of list) {
      it(name, async () => { await expectVerdict(id, changes, expected); }, 20000);
    }
  });
};

describe('fix the pdf copy', () => {
  it('is well formed, paid, number 6 and the last tutorial', () => {
    expect(tutorialProblems(tutorial)).toEqual([]);
    expect(tutorial.free).toBe(false);
    expect(tutorial.number).toBe(6);
    expect(tutorial.slug).toBe('fix-the-pdf-copy');
    expect(course.tutorials.at(-1)).toBe(tutorial);
    expect(course.tutorials.map((t) => t.number)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('adds up to its 4 hours, and React\'s total counts setup', () => {
    const minutes = tutorial.steps.reduce((n, s) => n + s.minutes, 0);
    expect(minutes).toBe(220);
    expect(tutorial.hours).toBe(4);
    expect(course.hours).toBe(course.tutorials.reduce((n, t) => n + t.hours, 0));
    expect(course.hours).toBe(20);
  });

  it('keeps every step required, and cites a source read on the day for each reading and Build it', () => {
    const text = JSON.stringify(tutorial.steps.map((s) => [s.title, s.body, s.task]));
    expect(text).not.toMatch(/\boptional\b|skip this|if you like|if you want/i);
    for (const s of tutorial.steps.filter((x) => x.kind === 'read' || x.kind === 'build')) {
      expect(s.sources?.length, s.id).toBeGreaterThan(0);
      for (const src of s.sources) expect(src.checked, `${s.id} ${src.url}`).toBe('2026-12-16');
    }
  });

  it('uses only reserved example names, and names no other course', () => {
    const text = JSON.stringify(tutorial);
    const hosts = new Set(text.match(/https?:\/\/[A-Za-z0-9.-]+/g));
    expect([...hosts].sort()).toEqual([
      'http://localhost', 'https://api.github.com', 'https://aws.amazon.com', 'https://developer.mozilla.org',
      'https://developers.google.com', 'https://docs.aws.amazon.com', 'https://docs.github.com', 'https://docs.npmjs.com',
      'https://formulae.brew.sh', 'https://git-scm.com', 'https://github.com', 'https://manpages.debian.org',
      'https://packages.debian.org', 'https://token.actions.githubusercontent.com', 'https://vite.dev', 'https://www.apache.org',
    ]);
    expect(text).not.toMatch(/Tutorial [1-5]\b|Bash|Python|TypeScript|JavaScript course|Know your sign-in/);
  });

  it('puts no quiz answer at position 1', () => {
    const answers = step('quiz').questions.map((q) => q.answer);
    expect(answers).toEqual([2, 3, 0, 3, 2, 0, 3, 2, 3, 0]);
    expect(answers).not.toContain(1);
  });

  it('names every card react6-', () => {
    expect(step('cards').cards.map((c) => c.id)).toHaveLength(12);
    for (const c of step('cards').cards) expect(c.id).toMatch(/^react6-/);
  });

  it('starts step 4 from step 2\'s answer, and shows the PDF copy in its preview', () => {
    const file = (id, path) => step(id).files.find((f) => f.path === path).starter;
    expect(file('status-icons', 'StatusIcon.jsx')).toBe(STATUS_ICON_STARTER);
    expect(file('print-rule', 'StatusIcon.jsx')).toBe(STATUS_ICON);
    expect(file('print-rule', 'print-copy.css')).toBe(PRINT_CSS);
    expect(file('status-icons', 'main.jsx')).toBe(MAIN);
    expect(file('print-rule', 'main.jsx')).toBe(MAIN_PRINT);
    expect(MAIN).not.toContain('print-copy');
    expect(MAIN_PRINT).toContain("import './print-copy.css';");
    for (const id of ['status-icons', 'print-rule']) {
      expect(step(id).files.map((f) => f.path).slice(-3)).toEqual(['style.css', 'main.jsx', 'index.html']);
      expect(file(id, 'icons.css')).toBe(ICONS_CSS);
      expect(file(id, 'App.jsx')).toBe(APP);
    }
    expect(file('find-leaks', 'leaks.js')).toBe(LEAKS_STARTER);
    expect(file('find-leaks', 'run.js')).toBe(RUN_JS);
    expect(file('find-leaks', 'texts.js')).toBe(TEXTS_JS);
  });

  it('has no regex lookbehind in the course file (old Safari)', () => {
    const text = readFileSync(new URL('./06-fix-the-pdf-copy.js', import.meta.url), 'utf8');
    expect(text).not.toMatch(/\(\?<[=!]/);
  });

  it('checks each answer quickly, and fails each starter', async () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      const { verdict, ms } = await press(s.id);
      expect(verdict, s.id).toBe(true);
      expect(ms, s.id).toBeLessThan(5000);
      const starters = Object.fromEntries(s.files.map((f) => [f.path, f.starter]));
      expect((await jsAttempt(s, starters)).verdict, `${s.id} starter`).not.toBe(true);
    }
  }, 60000);

  it('passes a second Check', async () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      expect((await press(s.id)).verdict, s.id).toBe(true);
      expect((await press(s.id)).verdict, s.id).toBe(true);
    }
  }, 60000);
});

// ---------------------------------------------------------------------------
// The font, and what the lesson says about the captured PDF texts
// ---------------------------------------------------------------------------

describe('fix the pdf copy / the icon font and the PDF texts', () => {
  it('keeps a small WOFF2 subset inside icons.css, with the licence named', () => {
    const font = Buffer.from(FONT_WOFF2_BASE64, 'base64');
    expect(font.subarray(0, 4).toString('latin1')).toBe('wOF2');
    expect(font.length).toBeLessThan(2500);
    expect(ICONS_CSS).toContain(`src: url(data:font/woff2;base64,${FONT_WOFF2_BASE64}) format('woff2');`);
    expect(ICONS_CSS).toContain('Licensed under the Apache License, Version 2.0.');
    expect(ICONS_CSS).toContain('https://www.apache.org/licenses/LICENSE-2.0');
    expect(ICONS_CSS).toContain('Changed from the original');
    for (const line of ['  width: 1em;', '  overflow: hidden;', '  display: inline-block;', '  white-space: nowrap;', "  font-family: 'Material Symbols Outlined';"]) {
      expect(ICONS_CSS.split('\n')).toContain(line);
    }
  });

  const count = (text, re) => text.split('\n').filter((l) => re.test(l)).length;

  it('gives the counts the lesson and Build it quote', () => {
    expect(count(BEFORE, /Halfway/)).toBe(4);
    expect(count(BEFORE, /radio_button_partial +Halfway/)).toBe(0);
    expect(count(AFTER, /Halfway/)).toBe(4);
    expect(count(AFTER, /radio_button_partial +Halfway/)).toBe(4);
    const lines = BEFORE.split('\n');
    expect([5, 7, 8, 10].map((n) => lines[n - 1])).toEqual(lines.filter((l) => /Halfway/.test(l)));
    expect(BEFORE).toContain('radHalfway');
    expect(BEFORE.endsWith('\f')).toBe(true);
    expect(AFTER.endsWith('\f')).toBe(true);
    expect(step('find-leaks').body).toContain('(lines 5, 7 and 8) and of the legend (line 10)');
  });

  it('shows the texts in texts.js exactly as captured', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'react6-texts-'));
    try {
      writeFileSync(join(dir, 'texts.mjs'), TEXTS_JS);
      const mod = await import(join(dir, 'texts.mjs'));
      expect(mod.BEFORE).toBe(BEFORE);
      expect(mod.AFTER).toBe(AFTER);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});

// ---------------------------------------------------------------------------
// Step 2: the status icons
// ---------------------------------------------------------------------------

cases('status-icons', [
  ['the starter', /StatusIcon returns nothing/, { 'StatusIcon.jsx': STATUS_ICON_STARTER }],
  ['no aria-hidden', /aria-hidden="true"/, { 'StatusIcon.jsx': swap(STATUS_ICON, ' aria-hidden="true"', '') }],
  ['aria-hidden on a wrapper, not the icon', /aria-hidden="true"/, { 'StatusIcon.jsx': swap(STATUS_ICON, 'return <span className={\'icon \' + status} aria-hidden="true">{WORDS[status]}</span>;', 'return <span aria-hidden="true"><span className={\'icon \' + status}>{WORDS[status]}</span></span>;') }],
  ['no status class', /classes "icon"/, { 'StatusIcon.jsx': swap(STATUS_ICON, "className={'icon ' + status}", 'className="icon"') }],
  ['a wrong word', /from the word radio_button_partial/, { 'StatusIcon.jsx': swap(STATUS_ICON, "half: 'radio_button_partial'", "half: 'radio_button_checked'") }],
  ['an <i> instead of a <span>', /<span>/, { 'StatusIcon.jsx': swap(STATUS_ICON, "return <span className={'icon ' + status} aria-hidden=\"true\">{WORDS[status]}</span>;", "return <i className={'icon ' + status} aria-hidden=\"true\">{WORDS[status]}</i>;") }],
  ['App.jsx changed to drop the legend', /3 legend entries/, { 'App.jsx': swap(APP, '<p className="legend">', '<p className="legend" hidden>').replace(/<p className="legend" hidden>[\s\S]*?<\/p>/, '<p className="legend"></p>') }],
  ['other style: a switch and a template string', 'PASS', {
    'StatusIcon.jsx': `export default function StatusIcon({ status }) {
  let word;
  switch (status) {
    case 'done': word = 'check_circle'; break;
    case 'half': word = 'radio_button_partial'; break;
    default: word = 'radio_button_unchecked';
  }
  return (
    <span aria-hidden="true" className={\`icon \${status}\`}>
      {word}
    </span>
  );
}
`,
  }],
]);

// ---------------------------------------------------------------------------
// Step 4: the print rule
// ---------------------------------------------------------------------------

cases('print-rule', [
  ['the starter', /still reaches the icons/, { 'print-copy.css': PRINT_CSS }],
  ['the rule deleted', /No rule in print-copy.css gives the Halfway labels Helvetica/, { 'print-copy.css': swap(PRINT_CSS, '.plan .half { font-family: Helvetica, Arial, sans-serif; }', '') }],
  ['.plan td.half misses the legend', /the Halfway label in the legend/, { 'print-copy.css': swap(PRINT_CSS, '.plan .half {', '.plan td.half {') }],
  ['!important in icons.css changes the page', /icons\.css has changed/, { 'print-copy.css': PRINT_CSS, 'icons.css': swap(ICONS_CSS, "  font-family: 'Material Symbols Outlined';\n  font-weight", "  font-family: 'Material Symbols Outlined' !important;\n  font-weight") }],
  ['only :not(.icon) misses Google\'s class names', /material-symbols/, { 'print-copy.css': swap(PRINT_CSS, '.plan .half {', '.plan .half:not(.icon) {') }],
  ['the icon\'s own class changed in StatusIcon.jsx', /StatusIcon\.jsx has changed/, { 'print-copy.css': PRINT_CSS, 'StatusIcon.jsx': swap(STATUS_ICON, "'icon ' + status", "'icon'") }],
  ['other style: three chained filters', 'PASS', { 'print-copy.css': swap(PRINT_CSS, '.plan .half {', '.plan .half:not(.icon):not([class*="material-symbols"]):not([class*="material-icons"]) {') }],
  ['other style: two rules, td and legend span', 'PASS', { 'print-copy.css': swap(PRINT_CSS, '.plan .half { font-family: Helvetica, Arial, sans-serif; }', '.plan td.half,\n.plan .legend > span.half { font-family: Helvetica, Arial, sans-serif; }') }],
]);

describe('fix the pdf copy / print-rule, in the browser\'s own terms', () => {
  it('the answer is the starter with only the filter added', () => {
    expect(PRINT_CSS_FIXED).toBe(swap(PRINT_CSS, '.plan .half {', `${FILTER} {`));
    expect(step('which-rule-wins').body).toContain(FILTER);
  });
});

// ---------------------------------------------------------------------------
// Step 6: findLeaks
// ---------------------------------------------------------------------------

const RAD_ONLY = `export const ICONS = { Done: 'check_circle', Halfway: 'radio_button_partial', 'Not started': 'radio_button_unchecked' };
export function findLeaks(text) {
  return text.split('\\n').map((line, i) => ({ line: i + 1, text: line })).filter((x) => x.text.includes('radHalfway'));
}
`;
const ANY_WORD = `export const ICONS = { Done: 'check_circle', Halfway: 'radio_button_partial', 'Not started': 'radio_button_unchecked' };
export function findLeaks(text) {
  return text.split('\\n').map((line, i) => ({ line: i + 1, text: line })).filter((x) => /[a-z_]+ ?(Done|Halfway|Not started)/.test(x.text));
}
`;
const FROM_ZERO = swap(LEAKS, 'leaks.push({ line: i + 1, text: line });', 'leaks.push({ line: i, text: line });');
const HALFWAY_ONLY = swap(LEAKS, 'Object.entries(ICONS).some(', "Object.entries(ICONS).filter(([label]) => label === 'Halfway').some(");
const ONE_SPACE = swap(LEAKS, "icon + ' +' + label", "icon + ' ' + label");

cases('find-leaks', [
  ['the starter', /found nothing in BEFORE/, { 'leaks.js': LEAKS_STARTER }],
  ['looks only for radHalfway', /missed/, { 'leaks.js': RAD_ONLY }],
  ['flags any lowercase word before a label', /On AFTER, where every icon worked, findLeaks flagged/, { 'leaks.js': ANY_WORD }],
  ['counts lines from 0', /one less than grep -n/, { 'leaks.js': FROM_ZERO }],
  ['checks only Halfway', /Every label can break/, { 'leaks.js': HALFWAY_ONLY }],
  ['other style: a loop with indexOf and a regular expression per label', 'PASS', {
    'leaks.js': `export const ICONS = { Done: 'check_circle', Halfway: 'radio_button_partial', 'Not started': 'radio_button_unchecked' };

export function findLeaks(text) {
  const out = [];
  const lines = text.split('\\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const label of Object.keys(ICONS)) {
      let labels = 0;
      for (let at = line.indexOf(label); at !== -1; at = line.indexOf(label, at + 1)) labels++;
      const whole = [...line.matchAll(new RegExp(ICONS[label] + '\\\\s+' + label, 'g'))].length;
      if (labels > whole) { out.push({ line: i + 1, text: line }); break; }
    }
  }
  return out;
}
`,
  }],
]);

describe('fix the pdf copy / find-leaks, one space only', () => {
  it('turns down an answer that wants exactly one space, and the lesson says why to allow more', async () => {
    await expectVerdict('find-leaks', { 'leaks.js': ONE_SPACE }, /flagged|missed/);
    expect(JSON.stringify(tutorial.steps)).toContain('one or more spaces');
    expect(LEAK_CASES.before.lines).toEqual([5, 7, 8, 10]);
  }, 20000);
});

// ---------------------------------------------------------------------------
// The downloads, run on real files
// ---------------------------------------------------------------------------

describe('fix the pdf copy / the downloaded tools', () => {
  const project = () => {
    const dir = mkdtempSync(join(tmpdir(), 'react6-project-'));
    writeFileSync(join(dir, 'package.json'), '{ "type": "module" }\n');
    for (const [path, text] of Object.entries(FINAL)) {
      mkdirSync(join(dir, path, '..'), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    return dir;
  };

  it('print-copy.js copies dist/ to print/ and adds print-copy.css last in <head>', () => {
    const dir = project();
    try {
      mkdirSync(join(dir, 'dist', 'assets'), { recursive: true });
      writeFileSync(join(dir, 'dist', 'index.html'), '<!doctype html>\n<html>\n<head>\n  <link rel="stylesheet" href="/assets/index-AbC123.css">\n</head>\n<body><div id="root"></div></body>\n</html>\n');
      writeFileSync(join(dir, 'dist', 'assets', 'index-AbC123.css'), '.icon{}');
      mkdirSync(join(dir, 'print'));
      writeFileSync(join(dir, 'print', 'stale.txt'), 'old');
      const out = execFileSync(process.execPath, ['tools/print-copy.js'], { cwd: dir, encoding: 'utf8' });
      expect(out).toContain('print/ is ready');
      const page = readFileSync(join(dir, 'print', 'index.html'), 'utf8');
      expect(page).toContain('  <link rel="stylesheet" href="/print-copy.css">\n</head>');
      expect(page.indexOf('/assets/index-AbC123.css')).toBeLessThan(page.indexOf('/print-copy.css'));
      expect(readFileSync(join(dir, 'print', 'print-copy.css'), 'utf8')).toBe(PRINT_CSS);
      expect(readFileSync(join(dir, 'print', 'assets', 'index-AbC123.css'), 'utf8')).toBe('.icon{}');
      expect(() => readFileSync(join(dir, 'print', 'stale.txt'))).toThrow();
      expect(readFileSync(join(dir, 'dist', 'index.html'), 'utf8')).not.toContain('print-copy');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('check-pdf.js lists the broken lines and exits 1 before the fix, prints nothing and exits 0 after', () => {
    const dir = project();
    try {
      const run = (input) => spawnSync(process.execPath, ['tools/check-pdf.js'], { cwd: dir, input, encoding: 'utf8' });
      const before = run(BEFORE);
      expect(before.status).toBe(1);
      const lines = BEFORE.split('\n');
      expect(before.stdout).toBe([5, 7, 8, 10].map((n) => `${n}:${lines[n - 1]}\n`).join(''));
      const after = run(AFTER);
      expect(after.status).toBe(0);
      expect(after.stdout).toBe('');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('downloads the practice answers, Tutorial 5\'s deploy scripts unchanged, and every file Build it names', () => {
    const build = step('build');
    const files = Object.fromEntries(build.downloads.map((d) => [d.label.replace(/^Download /, ''), d.content()]));
    expect(Object.keys(files).sort()).toEqual(Object.keys(FINAL).sort());
    expect(files['src/StatusIcon.jsx']).toBe(STATUS_ICON);
    expect(files['src/icons.css']).toBe(ICONS_CSS);
    expect(files['src/style.css']).toBe(STYLE_CSS);
    expect(files['src/App.jsx']).toBe(APP);
    expect(files['src/main.jsx']).toBe(MAIN);
    expect(files['tools/print-copy.css']).toBe(PRINT_CSS);
    expect(files['tools/leaks.js']).toBe(LEAKS);
    expect(files['tools/print-copy.js']).toBe(PRINT_COPY_JS);
    expect(files['tools/check-pdf.js']).toBe(CHECK_PDF_JS);
    for (const p of ['scripts/headers.js', 'scripts/deploy.js', 'scripts/main.js']) expect(files[p]).toBe(SHIP_IT[p]);
    for (const path of Object.keys(FINAL)) expect(build.body, path).toContain(`\`${path}\``);
    // Item 14 adds the comment: the download starts without it
    expect(PRINT_COPY_JS).not.toContain('// Adds print-copy.css to a copy of dist/.');
    expect(APP).toContain('<h1>Study plan</h1>');
  });
});

// ---------------------------------------------------------------------------
// The Build step and the workflow
// ---------------------------------------------------------------------------

describe('fix the pdf copy / the Build step\'s commands', () => {
  const build = step('build');
  const shellBoxes = [...build.body.matchAll(/```sh\n([\s\S]*?)```/g)].map((m) => m[1]);
  const has = (line) => shellBoxes.some((box) => box.split('\n').includes(line));

  it('runs the commands the outline lists, word for word', () => {
    for (const line of [
      'aws sso login',
      'export AWS_DEFAULT_REGION=us-east-1',
      'ACCOUNT=$(aws sts get-caller-identity --query Account --output text)',
      'BUCKET="study-plan-site-${ACCOUNT}"',
      'echo "$REGION $BUCKET"',
      'npm create vite@latest study-plan -- --template react',
      'npm install --save-dev @aws-sdk/client-s3 @aws-sdk/client-cloudfront',
      'npm pkg set scripts.print-copy="vite build && node tools/print-copy.js && vite preview --outDir print --port 4174 --strictPort"',
      "printf 'print\\n*.pdf\\npage-*.png\\n' >> .gitignore",
      'npx vite preview --port 4173 --strictPort',
      'aws s3 mb "s3://$BUCKET" --region "$REGION"',
      '  --query "DistributionList.Items[?starts_with(Origins.Items[0].DomainName, \'${BUCKET}.\')].Id" --output text)',
      'SITE="https://$(aws cloudfront get-distribution --id "$DIST_ID" --query Distribution.DomainName --output text)"',
      'git remote add origin https://github.com/YOUR-NAME/study-plan.git',
      'aws iam list-open-id-connect-providers',
      'REPO=YOUR-NAME/study-plan',
      'SUB=$(curl -s https://api.github.com/repos/$REPO | jq -r \'"repo:\\(.owner.login)@\\(.owner.id)/\\(.name)@\\(.id):ref:refs/heads/main"\')',
      '    "Principal": { "Federated": "arn:aws:iam::${ACCOUNT}:oidc-provider/token.actions.githubusercontent.com" },',
      '    { "Effect": "Allow", "Action": "s3:PutObject", "Resource": "arn:aws:s3:::${BUCKET}/*" },',
      '    { "Effect": "Allow", "Action": "cloudfront:CreateInvalidation", "Resource": "arn:aws:cloudfront::${ACCOUNT}:distribution/${DIST_ID}" }',
      'aws iam create-role --role-name github-deploy-study-plan-site --assume-role-policy-document file://trust.json > /dev/null',
      'aws iam put-role-policy --role-name github-deploy-study-plan-site --policy-name deploy-site --policy-document file://deploy-site.json',
      'ROLE_ARN="arn:aws:iam::${ACCOUNT}:role/github-deploy-study-plan-site"',
      'echo "$REGION $BUCKET $DIST_ID $ROLE_ARN"',
      'npm run print-copy',
      "pdftotext -layout study-plan.pdf - | grep -n 'Halfway'",
      "pdftotext -layout study-plan.pdf - | grep -c 'Halfway'",
      "pdftotext -layout study-plan.pdf - | grep -c -E 'radio_button_partial +Halfway'",
      "pdftotext -layout study-plan.pdf - | grep 'Halfway' | grep -v -E 'radio_button_partial +Halfway'",
      'pdftotext -layout study-plan.pdf - | node tools/check-pdf.js',
      'echo "exit $?"',
      'pdftoppm -png -r 100 study-plan.pdf page',
      'git fetch origin',
      'git worktree add ../study-plan-fix -b fix/print-icons origin/main',
      'git worktree list',
      'npm ci',
      'git commit -am "Print copy: skip icons in the Halfway rule"',
      'git push -u origin fix/print-icons',
      'curl -sI "$SITE/" | grep -i -e \'^etag\' -e \'^last-modified\'',
      'git worktree remove ../study-plan-fix',
      'git branch -d fix/print-icons',
      'git add .github/workflows/deploy.yml',
      'git commit -m "Publish site: skip tool-only pushes"',
      'git add tools/print-copy.js',
      'git commit -m "Print copy: say what it does"',
      'git commit -m "Heading: My study plan"',
      'aws iam delete-role-policy --role-name github-deploy-study-plan-site --policy-name deploy-site',
      'aws iam delete-role --role-name github-deploy-study-plan-site',
      'aws s3 rb "s3://$BUCKET" --force',
      'aws iam get-role --role-name github-deploy-study-plan-site',
      'aws cloudfront get-distribution --id "$DIST_ID"',
    ]) {
      expect(has(line), line).toBe(true);
    }
    expect(build.body).toContain(`\`\`\`css\n${FILTER} { font-family: Helvetica, Arial, sans-serif; }\n\`\`\``);
    expect(build.body).toContain(`\`\`\`yaml\n${PATHS_IGNORE}\n\`\`\``);
    expect(build.body).toContain('// Adds print-copy.css to a copy of dist/.');
  });

  it('never reuses Tutorial 5\'s names, and deletes only what it made', () => {
    for (const name of ['flashcards-site', 'github-deploy-flashcards-site', 'flashcards-spa-rewrite', '/flashcards.git']) expect(build.body).not.toContain(name);
    expect(build.body).not.toMatch(/delete-open-id-connect-provider/);
    expect(build.checklist.at(-1)).toBe('I deleted the deploy role, the distribution and the bucket, kept GitHub\'s identity provider, and disabled Publish site');
  });

  it('is zsh-safe: braces before a colon, no comment after a command', () => {
    for (const box of shellBoxes) {
      expect(box).not.toMatch(/\$[A-Za-z_]\w*:/);
      for (const line of box.split('\n')) expect(line, line).not.toMatch(/^[^#'"]*\S\s+#\s/);
    }
  });

  it('gives the deploy role only what the deploy script uses, and trusts one branch of one repository', () => {
    const body = build.body;
    const policy = body.slice(body.indexOf('cat > deploy-site.json <<EOF'), body.indexOf('EOF\naws iam create-role'));
    expect(policy.match(/"Action": "[^"]+"/g)).toEqual(['"Action": "s3:PutObject"', '"Action": "cloudfront:CreateInvalidation"']);
    expect(body).toContain('"token.actions.githubusercontent.com:sub": "$SUB"');
    expect(body).toContain('"token.actions.githubusercontent.com:aud": "sts.amazonaws.com"');
    expect(body).not.toMatch(/StringLike/);
  });

  it('downloads Publish site in two jobs, keeps GitHub\'s ${{ }} expressions, and leaves paths-ignore for item 14', () => {
    expect(WORKFLOW.startsWith('name: Publish site\n')).toBe(true);
    for (const name of ['DEPLOY_ROLE_ARN', 'AWS_REGION', 'SITE_BUCKET', 'DISTRIBUTION_ID']) expect(WORKFLOW).toContain(`\${{ vars.${name} }}`);
    expect(WORKFLOW).not.toMatch(/secrets\.|AWS_ACCESS_KEY_ID|VITE_/);
    expect(WORKFLOW).not.toContain('paths-ignore');
    expect(WORKFLOW).toContain('on:\n  push:\n    branches: [main]\n');
    const edited = swap(WORKFLOW, '    branches: [main]\n', `    branches: [main]\n${PATHS_IGNORE}\n`);
    expect(edited).toContain("on:\n  push:\n    branches: [main]\n    paths-ignore: ['tools/**']\n");
    const buildJob = WORKFLOW.slice(WORKFLOW.indexOf('  build:\n'), WORKFLOW.indexOf('  deploy:\n'));
    const deployJob = WORKFLOW.slice(WORKFLOW.indexOf('  deploy:\n'));
    expect(WORKFLOW.slice(0, WORKFLOW.indexOf('jobs:\n'))).toContain('permissions:\n  contents: read\n');
    expect(buildJob).not.toMatch(/id-token|configure-aws-credentials|scripts\/main\.js/);
    expect(deployJob).toContain('    permissions:\n      contents: read\n      id-token: write\n');
    expect(deployJob).toContain('      - run: npm ci --ignore-scripts\n');
    expect(deployJob).not.toMatch(/npm test|npm run build|- run: npm ci\n/);
  });

  it('dates the facts it quotes, and the cost line', () => {
    expect(build.body).toContain('**Cost,** read on 2026-12-16');
    expect(step('pdf-copy').body).toContain('on 2026-12-16');
  });
});
