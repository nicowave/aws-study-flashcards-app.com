// Tutorial 6 (paid): a one-page study plan whose status icons are drawn by an icon
// font. The site draws every icon; its PDF copy, made by a small print tool in the
// same repository, prints stray letters where the Halfway icons belong. The
// learner sees why (a ligature icon font, a fallback font, a 1em box), finds the
// CSS rule that caused it (specificity: `.plan .half` beats `.icon`), fixes the
// tool's rule with :not(), proves it in the PDF's own text with pdftotext and in
// its pages with pdftoppm, fixes the tool from a git worktree while an unfinished
// edit waits in the main folder, merges the fix and sees the merge redeploy the
// same files, then stops tool-only pushes from deploying with paths-ignore.
// Plan: docs/new-tutorials/react-06-fix-the-pdf-copy.md (owner's yes 2026-12-16).
//
// Stands alone: its own project, bucket, distribution, deploy role, repository and
// workflow. Tutorial 5's three deploy scripts are downloads, unchanged (FINAL).
// 06-fix-the-pdf-copy.test.js keeps the wrong answers that must fail, the
// other-style answers that must pass, runs the downloaded tools on real files,
// and pins the literal text of every Build-step command.
//
// The icon font: a three-icon subset of Material Symbols Outlined (Google, Apache
// License 2.0), made 2026-12-16 from google/material-design-icons at 10ecc147
// (variablefont/MaterialSymbolsOutlined[FILL,GRAD,opsz,wght].ttf), pinned with
// fontTools varLib.instancer at FILL=0 GRAD=0 opsz=24 wght=400, then cut with
// pyftsubset (fontTools 4.69.1): --text of the three names, --glyphs of the three
// icons, --no-layout-closure, --layout-features=rlig,liga, --flavor=woff2.
// 1,516 bytes. The font's ligatures are in its `rlig` feature (required ligatures).
//
// Facts, read or seen on 2026-12-16:
// - Seen with Google Chrome 159.0.8154.107 (headless --print-to-pdf, the same PDF
//   writer as Save as PDF) and Poppler 26.09.0, on this tutorial's own page and font
//   subset: pdftotext -layout prints a working icon as its whole name, and a broken,
//   clipped one as the letters that showed, run into the label ("radHalfway").
//   BEFORE / AFTER below are that capture, from a Vite build of the Build step's
//   downloads served by vite preview (print/ before the fix, then after it). On an
//   earlier test page whose legend had wider gaps, -layout padded the legend line
//   with spaces ("rad   Halfway", "radio_button_partial   Halfway"), so the checks
//   allow one or more spaces between an icon's name and its label (grep -E ' +').
//   pdftotext ends each page with a form feed.
//   pdftoppm -png -r 100 file.pdf page writes page-1.png for a one-page PDF.
// - Google's own stylesheet for Material Symbols Outlined (fonts.googleapis.com/css2,
//   fetched 2026-12-16): .material-symbols-outlined sets font-family, font-weight
//   normal, font-style normal, font-size 24px, line-height 1, letter-spacing normal,
//   text-transform none, display inline-block, white-space nowrap, word-wrap normal,
//   direction ltr, -webkit-font-feature-settings 'liga'.
// - git 2.54.0, tried 2026-12-16: `git worktree add ../x -b fix main`, `git worktree
//   list`, `git worktree remove` on a worktree holding only ignored files (works),
//   and checking out a branch already used by another worktree ("fatal: 'main' is
//   already used by worktree at ...").
// - Vite 5.4.21 (installed here): `vite preview` takes --port, --strictPort and --outDir.
// - Every source cited under a step (sources) was read on 2026-12-16.

import { FINAL as SHIP_IT } from './05-ship-it';

// ---------------------------------------------------------------------------
// The study plan page
// ---------------------------------------------------------------------------

export const FONT_WOFF2_BASE64 = 'd09GMgABAAAAAAXsAA0AAAAADBgAAAWWAAL6XgAAAAAAAAAAAAAAAAAAAAAAAAAAHIIaBmA/U1RBVHAAgRQRCAqKRIg/ATYCJAMsCywABCAFhHoHIBsEClGUUc4HQb4esMGYBnY3tBxhIctEY2jD5igWT5Rbrl92mwaN9egfixN595GbaSiOnIIIbWXV0syCNHAIJqY1MEW7zu7OwCESPULGsa/WdC+s/mUskGILhK184KMAKpW6qKbjO9W1gnj4537ed/6nUQIPfJ5WAqMqwaGkQYJU9D/AxcA0LKVvP1TWbwPjdGwn2mScQoSRnqj+DufXau7/rbWL9++g7yYeUTVES8T0d9C5wWxOG6ZeokYRy24dShN/nYc6q0Kk4LN7B0KAUU0TqtJjuAShN+lAQeDgp0FWajLXMiCAe06OKFCMjEYHaTU4wLbTlK1uW8lixEV5skRZ6aJ8cVlCmTL4rECcEtGMyOGKsUJZIjw040kMZBkCUX1jFxejZfHvL40rXQbL5RNKVDpRg4h55xUPW5BxcZJbshEX2HMzokXJMZEsN0nP5qQD3ypdJ6aVvjzCKTEGIAC917eASuoSIsYBWRzQjPqjy/8SAT07tSYSZLhwf0MKtZxhHpBGi8lSST0CVBgAhDyBEi15Gk3PbjeCWgMsBBpk0cTy6SWBImk0TyUTaCwYt3O8tPgD/1n/rxv/T/z/QbcrMTmou8Pf/D84b589dttlpx1/Gtye817sZvYi4PGF/AmByAZQB1SBrECVAQAHACgODRRNKEJqoII0Lq7oRTIyFo46afF4LWM8MI05kSAsZquZYtnOlPIPIEjqo2Ar3gsk370nwys+SuqDKX9H8v2MGfPlevrKFz8mlUJnmKGRiGtLQmY1mWNnmdkzNxsxYV2/gkXdjPsVrZnsc8Z4cjYzSV1cwuxAEE2qdzMiJQovte/Atw/Q4jMiNiWdQJjj096sCrV1jA6UFd/1JB0v9SlFltiFiN0RWsscXr7MVtlmM8tNZTWp/INIyrwGkoH4jcSBCDf0ikSY23hK+xUf7Ur4LiSX+GWjN69GVT9GpNFW+e9TldrlEpLORN9PhvaL5mSK+ofac6zhU3NDMUMOMbccHLT00wCeNfPzV7z8uF00tmtKfHCzGMh8cOPQoqLZuX9tJ348MehE8uJqRklOaQ57vW5fHKEvgPgbs1OTxRV3uxF6mOVZY2ExS5plq13O4Q4VW5d1I1YTj95iAMM6AvgXljtwq8O0zRGR2qaK0KdnNYxfn7mY5gh1bY6+7Nk6EhbnkuxUBU9QClIVvc/AprtIlbR84WhoMxFeRmvNZJ7Ggc9DT5eDfx18w/TCVm9Ut7mUna6sxgLmCe57/DXuk/X9uDdEBIpSY+xSFJ/SlrZ9yvzLdLqS0HY1oR3vfPwCOcpUE/7v2Lic00i2G0OVQsp6+NFYksgp/QI/CP6778vzQmH7Y+7nwKfnuSt/NzYdVfd6brha09RyWN3nufFqFYCANpnmYyUzBpbQzTZysg/tqE0cVdTRDqyhdlkCEJ7j+uJTM7rj4vb8pxcvGiZuSgiEFyfEvVSd4PHajHMTm/UJ+sY4wD0oqzHHJC21VkZUNm5mF+Zv59ZXhlVaJaWZpjYU9Ufrk/SAAMCK/yMB6jX+edcomxC2+z+m9C2A3z6lDQC/Nyrdj/ZM3wYiFADBTzTyS3S4m1sAFZzmkUE7gMU8VYQWZmCs9fxKMiZJE5AdU4gAELCRbw+apHFgIniyEk1MtFICm620YR5Wji5+rFwF0cIyokMMciIQi/VWgontVoq82GWl8eISGON712GJxSu6YrirHYvBdBDSRCNNtFBJTwxjwDQh/XazhrRKYmfYEDJEku2fuWaf853TPJcqrT/JgWaBSTJzDXVFyBg884GOPBRPjHZECzWwPxGT7OQ10FpLrbTV08RER0FvNVP1UzOptr69ai40s7U83c8iQwP8bEjfeJt1mGEdO1BRBrjBovha0XKj2dBeez7GJBjh0eQ1O7u4gXcCAA==';

export const ICONS_CSS = `/* Material Symbols Outlined, by Google: three icons only (check_circle,
   radio_button_partial, radio_button_unchecked), outlined, weight 400, 24px.
   Copyright 2026 Google LLC. Licensed under the Apache License, Version 2.0.
   You may obtain a copy of the License at https://www.apache.org/licenses/LICENSE-2.0
   Changed from the original: cut down to these three icons, as WOFF2.
   Source: https://github.com/google/material-design-icons */
@font-face {
  font-family: 'Material Symbols Outlined';
  font-style: normal;
  font-weight: 400;
  src: url(data:font/woff2;base64,${FONT_WOFF2_BASE64}) format('woff2');
}

/* As Google's own stylesheet sets an icon, plus a box one letter wide */
.icon {
  font-family: 'Material Symbols Outlined';
  font-weight: normal;
  font-style: normal;
  font-size: 24px;
  line-height: 1;
  letter-spacing: normal;
  text-transform: none;
  display: inline-block;
  white-space: nowrap;
  word-wrap: normal;
  direction: ltr;
  -webkit-font-feature-settings: 'liga';
  width: 1em;
  overflow: hidden;
}
`;

export const STYLE_CSS = `body { font-family: system-ui, sans-serif; margin: 1.5rem; color: #1d2430; }
table { border-collapse: collapse; }
th, td { text-align: left; padding: 6px 16px 6px 0; border-bottom: 1px solid #d0d4da; }
.icon { vertical-align: -6px; margin-right: 6px; }
.icon.done { color: #1a7f37; }
.icon.half { color: #9a6700; }
.icon.todo { color: #57606a; }
.legend > span { margin-right: 1.5em; }
`;

export const LABELS = { done: 'Done', half: 'Halfway', todo: 'Not started' };
export const WORDS = { done: 'check_circle', half: 'radio_button_partial', todo: 'radio_button_unchecked' };
export const PLAN = [
  { deck: 'Storage and data', status: 'done' },
  { deck: 'Compute and messaging', status: 'half' },
  { deck: 'Networking', status: 'half' },
  { deck: 'Security and identity', status: 'half' },
  { deck: 'Cost and billing', status: 'todo' },
];

export const APP = `import StatusIcon from './StatusIcon.jsx';

// A made-up study plan: five decks, and how far along each one is
const PLAN = [
${PLAN.map((p) => `  { deck: '${p.deck}', status: '${p.status}' },`).join('\n')}
];

const LABELS = { done: 'Done', half: 'Halfway', todo: 'Not started' };

export default function App() {
  return (
    <main>
      <h1>Study plan</h1>
      <div className="plan">
        <table>
          <thead>
            <tr><th>Deck</th><th>Status</th></tr>
          </thead>
          <tbody>
            {PLAN.map(({ deck, status }) => (
              <tr key={deck}>
                <td>{deck}</td>
                <td className={status}><StatusIcon status={status} /> {LABELS[status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="legend">
          {Object.entries(LABELS).map(([status, label]) => (
            <span key={status} className={status}><StatusIcon status={status} /> {label}</span>
          ))}
        </p>
      </div>
    </main>
  );
}
`;

export const STATUS_ICON_STARTER = `// The icon for one status: done, half or todo.
// TODO: a <span> with the classes icon and the status, aria-hidden="true",
// holding the icon's word: check_circle, radio_button_partial or radio_button_unchecked.
export default function StatusIcon({ status }) {
  return null;
}
`;

export const STATUS_ICON = `// The icon for one status: done, half or todo.
const WORDS = { done: 'check_circle', half: 'radio_button_partial', todo: 'radio_button_unchecked' };

// The icon font draws the word as one picture. aria-hidden: the label beside it says it in words.
export default function StatusIcon({ status }) {
  return <span className={'icon ' + status} aria-hidden="true">{WORDS[status]}</span>;
}
`;

const MAIN_HEAD = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './icons.css';
import './style.css';
`;
const MAIN_TAIL = `
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;
export const MAIN = `${MAIN_HEAD}${MAIN_TAIL}`;
export const MAIN_PRINT = `${MAIN_HEAD}// This practice preview only: the site itself never loads print-copy.css.
// tools/print-copy.js adds it to a copy of the build, for the PDF.
import './print-copy.css';
${MAIN_TAIL}`;

export const HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Study plan</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
`;

export const PRINT_CSS = `/* The PDF copy's own styles: tools/print-copy.js adds this file to a copy of the build. */
body { font-family: Georgia, serif; }

/* Plain, even letters for the Halfway labels */
.plan .half { font-family: Helvetica, Arial, sans-serif; }

@page { margin: 2cm; }
`;

export const FILTER = '.plan .half:not(.icon, [class*="material-symbols"], [class*="material-icons"])';
export const PRINT_CSS_FIXED = PRINT_CSS.replace('.plan .half {', `${FILTER} {`);

const pageFiles = (first, statusIcon, main) => [
  ...(first ? [first] : []),
  { path: 'StatusIcon.jsx', starter: statusIcon },
  { path: 'App.jsx', starter: APP },
  { path: 'icons.css', starter: ICONS_CSS },
  { path: 'style.css', starter: STYLE_CSS },
  { path: 'main.jsx', starter: main },
  { path: 'index.html', starter: HTML },
];

// ---------------------------------------------------------------------------
// Step 2: the status icons
// ---------------------------------------------------------------------------

export const PROBE_ICONS = `const look = (el) => {
  const icons = [...el.querySelectorAll('.icon')];
  const icon = icons[0];
  return {
    cls: el.className,
    count: icons.length,
    iconTag: icon ? icon.tagName.toLowerCase() : null,
    iconCls: icon ? String(icon.className).split(/\\s+/).filter(Boolean) : [],
    word: icon ? icon.textContent : null,
    hidden: icon ? icon.getAttribute('aria-hidden') : null,
    first: icon ? el.firstElementChild === icon : false,
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
  };
};
return {
  cells: practice.all('.plan td.done, .plan td.half, .plan td.todo').map(look),
  legend: practice.all('.plan .legend > span').map(look),
};`;

const pageProblem = (result) => {
  if (!result.loaded) return 'The page didn\'t load. Look at the first error in the console under the preview.';
  if (result.errors.length) return `The page has an error: ${result.errors[0].text}`;
  return null;
};
const unread = (probe, probeError) => (probeError || !probe ? `The check couldn't read the page (${probeError || 'no answer'}). Run the page and try again.` : null);

const STATUS_OF = (cls) => ['done', 'half', 'todo'].find((s) => String(cls).split(/\s+/).includes(s));

const checkIcons = ({ result, probe, probeError }) => {
  const err = pageProblem(result) || unread(probe, probeError);
  if (err) return err;
  const all = [...probe.cells.map((x) => ['table', x]), ...probe.legend.map((x) => ['legend', x])];
  if (probe.cells.length !== PLAN.length || probe.legend.length !== 3) {
    return `The check expected ${PLAN.length} status cells and 3 legend entries, and found ${probe.cells.length} and ${probe.legend.length}. Change only StatusIcon.jsx: App.jsx is given.`;
  }
  if (all.every(([, x]) => x.count === 0)) {
    return 'No status cell has an icon yet: StatusIcon returns nothing. Return a <span className={\'icon \' + status}> holding the icon\'s word.';
  }
  for (const [where, x] of all) {
    const status = STATUS_OF(x.cls);
    const label = LABELS[status];
    const place = where === 'table' ? `A ${label} cell in the table` : `The ${label} entry in the legend`;
    if (x.count !== 1) return `${place} holds ${x.count} elements with the class icon. StatusIcon should render exactly one <span className="icon ...">.`;
    if (x.iconTag !== 'span') return `${place} has its icon in a <${x.iconTag}>. Use a <span>: an icon sits inside a line of text.`;
    if (!x.iconCls.includes(status)) return `${place}: its icon has the classes "${x.iconCls.join(' ')}". Give it the status's class too: className={'icon ' + status}, so a ${label} icon is "icon ${status}".`;
    if (x.word !== WORDS[status]) return `${place}: its icon holds "${x.word}", and the icon font draws a ${label} icon from the word ${WORDS[status]}. The word is what picks the picture.`;
    if (x.hidden !== 'true') return `${place}: its icon has no aria-hidden="true", so a screen reader reads "${WORDS[status].replace(/_/g, ' ')}" aloud, then the label. Hide the icon: the label beside it already says it in words.`;
    if (!x.first || x.text !== `${WORDS[status]} ${label}`) return `${place} reads "${x.text}": it should be the icon, then the label. App.jsx puts the label after <StatusIcon />: StatusIcon renders only the icon.`;
  }
  return true;
};

// ---------------------------------------------------------------------------
// Step 4: the print rule
// ---------------------------------------------------------------------------

export const PROBE_PRINT = `const plan = practice.$('.plan');
if (!plan) return { noPlan: true };
const tests = ['material-symbols-outlined half', 'material-icons half'].map((cls) => {
  const el = document.createElement('span');
  el.className = cls;
  el.textContent = 'radio_button_partial';
  plan.appendChild(el);
  return el;
});
const targets = {
  labels: [...practice.all('.plan td.half'), ...practice.all('.plan .legend > span.half:not(.icon)')],
  icons: practice.all('.plan .icon'),
  tests,
};
const rules = [];
const walk = (list) => {
  for (const r of list) {
    if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; }
    if (!r.selectorText || !r.style || !/helvetica/i.test(r.style.fontFamily || '')) continue;
    const one = { selector: r.selectorText };
    try {
      for (const [k, els] of Object.entries(targets)) one[k] = els.map((el) => el.matches(r.selectorText));
    } catch (e) { one.error = e.message; }
    rules.push(one);
  }
};
for (const sheet of document.styleSheets) {
  let list = null;
  try { list = sheet.cssRules; } catch (e) { list = null; }
  if (list) walk(list);
}
for (const el of tests) el.remove();
return { rules, counts: Object.fromEntries(Object.entries(targets).map(([k, v]) => [k, v.length])) };`;

const same = (a, b) => String(a ?? '').replace(/\r\n/g, '\n').trim() === String(b ?? '').replace(/\r\n/g, '\n').trim();

const checkPrint = ({ result, probe, probeError, files }) => {
  for (const [path, want] of [['icons.css', ICONS_CSS], ['style.css', STYLE_CSS], ['StatusIcon.jsx', STATUS_ICON], ['App.jsx', APP]]) {
    if (files && files[path] !== undefined && !same(files[path], want)) {
      return `${path} has changed. The page is right: it is the site visitors see, and it draws every icon. The PDF copy breaks because of the print tool's own rule, so change only print-copy.css ("Start over" brings the other files back).`;
    }
  }
  const err = pageProblem(result) || unread(probe, probeError);
  if (err) return err;
  if (probe.noPlan) return 'The page has no .plan box. Change only print-copy.css.';
  const { rules, counts } = probe;
  if (counts.labels !== 4 || counts.icons !== 8) return `The check expected 4 Halfway labels and 8 icons, and found ${counts.labels} and ${counts.icons}. Change only print-copy.css.`;
  const broken = rules.find((r) => r.error);
  if (broken) return `The selector ${broken.selector} can't be read (${broken.error}).`;
  if (!rules.length) return 'No rule in print-copy.css gives the Halfway labels Helvetica any more. Keep the rule, and keep it from reaching the icons: add a :not() filter to its selector.';
  const iconHit = rules.find((r) => r.icons.some(Boolean));
  if (iconHit) {
    return `${iconHit.selector} still reaches the icons: <span class="icon half"> has the class half and sits inside .plan, and two classes beat one, so Helvetica wins over the .icon rule and the PDF prints letters. Keep the selector, and leave icons out: add :not(.icon, ...).`;
  }
  const testHit = rules.find((r) => r.tests.some(Boolean));
  if (testHit) {
    const which = ['<span class="material-symbols-outlined half">', '<span class="material-icons half">'][testHit.tests.findIndex(Boolean)];
    return `${testHit.selector} skips .icon, but would still reach ${which}, an icon written the way Google's own stylesheet names it. The tool's rule should skip any element whose class contains material-symbols or material-icons too: [class*="material-symbols"], [class*="material-icons"].`;
  }
  const missed = [0, 1, 2, 3].filter((i) => !rules.some((r) => r.labels[i]));
  if (missed.length) {
    const what = missed.map((i) => (i < 3 ? 'a Halfway label in the table' : 'the Halfway label in the legend'));
    return `No rule gives Helvetica to ${[...new Set(what)].join(' and ')}. The rule must still reach every Halfway label: <td class="half"> in the table and <span class="half"> in the legend. Keep .plan .half, and filter out the icons with :not().`;
  }
  return true;
};

// ---------------------------------------------------------------------------
// Step 6: the broken icons in the PDF's text
// ---------------------------------------------------------------------------

// pdftotext -layout of the PDF copy, captured 2026-12-16 from Google Chrome 159
// (Save as PDF's writer) with this tutorial's page and font subset, before and after the fix.
export const BEFORE = "Study plan\nDeck                           Status\n\nStorage and data      check_circle Done\nCompute and messaging radHalfway\n\nNetworking                     radHalfway\nSecurity and identity          radHalfway\nCost and billing               radio_button_unchecked Not started\ncheck_circle Done radHalfway         radio_button_unchecked Not started\n\f";
export const AFTER = "Study plan\nDeck                                             Status\n\nStorage and data                                 check_circle Done\nCompute and messaging                            radio_button_partial Halfway\nNetworking                                       radio_button_partial Halfway\nSecurity and identity                            radio_button_partial Halfway\nCost and billing                                 radio_button_unchecked Not started\ncheck_circle Done radio_button_partial Halfway         radio_button_unchecked Not started\n\f";

export const ICONS = { Done: 'check_circle', Halfway: 'radio_button_partial', 'Not started': 'radio_button_unchecked' };

const asTemplate = (text) => `\`${text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\f/g, '\\f')}\``;

export const TEXTS_JS = `// What pdftotext -layout printed for the study plan's PDF copy, saved with
// Google Chrome's Save as PDF: BEFORE the fix, then AFTER it.
// \\f is a form feed: pdftotext ends each page with one.
export const BEFORE = ${asTemplate(BEFORE)};

export const AFTER = ${asTemplate(AFTER)};
`;

export const LEAKS_STARTER = `// The icon whose whole name a working PDF prints right before each status label.
export const ICONS = { Done: 'check_circle', Halfway: 'radio_button_partial', 'Not started': 'radio_button_unchecked' };

// findLeaks(text): one { line, text } for every line of pdftotext's text where a
// status label appears more often than its icon's whole name, then spaces, then the
// label. Lines count from 1, as grep -n counts them.
export function findLeaks(text) {
  return [];
}
`;

export const LEAKS = `// The icon whose whole name a working PDF prints right before each status label.
export const ICONS = { Done: 'check_circle', Halfway: 'radio_button_partial', 'Not started': 'radio_button_unchecked' };

// How many times a pattern appears in a line
const count = (line, pattern) => line.split(pattern).length - 1;

// findLeaks(text): one { line, text } for every line of pdftotext's text where a
// status label appears more often than its icon's whole name, then spaces, then the
// label. Lines count from 1, as grep -n counts them.
export function findLeaks(text) {
  const leaks = [];
  text.split('\\n').forEach((line, i) => {
    const broken = Object.entries(ICONS).some(([label, icon]) => {
      const whole = new RegExp(icon + ' +' + label, 'g');
      return count(line, label) > (line.match(whole) || []).length;
    });
    if (broken) leaks.push({ line: i + 1, text: line });
  });
  return leaks;
}
`;

export const RUN_JS = `import { findLeaks } from './leaks.js';
import { BEFORE, AFTER } from './texts.js';

// So the check reaches findLeaks whichever file you run
export { findLeaks, ICONS } from './leaks.js';

console.log('Before the fix:', findLeaks(BEFORE));
console.log('After the fix:', findLeaks(AFTER));
`;

export const LEAK_CASES = {
  before: { text: BEFORE, lines: [5, 7, 8, 10] },
  after: { text: AFTER, lines: [] },
  spaced: {
    text: 'Study plan\nDeck                  Status\nNetworking            rad Halfway\nStorage and data      check_circle Done\n\f',
    lines: [3],
  },
  otherLabels: {
    text: 'Storage and data      cheDone\nCost and billing      radNot started\nNetworking            radio_button_partial Halfway\n\f',
    lines: [1, 2],
  },
  legendMiddle: {
    text: 'check_circle   Done   radHalfway   radio_button_unchecked   Not started\ncheck_circle   Done   radio_button_partial   Halfway   radio_button_unchecked   Not started\n\f',
    lines: [1],
  },
  pageBreak: {
    text: 'Study plan\nDeck                  Status\nCompute and messaging radio_button_partial Halfway\n\fNetworking            radHalfway\nCost and billing      radio_button_unchecked Not started\n\f',
    lines: [4],
  },
};

export const PROBE_LEAKS = `const find = mod.findLeaks;
if (typeof find !== 'function') return { missing: true };
const cases = ${JSON.stringify(Object.fromEntries(Object.entries(LEAK_CASES).map(([k, v]) => [k, v.text])))};
const out = {};
for (const [name, text] of Object.entries(cases)) {
  try {
    const got = find(text);
    out[name] = Array.isArray(got) ? got.map((x) => ({ line: x && x.line, text: x && typeof x.text === 'string' ? x.text : null })) : { notList: typeof got };
  } catch (e) { out[name] = { error: e.name + ': ' + e.message }; }
}
return out;`;

const LINES_OF = (text) => text.split('\n');
const plainLine = (s) => String(s).replace(/\f/g, '').trim();

const checkLeaks = ({ result, probe, probeError }) => {
  if (result && result.error) return `The file stopped with ${result.error.type}: ${result.error.message}`;
  if (probeError || !probe) return null;
  if (probe.missing) return 'leaks.js must export findLeaks(text). "Start over" brings the starter back.';
  for (const [name, got] of Object.entries(probe)) {
    if (got.error) return `findLeaks threw ${got.error} on the ${name === 'before' ? 'BEFORE' : name === 'after' ? 'AFTER' : 'check\'s own'} text.`;
    if (got.notList) return `findLeaks should return a list of { line, text }, and returned ${got.notList}.`;
  }
  const lines = (name) => probe[name].map((x) => x.line);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (eq(lines('before'), []) && eq(lines('after'), [])) {
    return 'findLeaks found nothing in BEFORE, whose PDF printed letters where four Halfway icons belong (run run.js to see both texts\' answers).';
  }
  if (eq(lines('before'), LEAK_CASES.before.lines.map((n) => n - 1))) {
    return `findLeaks returned lines ${lines('before').join(', ')}: one less than grep -n. Count lines from 1: the first line is line 1, so a line's number is its index + 1.`;
  }
  if (lines('after').length) {
    return `On AFTER, where every icon worked, findLeaks flagged line${lines('after').length > 1 ? 's' : ''} ${lines('after').join(', ')}: "${plainLine(probe.after[0].text)}". A word right before a label is no sign of trouble: Chrome prints every working icon as its whole name. A line is broken only when a label appears more often than its icon's whole name, then spaces, then the label.`;
  }
  for (const [name, { text, lines: want }] of Object.entries(LEAK_CASES)) {
    const got = lines(name);
    if (eq(got, want)) continue;
    const missing = want.filter((n) => !got.includes(n));
    const extra = got.filter((n) => !want.includes(n));
    const show = (n) => `line ${n}, "${plainLine(LINES_OF(text)[n - 1])}"`;
    if (missing.length) {
      const why = {
        before: ' Every line with the label counts, the legend\'s too, wherever it sits on the line.',
        spaced: ' A broken icon can be followed by a space: look for a label without its icon\'s whole name before it, not for one exact pattern.',
        otherLabels: ' Every label can break, not only Halfway: check Done and Not started too, each against its own icon.',
        legendMiddle: ' A line can hold several labels: one working icon on the line does not make the others right.',
        pageBreak: ' pdftotext starts each new page with a form feed (\\f) at the front of its first line: split the text on \\n, and the line still counts.',
      }[name] || '';
      return `findLeaks missed ${missing.map(show).join(' and ')}.${why}`;
    }
    if (extra.length) return `findLeaks flagged ${extra.map(show).join(' and ')}, where every icon has its whole name before its label.`;
    return `findLeaks returned the same line more than once (${got.join(', ')}): a line with several broken icons is one entry.`;
  }
  for (const [name, { text }] of Object.entries(LEAK_CASES)) {
    for (const x of probe[name]) {
      if (x.text === null || plainLine(x.text) !== plainLine(LINES_OF(text)[x.line - 1])) {
        return `For line ${x.line}, text should be the line itself, as grep prints it ("${plainLine(LINES_OF(text)[x.line - 1])}"), and findLeaks gave ${JSON.stringify(x.text)}.`;
      }
    }
  }
  return true;
};

// ---------------------------------------------------------------------------
// Downloads for the Build step
// ---------------------------------------------------------------------------

export const PRINT_COPY_JS = `import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

// print/ is a copy of dist/, the finished site, with the print styles added
rmSync('print', { recursive: true, force: true });
cpSync('dist', 'print', { recursive: true });
cpSync('tools/print-copy.css', 'print/print-copy.css');

const page = readFileSync('print/index.html', 'utf8');
if (!page.includes('</head>')) throw new Error('print/index.html has no </head>: run vite build first');
// Last in <head>, so its rules come after the site's own and win ties
writeFileSync('print/index.html', page.replace('</head>', '  <link rel="stylesheet" href="/print-copy.css">\\n</head>'));
console.log('print/ is ready: the build, with tools/print-copy.css added.');
`;

export const CHECK_PDF_JS = `// pdftotext -layout study-plan.pdf - | node tools/check-pdf.js
// Prints each line where a status icon broke, with its number, as grep -n does,
// and exits 1 when there is one, 0 when there is none.
import { readFileSync } from 'node:fs';
import { findLeaks } from './leaks.js';

const text = readFileSync(0, 'utf8');
const leaks = findLeaks(text);
for (const { line, text: shown } of leaks) console.log(\`\${line}:\${shown}\`);
process.exitCode = leaks.length ? 1 : 0;
`;

export const WORKFLOW = `name: Publish site

on:
  push:
    branches: [main]

# Every job: read the repository, nothing else
permissions:
  contents: read

# One deploy at a time; a newer push waits for the one running
concurrency:
  group: publish-site
  cancel-in-progress: false

jobs:
  # Installs packages, runs tests, builds: third-party code runs here, so this job can't sign in to AWS
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm test --if-present
      - run: npm run build
      - uses: actions/upload-artifact@v7
        with:
          name: dist
          path: dist/
          retention-days: 1

  # Signs in to AWS and uploads what the build job made; runs no install scripts, tests or build
  deploy:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci --ignore-scripts
      - uses: actions/download-artifact@v8
        with:
          name: dist
          path: dist
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: \${{ vars.DEPLOY_ROLE_ARN }}
          aws-region: \${{ vars.AWS_REGION }}
      - run: node scripts/main.js
        env:
          BUCKET: \${{ vars.SITE_BUCKET }}
          DISTRIBUTION_ID: \${{ vars.DISTRIBUTION_ID }}
`;

export const PATHS_IGNORE = "    paths-ignore: ['tools/**']";

export const FINAL = {
  'src/App.jsx': APP,
  'src/main.jsx': MAIN,
  'src/StatusIcon.jsx': STATUS_ICON,
  'src/icons.css': ICONS_CSS,
  'src/style.css': STYLE_CSS,
  'tools/print-copy.js': PRINT_COPY_JS,
  'tools/print-copy.css': PRINT_CSS,
  'tools/leaks.js': LEAKS,
  'tools/check-pdf.js': CHECK_PDF_JS,
  'scripts/headers.js': SHIP_IT['scripts/headers.js'],
  'scripts/deploy.js': SHIP_IT['scripts/deploy.js'],
  'scripts/main.js': SHIP_IT['scripts/main.js'],
  '.github/workflows/deploy.yml': WORKFLOW,
};

const download = (path) => ({ label: `Download ${path}`, filename: path.split('/').pop(), content: () => FINAL[path] });

// ---------------------------------------------------------------------------
// Sources, each read on 2026-12-16
// ---------------------------------------------------------------------------

const READ = '2026-12-16';
const SRC = {
  symbols: { title: 'Google Fonts: Material Symbols guide', url: 'https://developers.google.com/fonts/docs/material_symbols', checked: READ },
  iconsLicense: { title: 'google/material-design-icons: README, License', url: 'https://github.com/google/material-design-icons', checked: READ },
  ariaHidden: { title: 'MDN: aria-hidden', url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-hidden', checked: READ },
  specificity: { title: 'MDN: Specificity', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity', checked: READ },
  not: { title: 'MDN: :not()', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/:not', checked: READ },
  attr: { title: 'MDN: Attribute selectors', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Attribute_selectors', checked: READ },
  pdftotext: { title: 'pdftotext(1) manual page (Poppler)', url: 'https://manpages.debian.org/unstable/poppler-utils/pdftotext.1.en.html', checked: READ },
  pdftoppm: { title: 'pdftoppm(1) manual page (Poppler)', url: 'https://manpages.debian.org/unstable/poppler-utils/pdftoppm.1.en.html', checked: READ },
  worktree: { title: 'Git documentation: git-worktree', url: 'https://git-scm.com/docs/git-worktree', checked: READ },
  pathsIgnore: { title: 'GitHub Docs: Workflow syntax for GitHub Actions (on.push paths-ignore)', url: 'https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax', checked: READ },
  etag: { title: 'Amazon S3 API Reference: Object (ETag)', url: 'https://docs.aws.amazon.com/AmazonS3/latest/API/API_Object.html', checked: READ },
  oidc: { title: 'IAM API Reference: CreateOpenIDConnectProvider', url: 'https://docs.aws.amazon.com/IAM/latest/APIReference/API_CreateOpenIDConnectProvider.html', checked: READ },
  worktreeSource: { title: 'git source: builtin/worktree.c (what remove counts as unclean)', url: 'https://github.com/git/git/blob/master/builtin/worktree.c', checked: READ },
  invalidationCost: { title: 'CloudFront: Pay for file invalidation', url: 'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/PayingForInvalidation.html', checked: READ },
  npmPkg: { title: 'npm Docs: npm pkg', url: 'https://docs.npmjs.com/cli/v11/commands/npm-pkg', checked: READ },
  viteStart: { title: 'Vite: Getting Started (create-vite templates)', url: 'https://vite.dev/guide/', checked: READ },
  mergePr: { title: 'GitHub Docs: Merging a pull request', url: 'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/merging-a-pull-request', checked: READ },
  poppler: { title: 'Homebrew: poppler', url: 'https://formulae.brew.sh/formula/poppler', checked: READ },
  popplerUtils: { title: 'Debian: poppler-utils', url: 'https://packages.debian.org/stable/poppler-utils', checked: READ },
  cfStart: { title: 'CloudFront: Get started with a standard distribution', url: 'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/GettingStarted.SimpleDistribution.html', checked: READ },
  cfPricing: { title: 'Amazon CloudFront pay-as-you-go pricing', url: 'https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/', checked: READ },
  viteCli: { title: 'Vite: Command Line Interface', url: 'https://vite.dev/guide/cli', checked: READ },
  disableWorkflow: { title: 'GitHub Docs: Disabling and enabling a workflow', url: 'https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows', checked: READ },
};

// ---------------------------------------------------------------------------
// The tutorial
// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'fix-the-pdf-copy',
  number: 6,
  title: 'Fix the PDF copy, and ship the fix',
  situation: 'Your study plan page looks right on the site. Its PDF copy, made by a small tool in the same repository, shows stray letters where some status icons should be. You find out why, prove it in the PDF itself, fix the tool without touching your unfinished work, and see what merging the fix does to the live site.',
  level: 'Intermediate',
  hours: 4,
  free: false,
  skills: ['icon fonts', 'ligatures', 'CSS specificity', ':not()', 'attribute selectors', 'pdftotext', 'pdftoppm', 'git worktree', 'paths-ignore'],
  aws: ['Amazon S3', 'Amazon CloudFront', 'origin access control', 'GitHub Actions with OIDC'],
  overview: 'You\'ll draw status icons with an icon font, see why a font that isn\'t applied prints letters instead of pictures, work out which of two CSS rules wins and fix the losing side with `:not()`, check a PDF copy in its own text with `pdftotext` and in its pages with `pdftoppm`, then fix a print tool from a git worktree, merge it, see what the merge redeploys, and stop tool-only pushes from deploying.',
  steps: [
    {
      id: 'icon-fonts',
      kind: 'read',
      title: 'Icons drawn by a font',
      minutes: 8,
      sources: [SRC.symbols, SRC.iconsLicense, SRC.ariaHidden],
      body: `Many sites draw their icons with a **font**, not with one image file per icon. When that font isn't applied, the icon doesn't vanish: its name shows up as text, often cut off, like "rad" where a half-filled circle belongs. That odd text tells you exactly what broke.

### Words

- **Icon font**: a font whose letters and words are drawn as small pictures. The example here is **Material Symbols**, made by Google and available under the Apache License 2.0.
- **Ligature**: a rule inside a font that swaps a run of letters for one drawing. Ordinary fonts join "fi" this way. An icon font turns a whole word, such as \`radio_button_partial\`, into one icon.
- **font-family**: the CSS property that chooses which font draws the text.
- **Fallback font**: the font the browser uses when the one asked for isn't applied, such as Helvetica.
- **\`overflow: hidden\`**: cuts off anything wider than its box.
- **\`@font-face\`**: the CSS rule that names a font and says where its file is.

### The course's icons.css

Every step of this tutorial, and your project in Build it, uses the same \`icons.css\`. It has an \`@font-face\` for a three-icon cut of Material Symbols Outlined (\`check_circle\`, \`radio_button_partial\` and \`radio_button_unchecked\`), kept as text inside the file (a *data URL*), with the licence named at its top. And it has the class \`.icon\`:

\`\`\`css
.icon {
  font-family: 'Material Symbols Outlined';
  display: inline-block;
  white-space: nowrap;
  /* ...the other lines of Google's own stylesheet... */
  width: 1em;
  overflow: hidden;
}
\`\`\`

The first lines are what Google's own stylesheet sets on an icon. The last two are this site's: they keep each icon one letter wide.

So \`<span class="icon">radio_button_partial</span>\` draws a half-filled circle. Take the font away and a fallback prints the letters \`radio_button_partial\`, and the 1em box keeps only the first few: "rad".

**Analogy:** a stamp with a code word on its handle. On the right stamp pad, the word prints a picture. Typed on a typewriter, it prints the letters.

### The word is real text

The word stays in the page as text, so a screen reader would read "radio button partial" aloud. Put \`aria-hidden="true"\` on the icon to hide it from screen readers, and write what it means as a plain label beside it: **Halfway**.

\`\`\`html
<td class="half"><span class="icon half" aria-hidden="true">radio_button_partial</span> Halfway</td>
\`\`\`

The next step builds exactly that, as a component.`,
    },
    {
      id: 'status-icons',
      kind: 'try',
      runtime: 'react',
      title: 'The status icons',
      minutes: 15,
      body: 'The study plan: `App.jsx` shows five made-up decks in a table inside a `.plan` box. Each status cell is `<td className={status}>` with `<StatusIcon status={status} />` and the label, and under the table, in the same box, a legend shows each icon with its label in a `<span className={status}>`. The status classes are short on purpose: `done`, `half` and `todo`, with the labels Done, Halfway and Not started. `icons.css` is the course\'s, with the font inside. Right now `StatusIcon` draws nothing.',
      task: `In \`StatusIcon.jsx\`, \`StatusIcon({ status })\` renders \`<span className={'icon ' + status} aria-hidden="true">\` holding the icon's word:
- \`check_circle\` for \`done\`
- \`radio_button_partial\` for \`half\`
- \`radio_button_unchecked\` for \`todo\``,
      hint: 'An object from status to word: `const WORDS = { done: \'check_circle\', half: \'radio_button_partial\', todo: \'radio_button_unchecked\' };`, then `return <span className={\'icon \' + status} aria-hidden="true">{WORDS[status]}</span>;`',
      solution: { 'StatusIcon.jsx': STATUS_ICON },
      files: pageFiles(null, STATUS_ICON_STARTER, MAIN),
      scenario: {},
      probe: PROBE_ICONS,
      check: checkIcons,
      success: 'Every status has its icon, hidden from screen readers, with its label in words beside it. Notice a Halfway cell\'s text, as the page holds it: "radio_button_partial Halfway". The PDF\'s text shows the same for a working icon, as you\'ll see in a later step.',
    },
    {
      id: 'which-rule-wins',
      kind: 'read',
      title: 'Two rules, one element: which one wins',
      minutes: 8,
      sources: [SRC.specificity, SRC.not, SRC.attr],
      body: `CSS rules written in different places can land on the same element without anyone planning it. The browser then picks one by fixed rules, not by what anyone meant.

### Words

- **Class**: a label on an element, such as \`class="icon half"\`. One element can carry several.
- **Selector**: the part of a rule that says which elements it applies to, such as \`.plan .half\`.
- **Specificity**: CSS's priority score for a selector, counted in three columns: IDs first, then classes (attribute selectors and pseudo-classes count here too), then element names. Compare the first column; only on a tie look at the next.

| Selector | IDs | Classes | Elements |
|---|---|---|---|
| \`.icon\` | 0 | 1 | 0 |
| \`.plan .half\` | 0 | 2 | 0 |

\`.plan .half\` has two in the class column and \`.icon\` has one, so **\`.plan .half\` wins**.

- **Later wins ties**: when two selectors score the same, the rule written later wins. The order of the classes inside \`class="..."\` doesn't count. (Inline styles and \`!important\` are separate cases, and neither is needed here.)
- **Inherited values lose**: a rule that names the element itself always beats a value it only inherits from its parent, however specific the parent's rule. That is why \`body { font-family: Georgia, serif }\` never touches the icons: \`.icon\` names them.
- **\`:not()\`**: a filter meaning "everything this matches, except these", such as \`.half:not(.icon)\`. It takes a list, \`:not(.icon, .badge)\`, and scores as the most specific item in its list.
- **\`[class*="material-symbols"]\`**: matches any element whose class attribute *contains* that text, such as \`material-symbols-outlined\`, the class Google's own stylesheet uses. \`[class*="material-icons"]\` does the same for the older \`material-icons\`.

### A made-up example

A developer's study plan page gave its icons the class \`icon\`, and its plan table used the short class \`half\`, for "halfway", on both the label and the icon: \`<span class="icon half">\`. A print tool added this, for the labels:

\`\`\`css
.plan .half { font-family: Helvetica, Arial, sans-serif; }
\`\`\`

Two classes beat one, so Helvetica won on the icon too, and the PDF copy printed letters of its name. The developer changed the tool, not the page: the page was right, and the tool's broad rule grabbed something it never meant to.

\`\`\`css
${FILTER} { font-family: Helvetica, Arial, sans-serif; }
\`\`\`

The labels keep Helvetica. The icons match the rule no more, so they get their font from the page's own \`.icon\` rule again.

**Analogy:** two notes on a desk, "everyone in room 2 wears blue" and "Pat wears red". Pat sits in room 2. Here a note that names the room *and* the desk outranks one that names only the person, so Pat ends up in blue. The fix adds "except Pat" to the room note.

### See it in the browser

In the browser's developer tools, select an element: the **Styles** panel lists every rule that reached it, and shows each declaration that lost with its line crossed out.`,
    },
    {
      id: 'print-rule',
      kind: 'try',
      runtime: 'react',
      title: 'Make the print copy skip the icons',
      minutes: 15,
      body: 'The page from the last step, with your `StatusIcon`, plus `print-copy.css`, the print tool\'s styles. Here `main.jsx` also imports `print-copy.css`, so this preview **is** the PDF copy, as `tools/print-copy.js` will make it in Build it. The site itself never loads that file. Look at the preview: letters where the Halfway icons belong.',
      task: `Change only \`print-copy.css\`, so its Helvetica rule:
- still reaches every Halfway label, in the table and in the legend;
- skips every icon: \`.icon\`, and any element whose class contains \`material-symbols\` or \`material-icons\`.`,
      hint: `Keep \`.plan .half\`, and add a filter to it: \`${FILTER}\`.`,
      solution: { 'print-copy.css': PRINT_CSS_FIXED },
      files: pageFiles({ path: 'print-copy.css', starter: PRINT_CSS }, STATUS_ICON, MAIN_PRINT),
      scenario: {},
      probe: PROBE_PRINT,
      check: checkPrint,
      success: 'The labels keep their plain letters, and every icon gets its font again: the print copy now draws what the site draws. The rule also skips icons named the way Google\'s own stylesheet names them, so it stays right if the page ever changes how it marks its icons.',
    },
    {
      id: 'pdf-copy',
      kind: 'read',
      title: 'The screen copy and the PDF copy',
      minutes: 8,
      sources: [SRC.pdftotext, SRC.pdftoppm, SRC.poppler, SRC.popplerUtils],
      body: `A page can look perfect in the browser and still break in its PDF copy, because the PDF is made from a changed version of the page. Checking only the live page misses it.

### Words

- **Print tool** (also called a wrapper): a script that takes the finished page, adds print styles, and hands it on to be saved as a PDF. Here \`tools/print-copy.js\` copies \`dist/\` to \`print/\` and adds \`tools/print-copy.css\` to the copy's \`index.html\`.
- **Print styles**: CSS added only for the printed copy, such as plainer fonts or page margins.
- **Save as PDF**: Google Chrome's Print dialog with its Destination set to Save as PDF. It's the one way every learner makes the PDF in this tutorial.
- **pdftotext**: a command-line tool, part of **Poppler** (a free set of PDF tools), that pulls the plain text out of a PDF. \`-layout\` keeps the columns where they were (padding with spaces), and \`-\` as the output file sends the text to the screen.
- **pdftoppm**: Poppler's tool that turns each page of a PDF into an image.
- **grep**: finds lines that contain some text. \`-n\` numbers them, \`-c\` counts them, \`-v\` keeps only the lines that *don't* match, and \`-E\` lets you write \` +\` for "one or more spaces".

### What pdftotext prints for an icon

Tried with Google Chrome 159 and Poppler 26.09 on this tutorial's own page, on 2026-12-16:

\`\`\`text
Compute and messaging radio_button_partial Halfway
Networking            radHalfway
\`\`\`

- A **working** icon comes out as its whole name: Chrome writes the word each icon was drawn from into the PDF's text.
- A **broken**, clipped icon comes out as only the letters that showed, run into the label with no space.

\`-layout\` places words where they sat on the page, so it may put several spaces between an icon's name and its label, for one icon as well as the other (on a test page with wider gaps, the legend read \`radio_button_partial   Halfway\`). So allow one or more spaces when you look for the whole name.

Other browsers' PDF writers may write the text differently, which is why this tutorial names one browser.

So a word before the label proves nothing: a working icon has one too. The question is whether every line with the label has the icon's **whole name** right before it (with one or more spaces between, since \`-layout\` pads).

### A made-up example

A developer's site showed every icon; only the PDF showed letters before each Halfway.

\`\`\`sh
pdftotext -layout study-plan.pdf - | grep -c 'Halfway'
pdftotext -layout study-plan.pdf - | grep -c -E 'radio_button_partial +Halfway'
\`\`\`

The first counted 4 lines with the label, the second 0 lines with the whole name before it. The difference, 4, is the number of lines with a broken icon. This prints only those lines:

\`\`\`sh
pdftotext -layout study-plan.pdf - | grep 'Halfway' | grep -v -E 'radio_button_partial +Halfway'
\`\`\`

A second check doesn't depend on text at all:

\`\`\`sh
pdftoppm -png -r 100 study-plan.pdf page
\`\`\`

\`-png\` picks the format and \`-r 100\` the resolution in dots per inch. A one-page PDF becomes \`page-1.png\`, and you **look at it**. Text can tell you an icon broke; only a picture shows you it drew.

After the fix: make the PDF again, run the same two counts, which must now be equal, and look at the pages.

**Analogy:** a recipe card and its photocopy. The photocopier adds its own header to every copy. If the header covers a word, the card is still fine, so you have to read the copy to notice.

The check can run every time a PDF is made: \`tools/check-pdf.js\`, the next step's function behind a pipe, exits 1 when it finds a broken icon and 0 when it finds none.

### Installing Poppler

On a Mac with Homebrew (a package installer for the Mac): \`brew install poppler\`. On Debian or Ubuntu: \`sudo apt install poppler-utils\`, and the same inside WSL (Windows Subsystem for Linux) on Windows.`,
    },
    {
      id: 'find-leaks',
      kind: 'try',
      runtime: 'node',
      title: 'Find the broken icons in the PDF\'s text',
      minutes: 15,
      body: '`texts.js` holds the `pdftotext -layout` text of the study plan\'s PDF copy, captured from Google Chrome\'s Save as PDF: `BEFORE` the fix, and `AFTER` it. In `BEFORE`, the Halfway icons of three table rows (lines 5, 7 and 8) and of the legend (line 10) broke, and every other icon printed its whole name. `run.js` prints what your `findLeaks` returns for each. The check also tries texts of its own.',
      task: `In \`leaks.js\`, \`findLeaks(text)\` returns \`{ line, text }\` for every line where a status label appears more often than its icon's whole name, then one or more spaces, then the label:
- \`line\` counts from 1, as \`grep -n\` counts lines;
- \`text\` is the line itself;
- a line with several broken icons is one entry. \`ICONS\` says which icon goes with each label.`,
      hint: 'Split on `\\n`, and for each line and each `[label, icon]` of `Object.entries(ICONS)`: count the label (`line.split(label).length - 1`) and the matches of `new RegExp(icon + \' +\' + label, \'g\')`. More labels than matches: that line goes in the list, once.',
      solution: { 'leaks.js': LEAKS },
      files: [
        { path: 'leaks.js', starter: LEAKS_STARTER, runLabel: 'Run leaks.js' },
        { path: 'run.js', starter: RUN_JS, runLabel: 'Run run.js', command: 'node run.js' },
        { path: 'texts.js', starter: TEXTS_JS },
      ],
      scenario: {},
      probe: PROBE_LEAKS,
      check: checkLeaks,
      success: 'Broken icons found on any line, before any label, whatever the spaces, and never a working one. In Build it, `tools/check-pdf.js` runs this function on a real PDF\'s text.',
    },
    {
      id: 'worktree-and-deploy',
      kind: 'read',
      title: 'Fix it in a worktree, and what a merge deploys',
      minutes: 10,
      sources: [SRC.worktree, SRC.worktreeSource, SRC.pathsIgnore, SRC.etag],
      body: `The print tool lives in the same repository as the site. Fixing it raises two worries. Will the fix disturb work you haven't finished? Will merging it change the live site? A worktree answers the first; knowing what the workflow does answers the second.

### Words

- **Repository**: the project folder git tracks, with its whole history.
- **Commit**: one saved change in that history. **Branch**: a named line of commits.
- **Git worktree**: a second folder from the same repository, on its own branch. Your usual folder, and anything you haven't committed there, stays as it is.
- **Pull request**: a proposed change on GitHub that a person reads and then merges into \`main\`.
- **GitHub Actions workflow**: a file in \`.github/workflows/\` that GitHub runs when something happens, such as a push to \`main\`.
- **Deploy**: copying the site's files to where visitors get them, here an S3 bucket behind CloudFront.

### The commands

\`\`\`sh
git fetch origin
git worktree add ../study-plan-fix -b fix/print-icons origin/main
git worktree list
\`\`\`

\`git fetch origin\` brings down GitHub's latest commits without changing your folder. \`git worktree add\` makes the folder \`../study-plan-fix\` and its new branch \`fix/print-icons\`, starting from \`origin/main\`: your copy of GitHub's \`main\` as that fetch left it. \`git worktree list\` shows both folders, for example:

\`\`\`text
/home/you/aws-study-projects/react/study-plan      3f1c9e2 [main]
/home/you/aws-study-projects/react/study-plan-fix  8b7d4a0 [fix/print-icons]
\`\`\`

A worktree is a new folder, so it has no \`node_modules\`: run \`npm ci\` in it (\`npm ci\` installs exactly the packages \`package-lock.json\` lists). Once the fix is merged, \`git worktree remove ../study-plan-fix\` removes the folder. It refuses while the folder holds changes git tracks, and goes ahead when only ignored files are left, such as \`node_modules\`. Git also refuses to check out one branch in two worktrees at once.

### What the merge deploys

A made-up example: a developer's main folder held an edit they hadn't finished, so they fixed the tool in a worktree, opened a pull request, and merged it. A merge is a push to \`main\`, and the site's workflow, "Publish site", runs on every push to \`main\`. It built the same pages from the same source and uploaded the same files again, so visitors got identical pages.

The proof is in the **headers**, the lines a server sends ahead of a file to describe it:

- **\`etag\`**: S3's tag for a file's contents, which changes when the contents change. It is neither the version ID nor the fingerprint in an asset's file name. The same bytes uploaded again in one piece keep the same ETag.
- **\`last-modified\`**: when the file was uploaded.

So after the merge, index.html's \`etag\` stays the same, while its \`last-modified\` moves to the new upload time. Harmless, but each tool-only merge still costs a workflow run and an invalidation.

### Skip runs for tool-only changes

\`\`\`yaml
on:
  push:
    branches: [main]
${PATHS_IGNORE}
\`\`\`

A push whose changed files are **all** inside \`tools/\` starts no run. A push that changes anything else still runs, even if it changes \`tools/\` too. The cost of the filter: anything the build or the site uses must never live in \`tools/\`, or a change to it would never deploy.

**Analogy:** a second workbench in the same workshop. You fix a tool there, so the project spread across the main bench stays as it is. When the tool goes back on the shelf, the shop's routine re-hangs every sign out front. They're the same signs, so nothing outside looks different.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'A PDF copy shows `radHalfway` where an icon and its label should be. What most likely went wrong?', options: ['The icon\'s image file was deleted', 'The PDF printer can\'t draw circles', 'The icon font wasn\'t applied, so a fallback font printed the icon\'s name and the 1em box kept only its first letters', 'The label was misspelled in App.jsx'], answer: 2, explain: 'An icon font draws from a word, not from a file per icon. Without the font, the word shows, clipped to the icon\'s box.' },
        { q: '`.icon { font-family: \'Material Symbols Outlined\' }` and `.plan .half { font-family: Helvetica }`, and `<span class="icon half">` sits inside `.plan`. Which font does it get?', options: ['Material Symbols, because icon comes first in the class list', 'Both, mixed letter by letter', 'Material Symbols, because the icon font\'s rule sits in its own file', 'Helvetica, because two classes beat one'], answer: 3, explain: 'Specificity: .plan .half scores two in the class column, .icon one. The order of classes in class="..." doesn\'t count.' },
        { q: 'What does `.plan .half:not(.icon)` match?', options: ['Elements with class half inside .plan, except those that also have class icon', 'Only icons', 'Nothing: :not() turns the rule off', 'Every element inside .plan except those with class half'], answer: 0, explain: ':not() keeps everything the selector matches, except the elements its list names.' },
        { q: 'Two selectors score the same. Which wins?', options: ['The shorter one', 'The one whose class comes first in the HTML', 'The one in the stylesheet the page loads first', 'The one written later'], answer: 3, explain: 'On a tie, source order decides: the later rule wins.' },
        { q: 'The site shows every icon. Why can the PDF still be broken?', options: ['PDFs never hold icon fonts', 'The browser\'s cache hides the problem on the site', 'The PDF is made from a copy the print tool changed with its own styles', 'CloudFront sends printers a different icons.css'], answer: 2, explain: 'The print tool adds print-copy.css to a copy of the build. Check the PDF itself, not only the site.' },
        { q: 'In a PDF saved with Google Chrome\'s Save as PDF, what does `pdftotext` print for a working Halfway icon and its label?', options: ['The icon\'s whole name, then the label: radio_button_partial Halfway', 'Only Halfway, since an icon is a picture', 'One special character, then Halfway', 'radHalfway'], answer: 0, explain: 'Chrome writes the word each icon was drawn from into the PDF\'s text. A broken icon prints only the letters that showed.' },
        { q: 'On one PDF\'s text, `grep -c \'Halfway\'` prints 4 and `grep -c -E \'radio_button_partial +Halfway\'` prints 0. What does that mean?', options: ['The PDF has four pages', 'Four icons worked', 'pdftotext couldn\'t read the icons, so the counts prove nothing', 'Four lines have the label without the icon\'s whole name before it: four broken icons'], answer: 3, explain: 'Every line with the label should also have the icon\'s whole name before it. The difference is the number of broken lines.' },
        { q: 'After the fix, what proves it worked?', options: ['The pull request was merged', 'The site still looks right', 'A new PDF where both counts are equal and check-pdf.js exits 0, plus a look at its page', '`grep -c \'Halfway\'` on the new PDF prints 4'], answer: 2, explain: 'The site always looked right, and the label count was 4 before the fix too. The new PDF\'s text and its picture are the proof.' },
        { q: 'A merge changed only `tools/print-copy.css`, and Publish site ran. What changed for visitors?', options: ['The site went down during the upload', 'Visitors got the new print tool', 'index.html got a new etag, because it was uploaded again', 'Nothing: the same files went up again, so index.html kept its etag and only last-modified moved'], answer: 3, explain: 'The ETag follows the contents. The same bytes uploaded again keep it; the upload time is new.' },
        { q: 'With `paths-ignore: [\'tools/**\']`, one push changes `tools/print-copy.js` and `src/App.jsx`. Does Publish site run?', options: ['Yes: one changed file is outside tools/', 'No: one file is in tools/', 'Only the build job runs', 'It runs once for each changed file'], answer: 0, explain: 'A push starts no run only when every changed file matches paths-ignore.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'react6-icon-font', front: 'Icon font', back: 'A font whose letters and words are drawn as pictures: a ligature turns a whole word, such as `radio_button_partial`, into one icon.', tags: ['css', 'fonts'], difficulty: 'easy' },
        { id: 'react6-lost-font', front: 'An icon shows a few letters, such as "rad"', back: 'The icon font wasn\'t applied: a fallback font printed the word, and the 1em box with `overflow: hidden` kept its first letters.', tags: ['css', 'fonts'], difficulty: 'medium' },
        { id: 'react6-aria-hidden', front: 'An icon drawn from a word, for screen readers', back: '`aria-hidden="true"` on the icon, and its meaning as a plain label beside it.', tags: ['accessibility'], difficulty: 'medium' },
        { id: 'react6-specificity', front: '`.icon` against `.plan .half` on `<span class="icon half">`', back: '`.plan .half` wins: two classes beat one.', tags: ['css'], difficulty: 'medium' },
        { id: 'react6-tie', front: 'Two selectors with the same specificity', back: 'The later rule wins. The order of classes in `class="..."` doesn\'t count.', tags: ['css'], difficulty: 'medium' },
        { id: 'react6-inherit', front: '`body { font-family: Georgia }` and an icon with its own `.icon` rule', back: 'The icon keeps its font: an inherited value loses to any rule that names the element itself.', tags: ['css'], difficulty: 'hard' },
        { id: 'react6-not', front: 'A broad rule that must skip icons', back: `\`${FILTER}\``, tags: ['css'], difficulty: 'hard' },
        { id: 'react6-pdftotext', front: 'What a Chrome PDF\'s text shows for icons', back: 'A working icon as its whole name (`radio_button_partial Halfway`); a broken one as the letters that showed (`radHalfway`).', tags: ['pdf'], difficulty: 'medium' },
        { id: 'react6-check-copy', front: 'The site looks right. Is the PDF?', back: 'Check the PDF itself: `pdftotext -layout file.pdf - | grep \'Halfway\' | grep -v -E \'radio_button_partial +Halfway\'` prints only broken lines, and `pdftoppm -png -r 100 file.pdf page` shows the page.', tags: ['pdf'], difficulty: 'hard' },
        { id: 'react6-worktree', front: 'Fix something without touching unfinished work', back: '`git fetch origin`, `git worktree add ../study-plan-fix -b fix/print-icons origin/main`, `npm ci` there, and `git worktree remove` once merged.', tags: ['git'], difficulty: 'medium' },
        { id: 'react6-same-files', front: 'A tool-only merge redeployed the site', back: 'index.html\'s `etag` is the same (same contents) and `last-modified` is newer (a new upload).', tags: ['s3', 'deploy'], difficulty: 'hard' },
        { id: 'react6-paths-ignore', front: 'Stop tool-only pushes from deploying', back: '`paths-ignore: [\'tools/**\']` under `on: push`: no run when every changed file is in `tools/`.', tags: ['ci/cd'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it: a PDF copy fixed from a worktree, deployed on every push',
      minutes: 130,
      sources: [SRC.cfStart, SRC.oidc, SRC.viteStart, SRC.viteCli, SRC.npmPkg, SRC.mergePr, SRC.cfPricing, SRC.invalidationCost, SRC.disableWorkflow],
      body: `Put the study plan on S3 and CloudFront, deployed by GitHub Actions on every push. Then break its PDF copy, prove it, fix the tool from a worktree while an edit waits in your main folder, and see what the merge deploys.

You need the AWS command line set up as in *Start here*, Node.js 24 with npm, git, a GitHub account, and **Google Chrome**, the one browser this tutorial saves PDFs with. Every item is required.

**1. Your account's details, and two tools.** In a new terminal, sign in as in *Start here*:

\`\`\`sh
aws sso login
\`\`\`

Then, with the Region you work in (\`us-east-1\` here; use yours):

\`\`\`sh
export AWS_DEFAULT_REGION=us-east-1
REGION=us-east-1
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
BUCKET="study-plan-site-\${ACCOUNT}"
echo "$REGION $BUCKET"
\`\`\`

That prints your Region and \`study-plan-site-\` followed by your 12-digit account ID. These variables live in this terminal only: in a new one, run this item's lines again.

Then install **jq** (a tool that reads JSON) and **Poppler**. On a Mac with Homebrew, \`brew install jq poppler\`. On Debian or Ubuntu, and inside WSL on Windows, \`sudo apt install jq poppler-utils\`. Then:

\`\`\`sh
jq --version
pdftotext -v
\`\`\`

Each prints a version number.

**2. The project.**

\`\`\`sh
mkdir -p ~/aws-study-projects/react
cd ~/aws-study-projects/react
npm create vite@latest study-plan -- --template react
cd study-plan
npm install
\`\`\`

Save the downloads below at the paths their names give: \`src/App.jsx\`, \`src/main.jsx\`, \`src/StatusIcon.jsx\`, \`src/icons.css\`, \`src/style.css\`, \`tools/print-copy.js\`, \`tools/print-copy.css\` (as the tool came, without the filter), \`tools/leaks.js\` (the course's answer to the practice step), \`tools/check-pdf.js\`, the three deploy scripts \`scripts/headers.js\`, \`scripts/deploy.js\` and \`scripts/main.js\`, and \`.github/workflows/deploy.yml\`.

- **\`tools/check-pdf.js\`** reads text from a pipe, prints each broken line with its number, and exits 1 when there is one, 0 when there is none.
- **The deploy scripts** upload \`dist/\` with each file's Content-Type and Cache-Control headers (what the file is, and how long a browser may keep it), \`index.html\` after every other file, then make one CloudFront invalidation for \`/*\`, and delete nothing.
- **\`deploy.yml\`**, named "Publish site", has two jobs: **build**, with read-only rights, installs, tests and builds; **deploy**, the only job allowed to ask GitHub for a sign-in token, installs with \`--ignore-scripts\` (so no package's install script runs in the job that signs in to AWS), signs in to AWS and runs \`scripts/main.js\`.

Delete the template's \`src/App.css\` and \`src/index.css\`, which nothing imports now. Then the SDK packages, a script that makes the PDF copy's page, and three lines for \`.gitignore\`:

\`\`\`sh
rm src/App.css src/index.css
npm install --save-dev @aws-sdk/client-s3 @aws-sdk/client-cloudfront
npm pkg set scripts.print-copy="vite build && node tools/print-copy.js && vite preview --outDir print --port 4174 --strictPort"
printf 'print\\n*.pdf\\npage-*.png\\n' >> .gitignore
\`\`\`

(\`npm pkg set\` adds a script to \`package.json\`, and \`--strictPort\` stops with an error instead of moving to another port.) Look at the site:

\`\`\`sh
npm run build
npx vite preview --port 4173 --strictPort
\`\`\`

Open \`http://localhost:4173\` in Google Chrome. Every status has its icon. Open Chrome's developer tools, select a Halfway icon, and change its \`font-family\` to Helvetica in the Styles panel: its name appears, cut to its first letters. Undo the change, and stop the preview with Ctrl+C.

**3. The bucket, private.**

\`\`\`sh
aws s3 mb "s3://$BUCKET" --region "$REGION"
aws s3api put-public-access-block --bucket "$BUCKET" \\
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api get-public-access-block --bucket "$BUCKET"
\`\`\`

The last command shows all four settings \`true\`.

**4. The distribution** (CloudFront's settings for one site, with its own address), in the CloudFront console: **Create distribution** → the name \`study-plan-site\` → **Single website or app** → **Next** → origin type **Amazon S3** → **Browse S3** and choose this bucket → keep **Use recommended origin settings** → **Next** → on **Enable security protections**, choose not to enable them (they are AWS WAF, a web firewall, billed separately) → **Next** → **Create distribution**. If a page offers pricing plans, choose **Pay as you go**. CloudFront sets up *origin access control* (only this distribution may read the bucket) and writes the *bucket policy* (the bucket's own list of who may read it).

Then, on the distribution's **General** tab → **Settings** → **Edit**, set **Default root object** (the file CloudFront serves for the bare address) to \`index.html\` and save. A one-page app with no other addresses needs nothing more. In the terminal:

\`\`\`sh
DIST_ID=$(aws cloudfront list-distributions \\
  --query "DistributionList.Items[?starts_with(Origins.Items[0].DomainName, '\${BUCKET}.')].Id" --output text)
echo "$DIST_ID"
\`\`\`

That must print exactly one ID. Two IDs mean the console made two distributions for the bucket: delete the extra one (**Disable**, wait, **Delete**) and run the lines again. Then the address:

\`\`\`sh
SITE="https://$(aws cloudfront get-distribution --id "$DIST_ID" --query Distribution.DomainName --output text)"
echo "$SITE"
\`\`\`

**5. On GitHub.** Create an empty **public** repository named \`study-plan\` (no README). Public, so item 6's lookup can read it without signing in. Then:

\`\`\`sh
git init
git add -A
git status --short
git commit -m "Study plan, ready to deploy"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/study-plan.git
git push -u origin main
\`\`\`

\`git status --short\` must list no \`print/\`, no PDF, no page image and no \`.env\` file. The repository's **Actions** tab shows **Publish site**: the build job passes, and the deploy job fails at the AWS sign-in, because there is no role yet.

**6. The deploy role** (an IAM role: a set of permissions the workflow takes on to deploy). First GitHub's *identity provider*, the account's record that it trusts GitHub's sign-in tokens. An account has one per address, shared by every deploy role:

\`\`\`sh
aws iam create-open-id-connect-provider \\
  --url https://token.actions.githubusercontent.com \\
  --client-id-list sts.amazonaws.com
aws iam list-open-id-connect-providers
\`\`\`

The first answers with the provider's ARN (Amazon Resource Name, AWS's full name for a resource), or with \`EntityAlreadyExists\` when your account has it already: both are fine. The second lists an ARN ending in \`oidc-provider/token.actions.githubusercontent.com\`.

Then the role. It trusts only tokens for \`sts.amazonaws.com\` whose *subject* (\`sub\`, the part of GitHub's token that names the repository and branch) is exactly your repository's \`main\` branch, and it may only upload to your bucket and invalidate your distribution. Put your GitHub name in \`REPO\`:

\`\`\`sh
REPO=YOUR-NAME/study-plan
SUB=$(curl -s https://api.github.com/repos/$REPO | jq -r '"repo:\\(.owner.login)@\\(.owner.id)/\\(.name)@\\(.id):ref:refs/heads/main"')
echo "$SUB"
cat > trust.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::\${ACCOUNT}:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "$SUB"
      }
    }
  }]
}
EOF
cat > deploy-site.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:PutObject", "Resource": "arn:aws:s3:::\${BUCKET}/*" },
    { "Effect": "Allow", "Action": "cloudfront:CreateInvalidation", "Resource": "arn:aws:cloudfront::\${ACCOUNT}:distribution/\${DIST_ID}" }
  ]
}
EOF
aws iam create-role --role-name github-deploy-study-plan-site --assume-role-policy-document file://trust.json > /dev/null
aws iam put-role-policy --role-name github-deploy-study-plan-site --policy-name deploy-site --policy-document file://deploy-site.json
ROLE_ARN="arn:aws:iam::\${ACCOUNT}:role/github-deploy-study-plan-site"
rm trust.json deploy-site.json
\`\`\`

\`echo "$SUB"\` prints \`repo:YOUR-NAME@<a number>/study-plan@<a number>:ref:refs/heads/main\`. \`repo:null@null…\` means the name is wrong, or the repository isn't public.

**7. The repository's variables, and the first deploy.**

\`\`\`sh
echo "$REGION $BUCKET $DIST_ID $ROLE_ARN"
\`\`\`

In the repository's **Settings** → **Secrets and variables** → **Actions** → the **Variables** tab, add four repository variables: \`AWS_REGION\` (the Region), \`SITE_BUCKET\` (the bucket), \`DISTRIBUTION_ID\` (the distribution's ID) and \`DEPLOY_ROLE_ARN\` (the role's ARN). None is a secret: knowing them gets nobody in. On the failed run, press **Re-run all jobs**: both jobs pass. Open \`$SITE\` in Google Chrome: every icon is drawn.

**8. The PDF copy, broken.**

\`\`\`sh
npm run print-copy
\`\`\`

In Google Chrome, open \`http://localhost:4174\`, then **Print** (Ctrl+P, or Cmd+P on a Mac), set **Destination** to **Save as PDF**, choose **Save**, and save the file as \`study-plan.pdf\` in the project folder. On Windows the project folder is inside WSL, and the save dialog reaches it under \`\\\\wsl.localhost\\Ubuntu\\home\`. Open the PDF: letters where each Halfway icon should be, while the other icons are drawn.

Back on \`http://localhost:4174\`, select a Halfway icon in Chrome's developer tools: in the Styles panel, the \`.icon\` rule's \`font-family\` is crossed out, beaten by \`.plan .half\` from \`print-copy.css\`. Stop the preview with Ctrl+C.

**9. Prove it in the PDF.**

\`\`\`sh
pdftotext -layout study-plan.pdf - | grep -n 'Halfway'
pdftotext -layout study-plan.pdf - | grep -c 'Halfway'
pdftotext -layout study-plan.pdf - | grep -c -E 'radio_button_partial +Halfway'
pdftotext -layout study-plan.pdf - | grep 'Halfway' | grep -v -E 'radio_button_partial +Halfway'
\`\`\`

The first shows each Halfway line with its number, with \`rad\` where the icon broke. The counts are 4 (three table rows and the legend) and 0: four lines lack the icon's whole name, so four icons are broken. The last prints those four lines only. Then the tool:

\`\`\`sh
pdftotext -layout study-plan.pdf - | node tools/check-pdf.js
echo "exit $?"
\`\`\`

It lists the same four lines with their numbers, and prints \`exit 1\`. Then the page itself:

\`\`\`sh
pdftoppm -png -r 100 study-plan.pdf page
\`\`\`

Open \`page-1.png\` (\`open page-1.png\` on a Mac, \`xdg-open page-1.png\` on Debian or Ubuntu, \`explorer.exe page-1.png\` inside WSL): letters where the Halfway icons belong.

**10. An edit you haven't finished.** In \`src/App.jsx\`, change the heading "Study plan" to "My study plan" and save. Don't commit it:

\`\`\`sh
git status --short
\`\`\`

It shows \` M src/App.jsx\`.

**11. The fix, in a worktree.**

\`\`\`sh
git fetch origin
git worktree add ../study-plan-fix -b fix/print-icons origin/main
cd ../study-plan-fix
git worktree list
npm ci
\`\`\`

\`git worktree list\` shows two folders on two branches. In this folder's \`tools/print-copy.css\`, change the rule's selector to the one from the practice step:

\`\`\`css
${FILTER} { font-family: Helvetica, Arial, sans-serif; }
\`\`\`

Then \`npm run print-copy\`, save the page from Google Chrome as \`study-plan.pdf\` in **this** folder, as in item 8, and stop the preview. Then:

\`\`\`sh
pdftotext -layout study-plan.pdf - | grep -c 'Halfway'
pdftotext -layout study-plan.pdf - | grep -c -E 'radio_button_partial +Halfway'
pdftotext -layout study-plan.pdf - | node tools/check-pdf.js
echo "exit $?"
pdftoppm -png -r 100 study-plan.pdf page
\`\`\`

Both counts print 4, \`check-pdf.js\` prints only \`exit 0\`, and \`page-1.png\`, opened as in item 9, shows every icon drawn. Then:

\`\`\`sh
git status --short
git commit -am "Print copy: skip icons in the Halfway rule"
git push -u origin fix/print-icons
\`\`\`

\`git status --short\` lists only \`tools/print-copy.css\`.

**12. The pull request, and what the merge deploys.** First note what the site serves now (\`-sI\` asks for the headers only, quietly):

\`\`\`sh
curl -sI "$SITE/" | grep -i -e '^etag' -e '^last-modified'
\`\`\`

On GitHub, open a pull request from \`fix/print-icons\` into \`main\`, read its **Files changed** tab (only \`tools/print-copy.css\`), and merge it: in the merge button's menu choose **Create a merge commit**, then **Confirm merge** (a merge commit joins the branch to \`main\` and keeps the branch's own commit). The **Actions** tab shows Publish site running for the merge. When it has finished, wait a minute or two for its invalidation, then run the same \`curl\` again: the \`etag\` is the same, and \`last-modified\` is newer. The same files went up again, and visitors see nothing new.

**13. Remove the worktree.**

\`\`\`sh
cd ~/aws-study-projects/react/study-plan
git worktree remove ../study-plan-fix
git pull
git branch -d fix/print-icons
git worktree list
git status --short
\`\`\`

Only ignored files were left in the worktree (\`node_modules\`, \`dist\`, \`print\`, the PDF and the page image), so it goes. \`git pull\` brings the merge into your \`main\`; it touched only \`tools/\`, so your edit to \`src/App.jsx\` stays as it is. The merge commit put the branch's commit on \`main\`, so git deletes the branch. \`git worktree list\` shows one folder, and \`git status --short\` still shows \` M src/App.jsx\`.

**14. Deploy only when the site changes.** In \`.github/workflows/deploy.yml\`, add this line under \`push:\`, below \`branches: [main]\`:

\`\`\`yaml
${PATHS_IGNORE}
\`\`\`

Commit that file alone, and push:

\`\`\`sh
git add .github/workflows/deploy.yml
git commit -m "Publish site: skip tool-only pushes"
git push
\`\`\`

A run starts: the workflow file is outside \`tools/\`. Then add the comment line \`// Adds print-copy.css to a copy of dist/.\` at the top of \`tools/print-copy.js\`, and:

\`\`\`sh
git add tools/print-copy.js
git commit -m "Print copy: say what it does"
git push
\`\`\`

The Actions tab shows no new run. Then the heading:

\`\`\`sh
git add src/App.jsx
git commit -m "Heading: My study plan"
git push
\`\`\`

A run starts. Once it has finished and a minute or two has passed for its invalidation, \`$SITE\` shows "My study plan".

**Cost,** read on 2026-12-16: S3 storage for a few small files is a fraction of a cent a month. CloudFront pay-as-you-go includes 1 TB of data out and 10,000,000 requests a month, and the first 1,000 invalidation paths a month are free across the account (\`/*\` counts as one). GitHub Actions is free for public repositories. IAM costs nothing.

**15. Clean up.** In the repository's **Actions** tab, click **Publish site** in the left sidebar, then its **...** menu (Show workflow options) → **Disable workflow**, so a later push starts nothing. The repository stays on GitHub, with no keys in it. Then the role:

\`\`\`sh
aws iam delete-role-policy --role-name github-deploy-study-plan-site --policy-name deploy-site
aws iam delete-role --role-name github-deploy-study-plan-site
\`\`\`

Then CloudFront, in the console: select the distribution this tutorial made (its ID is in \`$DIST_ID\`), **Disable** it, wait until it says *Deployed*, then **Delete** it (the distribution goes before its bucket). Then, in the same console under **Origin access**, delete the origin access control named for this bucket that item 4 made. Then the bucket, which \`--force\` empties first (it isn't versioned):

\`\`\`sh
aws s3 rb "s3://$BUCKET" --force
\`\`\`

GitHub's identity provider stays: it lets no one in without a role that trusts it, other deploy roles in the account may use it, and it costs nothing. The project folder stays on your computer. The check:

\`\`\`sh
aws iam get-role --role-name github-deploy-study-plan-site
aws cloudfront get-distribution --id "$DIST_ID"
aws s3 ls "s3://$BUCKET"
aws iam list-open-id-connect-providers
\`\`\`

The first three answer \`NoSuchEntity\`, \`NoSuchDistribution\` and \`NoSuchBucket\`, and the last still lists GitHub's provider.`,
      downloads: Object.keys(FINAL).map(download),
      checklist: [
        'My study plan is live at its CloudFront address, from a private bucket, deployed by Publish site signed in with OIDC, with a role that can only upload to my bucket and invalidate my distribution',
        'The PDF copy I saved from Google Chrome printed letters where the Halfway icons belong, and check-pdf.js listed those four lines and exited 1',
        'I fixed tools/print-copy.css in a worktree on its own branch, and my unfinished edit stayed untouched in the main folder',
        'In the new PDF every Halfway line has the icon\'s whole name, check-pdf.js exited 0, and I looked at its page with pdftoppm',
        'I merged the fix with a merge commit, Publish site redeployed, and index.html kept its etag while last-modified moved',
        'I removed the worktree and the fix branch, and git worktree list shows one folder',
        'With paths-ignore, a push that changed only tools/ started no run, and my heading change deployed',
        'I deleted the deploy role, the distribution and the bucket, kept GitHub\'s identity provider, and disabled Publish site',
      ],
    },
  ],
};

export default tutorial;
