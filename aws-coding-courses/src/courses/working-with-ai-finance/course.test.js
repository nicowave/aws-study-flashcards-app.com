// Working with AI: Finance Edition: the edition shares the core course (../working-with-ai/)
// through editionOf (src/shared/edition.js), so these tests check two things. First, the sharing:
// each wrapped tutorial keeps the core's slug and step ids and swaps at least one step for a
// finance example (its work ticket always, its check-the-AI steps where the core example was not
// already a finance one), and the core objects stay untouched. Second, the owner's rules, the same
// as the core's: no live AI, made-up examples labelled as made up and named in no other course,
// real organizations (NIST, OWASP) only as the source of a term, outside facts only ones the core
// already cites, vendor-neutral (no AI, bank, payment-network or accounting-software brands), no
// legal, compliance, tax, accounting or investment verdicts and no statistics, links between our
// sites with the old name, every tutorial ending in a Build it step with a "Learn what the AI ..."
// link, and every figure quoted in the text pinned from the wrappers' and the sector tutorial's
// FACTS.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import course from './index';
import core from '../working-with-ai/index';
import { FACTS as WORKS } from './tutorials/01-how-ai-works';
import { FACTS as LEARN } from './tutorials/02-learn-with-ai';
import { FACTS as READ } from './tutorials/04-read-what-the-ai-did';
import { FACTS as LOOP } from './tutorials/05-human-in-the-loop';
import { FACTS as NUMBERS } from './tutorials/06-numbers-you-sign-off-on';
import { FACTS as CASE } from './tutorials/06-make-the-case';
import { FACTS as CORE_CASE } from '../working-with-ai/tutorials/06-make-the-case';
import { FACTS as CORE_READ } from '../working-with-ai/tutorials/04-read-what-the-ai-did';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));
const allText = JSON.stringify(course);
const stepText = (s) => JSON.stringify(s);
const step = (slug, id) => course.tutorials.find((t) => t.slug === slug).steps.find((s) => s.id === id);
const coreTutorial = (slug) => core.tutorials.find((t) => t.slug === slug);
const spotText = (slug, id = 'check-the-ai') => step(slug, id).lines.map((l) => l.text).join(' ');
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const SECTOR = 'numbers-you-sign-off-on';
const wrapped = course.tutorials.filter((t) => t.number > 0 && t.slug !== SECTOR);
// The downloads are functions: their text counts too
const withDownloads = allText + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');

// The firms this edition invents, tutorial by tutorial (the core's own are checked by the core's test)
const ORGS = ['Quarrendale Community Credit Union', 'Ashcombe Institute', 'Varrick Hollis Accountants', 'Morrowgate Insurance', 'Wendlecote Freight',
  'Kelderwick Group', 'Sallowfield Savings Bank', 'Brackenholt Foods', 'Ambersett Credit Union', 'Thrushcombe Bookkeeping',
  'Tallowmere Outdoor Supply', 'Brask Ollery Accounting', 'Hobwick Bakehouse', 'Tarnhollow Credit Union', 'Varrowby Packaging', 'Tollquist Print',
  'Corriveen Insurance', 'Larchholt Distribution'];
const CORE_ORGS = ['Quillmere', 'Odette', 'Brightwater', 'Brindlemoor', 'Marrowby', 'Fennick Hill', 'Bramblewick', 'Quellbrook', 'Thistlegate',
  'Mirelock', 'Plumhollow', 'Brackenmoor', 'Fernhallow', 'Merrowind', 'Tamberlyn'];

describe('the edition', () => {
  it('has a free Start here and a free Tutorial 1, the core\'s tutorials, the sector tutorial as 6 and the show-it piece as 7', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'how-ai-works', true], [2, 'learn-with-ai', false], [3, 'ask-for-useful-work', false],
      [4, 'read-what-the-ai-did', false], [5, 'human-in-the-loop', false], [6, SECTOR, false], [7, 'make-the-case', false],
    ]);
    expect(course.id).toBe('working-with-ai-finance');
    expect([course.mark, course.accent]).toEqual(['AI', '#7ee0ff']);
    expect(course.url).toBe('https://work-finance.levelupstudyhub.com');
    expect(course.title).toBe('Working with AI: Finance Edition');
  });

  it('wraps every core tutorial but Start here: same slug and step ids, at least one step swapped, the core untouched', () => {
    expect(wrapped.map((t) => t.slug)).toEqual(core.tutorials.filter((t) => t.number > 0).map((t) => t.slug));
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      const swapped = t.steps.filter((s) => s !== c.steps.find((x) => x.id === s.id));
      expect([t.slug, t.steps.map((s) => s.id)]).toEqual([t.slug, c.steps.map((s) => s.id)]);
      expect([t.slug, swapped.length > 0]).toEqual([t.slug, true]);
      expect(t).not.toBe(c);
    }
    expect(coreTutorial('make-the-case').number).toBe(6);
    expect(core.tutorials.map((t) => t.number)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('writes its own Start here, sharing no step with the core\'s', () => {
    const own = course.tutorials[0];
    const c = coreTutorial('start-here');
    expect(own).not.toBe(c);
    for (const s of own.steps) expect([s.id, c.steps.includes(s)]).toEqual([s.id, false]);
  });

  it('swaps every work ticket, and every check-the-AI step whose core example is not already a finance one', () => {
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      for (const s of t.steps.filter((x) => x.kind === 'scenario' || x.kind === 'spot')) {
        const was = c.steps.find((x) => x.id === s.id);
        // The code example of Tutorial 4 is already an invoice list (late payments by region), so it is kept with its figures
        const kept = t.slug === 'read-what-the-ai-did' && s.id === 'check-the-code';
        expect([`${t.slug}/${s.id}`, s === was]).toEqual([`${t.slug}/${s.id}`, kept]);
        if (!kept) expect([`${t.slug}/${s.id}`, stepText(s) === stepText(was)]).toEqual([`${t.slug}/${s.id}`, false]);
      }
    }
    expect(spotText('read-what-the-ai-did', 'check-the-code')).toMatch(/invoice/);
    expect(READ.invoices).toEqual(CORE_READ.invoices);
  });

  it('adds up its hours in meta.json', () => {
    expect(course.hours).toBe(course.tutorials.reduce((n, t) => n + t.hours, 0));
    expect(course.hours).toBe(12);
  });

  it('uses the unlock card\'s default line, now that every planned tutorial is published', () => {
    expect(course.labels['unlock.allTutorials']).toBeUndefined();
  });

  it('keeps meta.json safe to put in the page\'s <meta> tags (no straight quotes, angle brackets or ampersands)', () => {
    for (const key of ['title', 'pageTitle', 'description']) expect([key, /["<>&]/.test(course[key])]).toEqual([key, false]);
  });

  it('answers the owner\'s questions in the FAQ: how it differs, no live AI, no certification, no financial or compliance advice', () => {
    const answer = (q) => course.faq.find((f) => f.q === q)?.a;
    expect(answer('How is this edition different from the core course?')).toMatch(/Working with AI to Level Up Your Career/);
    expect(answer('Does the course use a live AI?')).toMatch(/written in advance/);
    const cert = answer('Does it award a certification?');
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
    expect(answer('Is this financial or compliance advice?')).toMatch(/^No\..*not legal, regulatory, compliance, tax, accounting or investment advice/);
    expect(answer('Are the examples real?')).toMatch(/made up/);
    // Every question of the core's FAQ is answered here too (the legal one as the financial or compliance one)
    const own = course.faq.map((f) => f.q);
    for (const { q } of core.faq) {
      const asked = q === 'Is this legal or compliance advice?' ? 'Is this financial or compliance advice?' : q === 'Is my company\'s information safe?' ? 'Is client and account information safe?' : q;
      expect([q, own.includes(asked)]).toEqual([q, true]);
    }
  });
});

describe('lesson text', () => {
  it('never calls a live AI, and says every practice AI answer was written in advance', () => {
    expect(step('start-here', 'how-it-works').body).toMatch(/written in advance/);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      expect([`${t.slug}/${s.id}`, /written in advance for this lesson/.test(s.task)]).toEqual([`${t.slug}/${s.id}`, true]);
    }
  });

  it('adds no outside fact of its own: every source it cites is one the core already cites, read within the year', () => {
    const coreSources = new Set(core.tutorials.flatMap((t) => t.steps.flatMap((s) => (s.sources || []).map((x) => JSON.stringify(x)))));
    const now = Date.now();
    for (const { t, s } of steps) {
      for (const src of s.sources || []) {
        const age = (now - Date.parse(`${src.checked}T00:00:00Z`)) / 86400000;
        expect([`${t.slug}/${s.id}`, src.url, coreSources.has(JSON.stringify(src)), src.url.startsWith('https://'), age >= 0 && age <= 365])
          .toEqual([`${t.slug}/${s.id}`, src.url, true, true, true]);
      }
    }
    expect(course.tutorials.find((t) => t.slug === SECTOR).steps.flatMap((s) => s.sources || [])).toEqual([]);
  });

  it('names real organizations only as the source of a term, never with a figure (NIST and OWASP; AWS only in links to our own sites)', () => {
    const strings = [];
    const walk = (v, key) => {
      if (key === 'sources' || key === 'id') return;
      if (typeof v === 'string') strings.push(v);
      else if (Array.isArray(v)) v.forEach((x) => walk(x));
      else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
    };
    walk(course.tutorials.map((t) => t.steps));
    const sentences = strings.flatMap((x) => x.split(/[.!?]\s+|\n/));
    for (const line of sentences.filter((x) => /NIST|OWASP|National Institute/.test(x))) {
      expect([line, /\d/.test(line.replace(/AI 600-1|LLM\d+:\d{4}|Tutorials? \d( (and|to) \d)?/g, ''))]).toEqual([line, false]);
    }
    for (const line of sentences.filter((x) => /\bAWS\b|Amazon/.test(x))) {
      expect([line, /aws-study-flashcards-app\.com/.test(line)]).toEqual([line, true]);
    }
  });

  it('labels the made-up firms in every step that names them, and uses no stock or real-sounding sample names', () => {
    const MADE_UP = new RegExp([...ORGS, ...CORE_ORGS].join('|'));
    const named = steps.filter(({ s }) => MADE_UP.test(stepText(s)));
    // Every tutorial after Start here has a made-up firm
    expect(new Set(named.map(({ t }) => t.number))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up|invented/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    for (const org of ORGS) expect([org, withDownloads.includes(org)]).toEqual([org, true]);
    expect(withDownloads).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Fourth Coffee|Initech|Globex|Initrode/i);
    // No real-sounding bank or firm names as examples
    expect(withDownloads).not.toMatch(/First National|Union Trust|Federal Reserve|Wells|Chase|Citi|Barclays|HSBC|Deloitte|KPMG|PwC|Ernst|Allianz|Prudential/);
    // The made-up expense summary says so at the top
    const summary = step(SECTOR, 'build-it').downloads[0].content();
    expect(summary.split('\n').slice(0, 3).join(' ')).toMatch(/Made up for practice.*invented/s);
  });

  it('invents its own firms: none of them appears in another course folder', () => {
    const root = new URL('..', import.meta.url).pathname;
    const files = [];
    const walk = (dir) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(js|json|md)$/.test(f)) files.push(p);
      }
    };
    for (const d of readdirSync(root)) if (d !== 'working-with-ai-finance' && statSync(join(root, d)).isDirectory()) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const org of ORGS) expect([org, others.includes(org)]).toEqual([org, false]);
  });

  it('keeps a person in charge: no lesson says the AI replaces a colleague or decides, and the planted claims that do are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job)/i);
    expect(text).not.toMatch(/AI (tool )?(may |can )?(approves?|releases?) (a |the )?payments?/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /cut two|replace|without a review|error-free|guarantee/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
  });

  it('gives no legal, compliance, tax, accounting or investment verdicts, and quotes no statistics about AI or finance', () => {
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, source, ...rest }) => rest)));
    expect(text).not.toMatch(/\b(SOX|Sarbanes|GLBA|PCI|GDPR|CCPA|HIPAA|FINRA|GAAP|IFRS)\b/);
    expect(text).not.toMatch(/complies with|compliant with|satisf(y|ies) the (law|regulator|auditor)|tax[- ]deductible|you should (buy|sell|invest)/i);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (banks|firms|companies|organizations|workers|employees|people|clients|customers|members|accountants|finance teams)/i);
  });

  it('stays vendor-neutral: no AI, bank, payment-network or accounting-software names in the lesson text', () => {
    const text = JSON.stringify([course.tutorials.map((t) => t.steps.map(({ sources, ...rest }) => rest)), course.faq, course.lede, course.outcomes])
      + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');
    expect(text).not.toMatch(/ChatGPT|OpenAI|Claude|Anthropic|Gemini|Copilot|Microsoft|Google|Llama|Mistral|Perplexity|DeepSeek/);
    expect(text).not.toMatch(/\b(Visa|Mastercard|American Express|SWIFT|Zelle|Venmo|PayPal|QuickBooks|Xero|NetSuite|SAP|Oracle|Sage|Excel)\b/);
  });

  it('writes links between our sites with the old name, so onThisName() can keep the visitor on theirs', () => {
    // The course's own address (meta.json url) is on levelupstudyhub.com only (owner, 2026-12-12): not lesson text
    const { siblings, url: ownAddress, ...own } = course;
    const text = JSON.stringify(own);
    const links = [...text.matchAll(/\]\((https:[^)]+)\)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(0);
    for (const url of links) expect([url, new URL(url).hostname.endsWith('aws-study-flashcards-app.com')]).toEqual([url, true]);
    expect(text).not.toMatch(/levelupstudyhub\.com/);
  });

  it('ends every tutorial with a Build it step and a "Learn what the AI ..." link to a sibling course', () => {
    const NOTE = (t) => (t.number === 0 ? 'Learn what the AI does underneath' : 'Learn what the AI just did');
    const SIBLINGS = ['analytics', 'tech', 'python', 'js', 'bash', 'typescript', 'react', 'ai', 'cloud', 'architect', 'developer', 'maps', 'ai-security-finance'];
    for (const t of course.tutorials) {
      const last = t.steps.at(-1);
      const note = last.body.slice(Math.max(0, last.body.indexOf(NOTE(t))));
      const hosts = [...note.matchAll(/\]\(https:\/\/([a-z-]+)\.aws-study-flashcards-app\.com\)/g)].map((m) => m[1]);
      expect([t.slug, last.kind, last.body.includes(NOTE(t)), hosts.length > 0 && hosts.every((h) => SIBLINGS.includes(h))])
        .toEqual([t.slug, 'build', true, true]);
    }
    // The sector tutorial points to Data Analytics Basics
    expect(step(SECTOR, 'build-it').body).toMatch(/\[Data Analytics Basics\]\(https:\/\/analytics\.aws-study-flashcards-app\.com\)/);
  });

  it('gives every tutorial at least one check-the-AI step and a Build it step, and every paid one a quiz and flashcards', () => {
    for (const t of course.tutorials) {
      const kinds = new Set(t.steps.map((s) => s.kind));
      expect([t.slug, kinds.has('spot'), kinds.has('build')]).toEqual([t.slug, true, true]);
      if (t.number > 0) expect([t.slug, kinds.has('quiz'), kinds.has('cards')]).toEqual([t.slug, true, true]);
    }
    const sector = new Set(course.tutorials.find((t) => t.slug === SECTOR).steps.map((s) => s.kind));
    expect([...sector].sort()).toEqual(['answer', 'build', 'cards', 'quiz', 'read', 'rewrite', 'scenario', 'spot']);
  });

  it('keeps the sector tutorial\'s read steps to one idea, about 450 words at most', () => {
    for (const s of course.tutorials.find((t) => t.slug === SECTOR).steps.filter((x) => x.kind === 'read')) {
      expect([s.id, s.body.split(/\s+/).filter(Boolean).length <= 480]).toEqual([s.id, true]);
    }
  });

  it('spreads quiz answers over the options (no position used for more than 40% of answers)', () => {
    const answers = steps.filter(({ s }) => s.kind === 'quiz').flatMap(({ s }) => s.questions.map((q) => q.answer));
    const counts = answers.reduce((m, a) => ({ ...m, [a]: (m[a] || 0) + 1 }), {});
    for (const n of Object.values(counts)) expect(n / answers.length).toBeLessThanOrEqual(0.4);
    for (const { s } of steps.filter(({ s }) => s.kind === 'quiz')) {
      const per = s.questions.reduce((m, q) => ({ ...m, [q.answer]: (m[q.answer] || 0) + 1 }), {});
      for (const n of Object.values(per)) expect(n).toBeLessThanOrEqual(Math.ceil(s.questions.length / 2));
    }
  });

  it('takes every rewrite step\'s model answer, and turns down the draft it starts from', () => {
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'rewrite')) {
      expect([`${t.slug}/${s.id}`, checkRewrite(s.model, s).ok]).toEqual([`${t.slug}/${s.id}`, true]);
      if (s.source) expect([`${t.slug}/${s.id}`, checkRewrite(s.source, s).ok]).toEqual([`${t.slug}/${s.id}`, false]);
    }
  });

  it('has no emoji in the text', () => {
    // The check mark in the hero box (U+2713) is a text mark, not an emoji
    expect(withDownloads).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{2712}\u{2714}-\u{27BF}]/u);
  });

  it('keeps regex lookbehind out of the course files (old Safari fails to parse the bundle)', () => {
    const dir = new URL('.', import.meta.url).pathname;
    const files = [...readdirSync(dir).map((f) => join(dir, f)), ...readdirSync(join(dir, 'tutorials')).map((f) => join(dir, 'tutorials', f))]
      .filter((f) => /\.js$/.test(f) && !/\.test\.js$/.test(f));
    for (const f of files) expect([f, /\(\?<[=!]/.test(readFileSync(f, 'utf8'))]).toEqual([f, false]);
  });
});

describe('Start here', () => {
  it('takes a message that keeps a person in charge, and turns down one that hands over the decision', () => {
    const write = step('start-here', 'tell-your-manager');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('I will use AI tools for my work and check what they write, and I make the final decision.', write).ok).toBe(false);
    expect(checkRewrite('I will only use the approved tool with made-up information, I check every figure, and the AI signs off on the final numbers.', write).ok).toBe(false);
  });

  it('plants two wrong lines in the summary of the course', () => {
    const spot = step('start-here', 'try-check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(2);
    expect(spot.lines.find((l) => /live AI model/.test(l.text)).wrong).toBe(true);
  });

  it('spreads its quiz answers over the options', () => {
    expect(step('start-here', 'rules-quiz').questions.map((q) => q.answer)).toEqual([1, 0, 3, 2]);
  });

  it('offers the ground-rules note for the sector as a download, pointing to Tutorial 7', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-ground-rules.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Finance edition/);
    expect(page).toMatch(/AI drafts, I check, I decide/);
    expect(page).toMatch(/ties back to its source/);
    expect(build.body).toMatch(/Tutorial 7/);
  });
});

describe('Tutorial 1: how AI works', () => {
  it('quotes the cutoff figures FACTS computes from the made-up cash-handling policy', () => {
    expect(WORKS).toEqual({ monthsSinceCutoff: 8, policyAfterCutoff: true, policyMonthsInForce: 4, drawerLimitPolicy: 8000, drawerLimitAi: 10000, secondSignOffPolicy: 3000, secondSignOffAi: 5000 });
    const qs = step('how-ai-works', 'cutoff-numbers').questions;
    expect(['8', '8 months'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '4')).toBe(false);
    expect(['no', 'No.'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[1], 'yes')).toBe(false);
    expect(checkAnswer(qs[2], '4')).toBe(true);
  });

  it('puts the policy\'s figures in the ticket\'s fix and the made-up ones in the AI draft', () => {
    const ticket = step('how-ai-works', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(usd(WORKS.drawerLimitAi));
    expect(text).toContain(usd(WORKS.secondSignOffAi));
    expect(ticket.nodes.done.text).toContain(`a drawer limit of ${usd(WORKS.drawerLimitPolicy)}, a second person's sign-off over ${usd(WORKS.secondSignOffPolicy)}`);
    expect(ticket.ticket).toMatch(/Quarrendale Community Credit Union \(a made-up credit union\)/);
  });

  it('plants four wrong lines among right ones, the invented study among them', () => {
    const spot = step('how-ai-works', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    const line = spot.lines.find((l) => /Ashcombe/.test(l.text));
    expect(line.wrong).toBe(true);
    expect(line.explain).toMatch(/no such study/i);
  });
});

describe('Tutorial 2: learn with AI', () => {
  it('quotes the figures FACTS computes from the made-up days to pay', () => {
    expect(LEARN).toEqual({ days: [6, 8, 9, 11, 46], daysTotal: 80, daysMean: 16, daysMedian: 9, tutorMidRange: 26, daysAboveMean: 1, extraInvoice: 7, sixMedian: 8.5, sixMean: 14.5, sixTotal: 87, approvalThresholdManual: 10000, approvalThresholdAi: 25000 });
    expect(LEARN.daysTotal).toBe(LEARN.days.reduce((n, x) => n + x, 0));
    expect(LEARN.daysMean).toBe(LEARN.daysTotal / LEARN.days.length);
    expect(LEARN.tutorMidRange).toBe((Math.min(...LEARN.days) + Math.max(...LEARN.days)) / 2);
    expect(LEARN.sixTotal).toBe(LEARN.daysTotal + LEARN.extraInvoice);
    expect(LEARN.sixMean).toBe(LEARN.sixTotal / 6);
    const qs = step('learn-with-ai', 'check-the-numbers').questions;
    expect(['9', '26', '16'].map((x) => checkAnswer(qs[0], x))).toEqual([true, false, false]);
    expect(checkAnswer(qs[1], '1')).toBe(true);
    expect(['8.5', '8,5'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[3], '14.5')).toBe(true);
    expect(checkAnswer(qs[3], '16')).toBe(false);
  });

  it('plants the tutor\'s mid-range as a wrong "median"', () => {
    const spot = step('learn-with-ai', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(3);
    expect(spot.lines.some((l) => l.wrong && l.text.includes(String(LEARN.tutorMidRange)))).toBe(true);
  });

  it('puts the close manual\'s approval threshold in the ticket, and the AI\'s as the wrong one', () => {
    const ticket = step('learn-with-ai', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(usd(LEARN.approvalThresholdManual));
    expect(text).toContain(usd(LEARN.approvalThresholdAi));
    expect(ticket.nodes.done.text).toContain(`every entry over ${usd(LEARN.approvalThresholdManual)}`);
  });

  it('offers the study log as a download', () => {
    const build = step('learn-with-ai', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-study-log.txt']);
    expect(build.downloads[0].content()).toMatch(/The source decides/);
  });
});

describe('Tutorial 3: ask for useful work', () => {
  it('takes the six-part request about the made-up freight firm, and turns down the vague one it replaces', () => {
    const write = step('ask-for-useful-work', 'write-the-request');
    expect(write.model).toMatch(/Wendlecote Freight/);
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Write an email about the new timesheet deadline.', write).ok).toBe(false);
  });

  it('takes a follow-up that keeps what works, and turns down starting over', () => {
    const write = step('ask-for-useful-work', 'write-a-follow-up');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('This is not right, start over from scratch and write a new email with a friendlier tone for the staff.', write).ok).toBe(false);
  });

  it('plants a timesheet email with made-up dates, the wrong reader and filler', () => {
    const spot = step('ask-for-useful-work', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /valued clients/.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /commitment to excellence/.test(l.text)).wrong).toBe(true);
  });

  it("swaps the leadership summary ticket for a made-up insurer's claims operations", () => {
    const text = JSON.stringify(step('ask-for-useful-work', 'ticket'));
    expect(text).toMatch(/Morrowgate Insurance \(a made-up insurer\)/);
  });

  it('offers the request template for this edition as a download', () => {
    const build = step('ask-for-useful-work', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['useful-request-template.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Finance Edition, Tutorial 3/);
    expect(page).toMatch(/You decide what is sent/);
  });
});

describe('Tutorial 4: read what the AI did', () => {
  it('quotes the figures FACTS computes from the made-up tables', () => {
    expect(READ).toEqual({
      travel: { rows: 'B2:B7', aiRows: 'B2:B6', total: 117600, aiTotal: 93600, leftOut: 24000, leftOutMonth: 'June', missedRow: 7, average: 19600, roseEveryMonth: false, busiest: 'June' },
      loans: { aiCount: 5, count: 3, otherMonths: 2, february: 1 },
      ticket: { aiTotal: 85, total: 137, september: 52 },
      invoices: { all: 12, north: 5, northLate: 2, aiShare: 17, share: 40, rates: { North: 40, South: 50, East: 33.3 }, lowest: 'East' },
    });
    expect(READ.travel.total - READ.travel.aiTotal).toBe(READ.travel.leftOut);
    expect(READ.travel.average * 6).toBe(READ.travel.total);
    expect(READ.loans.count + READ.loans.otherMonths).toBe(READ.loans.aiCount);
    expect(READ.ticket.total - READ.ticket.aiTotal).toBe(READ.ticket.september);
    expect(Math.round((READ.invoices.northLate / READ.invoices.north) * 100)).toBe(READ.invoices.share);
  });

  it('takes the right figures in the answer steps, and turns down the AI\'s', () => {
    const formula = step('read-what-the-ai-did', 'fix-the-formula').questions;
    expect(['B2:B7', '=SUM(B2:B7)'].map((x) => checkAnswer(formula[0], x))).toEqual([true, true]);
    expect(checkAnswer(formula[0], 'B2:B6')).toBe(false);
    expect(['117600', '117,600', '$117,600'].map((x) => checkAnswer(formula[1], x))).toEqual([true, true, true]);
    expect(checkAnswer(formula[1], '93600')).toBe(false);
    expect(checkAnswer(formula[2], '24000')).toBe(true);
    const query = step('read-what-the-ai-did', 'fix-the-query').questions;
    expect([checkAnswer(query[0], '3'), checkAnswer(query[0], '5'), checkAnswer(query[1], '2'), checkAnswer(query[2], 'the month column')]).toEqual([true, false, true, true]);
    const code = step('read-what-the-ai-did', 'fix-the-code').questions;
    expect(checkAnswer(code[0], '5')).toBe(true);
    expect(['40', '40%'].map((x) => checkAnswer(code[1], x))).toEqual([true, true]);
    expect(checkAnswer(code[1], '17')).toBe(false);
    expect(checkAnswer(code[2], 'East')).toBe(true);
    expect(checkAnswer(code[2], 'North')).toBe(false);
  });

  it('plants four wrong lines in each piece of work', () => {
    for (const id of ['check-the-formula', 'check-the-query', 'check-the-code']) expect([id, step('read-what-the-ai-did', id).lines.filter((l) => l.wrong).length]).toEqual([id, 4]);
  });

  it('puts the payroll reports\' figures in the ticket at the made-up food company', () => {
    const text = JSON.stringify(step('read-what-the-ai-did', 'ticket'));
    expect(text).toMatch(/Brackenholt Foods/);
    for (const n of [READ.ticket.aiTotal, READ.ticket.total]) expect([n, text.includes(String(n))]).toEqual([n, true]);
  });

  it('takes a request for the work, and turns down "are you sure?"', () => {
    const write = step('read-what-the-ai-did', 'ask-for-the-work');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Are you sure? Is that right? Please double check your answer about the late invoices and the rows.', write).ok).toBe(false);
  });

  it('offers the made-up invoices as a download', () => {
    const build = step('read-what-the-ai-did', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-invoices.csv']);
    const rows = build.downloads[0].content().trim().split('\n');
    expect(rows[0]).toBe('invoice,region,days_to_pay');
    expect(rows.length - 1).toBe(READ.invoices.all);
  });
});

describe('Tutorial 5: human in the loop', () => {
  it('quotes the figures FACTS holds', () => {
    expect(LOOP).toEqual({ decideDays: 10, aiDecideDays: 5, payment: 186, cardFee: 25 });
  });

  it('plants five wrong lines in the AI draft to the made-up credit union\'s member: promises and leaks', () => {
    const spot = step('human-in-the-loop', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /We guarantee/.test(l.text) && l.text.includes(usd(LOOP.payment))).wrong).toBe(true);
    expect(spot.lines.find((l) => l.text.includes(`${LOOP.aiDecideDays} business days`)).wrong).toBe(true);
    expect(stepText(spot)).toMatch(/Ambersett Credit Union/);
  });

  it('takes the fixed reply, and turns down the AI draft\'s promises and leaks', () => {
    const write = step('human-in-the-loop', 'fix-the-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(spotText('human-in-the-loop'), write).ok).toBe(false);
    expect(write.model).toContain(`${LOOP.decideDays} business days`);
    expect(checkRewrite(write.model.replace(`${LOOP.decideDays} business days`, `${LOOP.aiDecideDays} business days`), write).ok).toBe(false);
  });

  it('takes a reply to the manager at the made-up bookkeeping firm that keeps a person approving', () => {
    const write = step('human-in-the-loop', 'answer-your-manager');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(JSON.stringify(step('human-in-the-loop', 'ticket'))).toMatch(/Thrushcombe Bookkeeping \(a made-up/);
  });

  it('offers the review checklist for this edition as a download', () => {
    const build = step('human-in-the-loop', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-it-leaves-the-team.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/BEFORE IT LEAVES THE TEAM/);
    expect(page).toMatch(/Finance Edition, Tutorial 5/);
  });
});

describe('Tutorial 6: numbers you sign off on (the sector tutorial)', () => {
  it('quotes the figures FACTS computes from the made-up pack, extract and expense summary', () => {
    const { example: e, pack: p, extract: x, ticket: k, print: r } = NUMBERS;
    expect(NUMBERS.client).toEqual({ months: 18 });
    // The worked example of a percentage change on the right and the wrong base
    expect([e.change, e.wrongBase, e.inDollars]).toEqual([((e.to - e.from) / e.from) * 100, ((e.to - e.from) / e.to) * 100, e.inThousands * 1000]);
    // The management pack: budgets, signs and the wrong base
    expect(p.revenue - p.revenueBudget).toBe(p.revenueOver);
    expect(Math.round(((p.payroll - p.payrollSeptember) / p.payrollSeptember) * 100)).toBe(p.payrollChange);
    expect(p.freight - p.freightBudget).toBe(p.freightOver);
    expect((p.freightOver / p.freightBudget) * 100).toBe(p.freightOverPct);
    expect(Math.round((p.freightOver / p.freight) * 1000) / 10).toBe(p.freightWrongBasePct);
    expect(p.marketingBudget - p.marketing).toBe(p.marketingUnder);
    expect(p.repairs - p.repairsBudget).toBe(p.repairsOver);
    expect(p.payroll + p.freight + p.marketing + p.repairs).toBe(p.costs);
    expect(p.costs - p.costsBudget).toBe(p.costsOver);
    // The extract to tie out: a credit note the AI added instead of taking away
    expect(x.aiTotal - x.total).toBe(x.aiOverstated);
    expect(x.creditNote * 2).toBe(x.aiOverstated);
    expect(x.total - x.budget).toBe(x.overBudget);
    expect(x.total - x.september).toBe(x.rise);
    expect([(x.rise / x.september) * 100, (x.rise / x.total) * 100]).toEqual([x.change, x.wrongBaseChange]);
    // The ticket and the Build it step's expense summary
    expect(k.shippingActual - k.shippingBudget).toBe(k.shippingOver);
    expect(r.actual - r.budget).toBe(r.overBudget);
    expect(Math.round(((r.actual - r.october) / r.october) * 1000) / 10).toBe(r.change);
    expect(Math.round(r.eurAmount * r.eurRate * 100) / 100).toBe(r.eurInDollars);
  });

  it('plants commentary with a flipped sign, mixed periods, the wrong base and an invented cause', () => {
    const spot = step(SECTOR, 'check-the-ai');
    const { pack: p } = NUMBERS;
    expect(spot.reasons).toEqual(['Flips a sign: over budget or under', 'Compares the wrong periods', 'Puts a percentage on the wrong base', 'Gives a cause nobody confirmed']);
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    const line = (re) => spot.lines.find((l) => re.test(l.text));
    expect([line(/Marketing/).wrong, line(/Marketing/).reason]).toEqual([true, 0]);
    expect([line(/Payroll/).wrong, line(/Payroll/).reason]).toEqual([true, 1]);
    expect([line(new RegExp(`${p.freightWrongBasePct}%`)).wrong, line(/Freight/).reason]).toEqual([true, 2]);
    expect([line(/storm/).wrong, line(/storm/).reason]).toEqual([true, 3]);
    expect(line(/^Revenue/).wrong).toBeFalsy();
    expect(line(/In total/).text).toContain(usd(p.costsOver));
    expect(stepText(spot)).toMatch(/Tallowmere Outdoor Supply/);
  });

  it('ties out the extract on the right base, and turns down the AI\'s total and the wrong base', () => {
    const qs = step(SECTOR, 'tie-out-extract').questions;
    const { extract: x } = NUMBERS;
    expect([x.total, x.aiOverstated, x.overBudget, x.change, x.wrongBaseChange].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true, true]);
    expect(['$13,000', '13,000'].map((v) => checkAnswer(qs[0], v))).toEqual([true, true]);
    expect(checkAnswer(qs[0], String(x.aiTotal))).toBe(false);
    expect(checkAnswer(qs[2], '-500')).toBe(false);
    expect(checkAnswer(qs[3], '20')).toBe(false);
    expect(checkAnswer(qs[3], '25%')).toBe(true);
  });

  it('takes a client email that explains and hands the question on, and turns down advice, promises and forecasts', () => {
    const write = step(SECTOR, 'client-email');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    expect(write.source).toMatch(/You should definitely/);
    // Honest wording passes; advice, a promise or a forecast added to the model does not
    for (const extra of [' I would be happy to help with anything else.', ' We can\'t guarantee any return.', ' Nobody can say whether rates will go up.']) {
      expect([extra, checkRewrite(write.model + extra, write).ok]).toEqual([extra, true]);
    }
    for (const extra of [' You should move your savings now.', ' The certificate is the best option for you.', ' Rates are going to fall, so lock in now.']) {
      expect([extra, checkRewrite(write.model + extra, write).ok]).toEqual([extra, false]);
    }
  });

  it('walks the close-tonight ticket at the made-up manufacturer to a tied-out, owner-confirmed commentary', () => {
    const ticket = step(SECTOR, 'ticket');
    const text = JSON.stringify(ticket);
    expect(text).toMatch(/Varrowby Packaging \(a made-up manufacturer/);
    expect(ticket.nodes.done.end).toBe(true);
    expect(ticket.nodes['too-soon'].end).toBe('retry');
    for (const n of [NUMBERS.ticket.shippingActual, NUMBERS.ticket.shippingBudget, NUMBERS.ticket.shippingOver]) expect([n, text.includes(usd(n))]).toEqual([n, true]);
  });

  it('offers the made-up expense summary and the tie-out check as downloads', () => {
    const build = step(SECTOR, 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-expense-summary.txt', 'commentary-tie-out-check.txt']);
    const summary = build.downloads[0].content();
    expect(summary).toMatch(/TOLLQUIST PRINT CO\./);
    for (const n of [NUMBERS.print.actual, NUMBERS.print.budget, NUMBERS.print.october]) expect([n, summary.includes(n.toLocaleString('en-US'))]).toEqual([n, true]);
    expect(build.downloads[1].content()).toMatch(/TIE-OUT CHECK/);
    expect(build.body).toMatch(/made[- ]up/i);
    expect(build.body).toMatch(/approved/);
  });
});

describe('Tutorial 7: make the case', () => {
  it('quotes the core\'s figures, as the measurements are the core\'s', () => {
    expect(CASE).toBe(CORE_CASE);
    const qs = step('make-the-case', 'time-saved').questions;
    expect([CASE.todayAvg, CASE.trialAvg, CASE.savedPerReport, CASE.savedPerMonthHours, CASE.overstatedHours].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true, true]);
  });

  it('swaps the worked case for a made-up insurer\'s claims summaries, with five planted claims', () => {
    const spot = step('make-the-case', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /cut two analyst jobs/.test(l.text)).wrong).toBe(true);
    expect(stepText(spot)).toMatch(/Corriveen Insurance/);
    expect(stepText(step('make-the-case', 'time-saved'))).toMatch(/Corriveen Insurance \(a made-up insurer\)/);
  });

  it('swaps the clinic ticket for a made-up distributor\'s accounts payable team', () => {
    const text = JSON.stringify(step('make-the-case', 'ticket'));
    expect(text).toMatch(/Larchholt Distribution \(a made-up/);
    expect(text).toMatch(/accounts payable/);
    expect(text).not.toMatch(/patient|tax[- ]deductible/i);
  });

  it('offers the one-page use-case template for this edition, the course\'s show-it piece', () => {
    const build = step('make-the-case', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['one-page-ai-use-case.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Finance Edition, Tutorial 7/);
    for (const part of ['The problem', 'How long it takes today', 'The pilot', 'The checks', 'Who reviews, and what stays human', 'How we will know it works']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/A person decides/);
  });
});
