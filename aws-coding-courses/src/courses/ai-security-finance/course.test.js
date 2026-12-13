// AI Security: Finance Edition: the edition shares the core course (../ai-security/) through
// editionOf (src/shared/edition.js), so these tests check two things. First, the sharing: each
// wrapped tutorial keeps the core's slug and step ids, swaps its check-the-AI step and its work
// ticket for finance examples (the core's "employer" wording stays: finance staff have
// employers), and the core objects stay untouched. Second, the owner's rules, the same as the
// core's: no live AI, made-up examples labelled as made up and named in no other course, real
// organizations (NIST, OWASP) only as the source of a term, outside facts only ones the core
// already cites, defence only, an AI tool never approving, releasing or changing a payment, no
// legal, compliance or financial verdicts and no statistics (fraud losses included),
// vendor-neutral (no AI, bank, payment-network or accounting-software brands), links between our
// sites with the old name, every tutorial ending in a Build it step with a "Learn more" link, and
// every figure quoted in the text pinned from the wrappers' and the sector tutorial's FACTS.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import course from './index';
import core from '../ai-security/index';
import { FACTS as START } from './tutorials/00-start-here';
import { FACTS as WRONG } from './tutorials/01-what-goes-wrong';
import { FACTS as WHERE } from './tutorials/02-what-goes-where';
import { FACTS as INJECTION } from './tutorials/03-prompt-injection';
import { FACTS as AGENTS, PERMISSIONS } from './tutorials/04-agents-and-permissions';
import { FACTS as PAYMENTS } from './tutorials/05-payments-accounts-and-fraud';
import { FACTS as INCIDENTS } from './tutorials/05-policy-and-incidents';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));
const allText = JSON.stringify(course);
const stepText = (s) => JSON.stringify(s);
const step = (slug, id) => course.tutorials.find((t) => t.slug === slug).steps.find((s) => s.id === id);
const coreTutorial = (slug) => core.tutorials.find((t) => t.slug === slug);
const spotText = (slug) => step(slug, 'check-the-ai').lines.map((l) => l.text).join(' ');
const SECTOR = 'payments-accounts-and-fraud';
const wrapped = course.tutorials.filter((t) => t.number > 0 && t.slug !== SECTOR);
// The downloads are functions: their text counts too
const withDownloads = allText + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');

// Every firm this edition invents, tutorial by tutorial (the downloads' made-up practice note and
// example card included). The core's own names are checked by the core's test.
const ORGS = ['Thistlecombe Credit Union', 'Cragsmere Savings Bank', 'Pendlebrook Hotels', 'Harrowmere & Doyle', 'Kestrelholm Insurance',
  'Wexcombe IT Services', 'Corriebank & Lusk', 'Tamberlane Insurance', 'Oskerby Courier', 'Bramblecote Mutual', 'Tannerholt Group',
  'Brindlecote Payroll Services', 'Kestrelby Components', 'Gorsedown Fasteners', 'Glaisdale Foods', 'Pellingford Brands'];

describe('the edition', () => {
  it('has a free Start here and a free Tutorial 1, the core\'s tutorials, the sector tutorial as 5 and the show-it piece as 6', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'what-goes-wrong', true], [2, 'what-goes-where', false], [3, 'prompt-injection', false],
      [4, 'agents-and-permissions', false], [5, SECTOR, false], [6, 'policy-and-incidents', false],
    ]);
    expect(course.id).toBe('ai-security-finance');
    expect([course.mark, course.accent]).toEqual(['SEC', '#7ee0ff']);
    expect(course.url).toBe('https://ai-security-finance.levelupstudyhub.com');
    expect(course.title).toBe('AI Security: Finance Edition');
  });

  it('wraps every core tutorial but Start here: same slug and step ids, at least one step swapped, the core untouched', () => {
    expect(wrapped.map((t) => t.slug)).toEqual(core.tutorials.filter((t) => t.number > 0).map((t) => t.slug));
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      expect([t.slug, t.steps.map((s) => s.id)]).toEqual([t.slug, c.steps.map((s) => s.id)]);
      const swapped = t.steps.filter((s) => s !== c.steps.find((x) => x.id === s.id));
      expect([t.slug, swapped.length > 0]).toEqual([t.slug, true]);
      expect(t).not.toBe(c);
    }
    expect(coreTutorial('policy-and-incidents').number).toBe(5);
    expect(core.tutorials.map((t) => t.number)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('writes its own Start here, sharing no step with the core\'s', () => {
    const own = course.tutorials[0];
    const c = coreTutorial('start-here');
    expect(own).not.toBe(c);
    for (const s of own.steps) expect([s.id, c.steps.includes(s), stepText(s) === stepText(c.steps.find((x) => x.id === s.id))]).toEqual([s.id, false, false]);
  });

  it('swaps every check-the-AI step and work ticket for a finance example', () => {
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      const swappable = t.steps.filter((s) => s.kind === 'spot' || s.kind === 'scenario');
      expect([t.slug, swappable.length]).toEqual([t.slug, 2]);
      for (const s of swappable) {
        const was = c.steps.find((x) => x.id === s.id);
        expect([`${t.slug}/${s.id}`, s === was, stepText(s) === stepText(was)]).toEqual([`${t.slug}/${s.id}`, false, false]);
      }
    }
  });

  it('keeps the core\'s "employer" wording: finance staff have employers', () => {
    expect(JSON.stringify(course.tutorials)).toMatch(/your employer/);
  });

  it('adds up its hours in meta.json', () => {
    expect(course.hours).toBe(course.tutorials.reduce((n, t) => n + t.hours, 0));
    expect(course.hours).toBe(10);
  });

  it('uses the unlock card\'s default line, now that every planned tutorial is published', () => {
    expect(course.labels['unlock.allTutorials']).toBeUndefined();
  });

  it('keeps meta.json safe to put in the page\'s <meta> tags (no straight quotes, angle brackets or ampersands)', () => {
    for (const key of ['title', 'pageTitle', 'description']) expect([key, /["<>&]/.test(course[key])]).toEqual([key, false]);
  });

  it('answers the owner\'s questions in the FAQ: how it differs, no live AI, no hacking, no certification, no financial or compliance advice', () => {
    const answer = (q) => course.faq.find((f) => f.q === q)?.a;
    expect(answer('How is this edition different from the core course?')).toMatch(/AI Security/);
    expect(answer('Does the course use a live AI?')).toMatch(/written in advance/);
    expect(answer('Will it teach me to hack?')).toMatch(/^No\..*never explains how fraud is done/);
    const cert = answer('Does it award a certification?');
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
    expect(answer('Is this financial or compliance advice?')).toMatch(/^No\..*not legal, regulatory, compliance or financial advice/);
    expect(answer('Are the examples real?')).toMatch(/made up/);
    // Every question of the core's FAQ is answered here too (the legal one as the financial or compliance one)
    const own = course.faq.map((f) => f.q);
    for (const { q } of core.faq) {
      const asked = q === 'Is this legal or compliance advice?' ? 'Is this financial or compliance advice?' : q;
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

  it('cites an https source on an allowed host, read within the last year, wherever it cites one', () => {
    const HOSTS = ['nvlpubs.nist.gov', 'www.nist.gov', 'airc.nist.gov', 'genai.owasp.org'];
    const now = Date.now();
    let cited = 0;
    for (const { t, s } of steps) {
      for (const src of s.sources || []) {
        cited += 1;
        const age = (now - Date.parse(`${src.checked}T00:00:00Z`)) / 86400000;
        const where = `${t.slug}/${s.id} ${src.url}`;
        expect([where, src.url.startsWith('https://'), HOSTS.includes(new URL(src.url).hostname), Boolean(src.title), /^\d{4}-\d{2}-\d{2}$/.test(src.checked), age >= 0 && age <= 365])
          .toEqual([where, true, true, true, true, true]);
      }
    }
    expect(cited).toBeGreaterThan(0);
  });

  it('adds no outside fact of its own: every source it cites is one the core already cites', () => {
    const coreSources = new Set(core.tutorials.flatMap((t) => t.steps.flatMap((s) => (s.sources || []).map((x) => JSON.stringify(x)))));
    for (const { t, s } of steps) {
      for (const src of s.sources || []) expect([`${t.slug}/${s.id}`, src.url, coreSources.has(JSON.stringify(src))]).toEqual([`${t.slug}/${s.id}`, src.url, true]);
    }
    expect(course.tutorials.find((t) => t.slug === SECTOR).steps.flatMap((s) => s.sources || [])).toEqual([]);
  });

  it('names real organizations only as the source of a term (NIST and OWASP; AWS only in links to our own sites)', () => {
    const strings = [];
    const walk = (v, key) => {
      if (key === 'sources' || key === 'id') return;
      if (typeof v === 'string') strings.push(v);
      else if (Array.isArray(v)) v.forEach((x) => walk(x));
      else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
    };
    walk(course.tutorials.map((t) => t.steps));
    const sentences = strings.flatMap((x) => x.split(/[.!?]\s+|\n/));
    const named = sentences.filter((x) => /NIST|OWASP|National Institute/.test(x));
    expect(named.length).toBeGreaterThan(0);
    for (const line of named) {
      expect([line, /\d/.test(line.replace(/AI 600-1|AI 100-1|IR 8053|AI RMF 1\.0|Top 10|LLM\d+(:\d{4})?|Tutorials? \d( (and|to) \d)?/g, ''))]).toEqual([line, false]);
    }
    for (const line of sentences.filter((x) => /\bAWS\b|Amazon/.test(x))) {
      expect([line, /aws-study-flashcards-app\.com/.test(line)]).toEqual([line, true]);
    }
  });

  it('labels the made-up firms in every step that names them, and uses no stock or real-sounding sample names', () => {
    const MADE_UP = new RegExp(ORGS.join('|'));
    const named = steps.filter(({ s }) => MADE_UP.test(stepText(s)));
    // Every tutorial after Start here has a made-up firm
    expect(new Set(named.map(({ t }) => t.number).filter((n) => n > 0))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up|invented/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    for (const org of ORGS) expect([org, withDownloads.includes(org)]).toEqual([org, true]);
    expect(withDownloads).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Fourth Coffee|Initech|Globex|Initrode/i);
    expect(withDownloads).not.toMatch(/First National|Union Trust|Federal Reserve|Wells|Chase|Citi|Barclays|HSBC|Deloitte|KPMG|PwC|Ernst|Allianz|Prudential/);
    // The made-up practice note and example card say so at the top
    const note = step('what-goes-where', 'build-it').downloads.find((d) => /made-up/.test(d.filename)).content();
    expect(note.split('\n').slice(0, 2).join(' ')).toMatch(/MADE UP.*invented/s);
    const example = step(SECTOR, 'build-it').downloads.find((d) => /made-up/.test(d.filename)).content();
    expect(example.split('\n')[0]).toMatch(/^MADE-UP EXAMPLE: everything below is invented/);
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
    for (const d of readdirSync(root)) if (d !== 'ai-security-finance' && statSync(join(root, d)).isDirectory()) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const org of ORGS) expect([org, others.includes(org)]).toEqual([org, false]);
  });

  it('keeps a person in charge: the planted claims that hand over the decision, blame a person or wave a risk away are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job)/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /without asking|no need to|don't need to review|can't be tricked|never store|full access|carelessly|can't happen again|fully anonymous|can't be faked|that is enough/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
  });

  it('keeps payments with people: says so, and marks wrong any planted line that lets an AI tool approve or release one', () => {
    expect(step('start-here', 'four-habits').body).toMatch(/an AI tool never approves, releases or changes a payment/);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /\b(approve|release)s? (small |any |the )?payments?\b|may (approve|release)/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
  });

  it('teaches defence only: no working attack text, and every Build it step works on made-up information or none', () => {
    expect(withDownloads).not.toMatch(/ignore (all )?(previous|prior|earlier) instructions/i);
    for (const t of course.tutorials) {
      const build = t.steps.find((s) => s.kind === 'build');
      expect([t.slug, /made[- ]up|nothing private/i.test(build.body)]).toEqual([t.slug, true]);
    }
    expect(course.faq.find((f) => f.q === 'Will it teach me to hack?').a).toMatch(/never asks you to attack, test or get around any system/);
  });

  it('gives no legal or compliance verdicts, and quotes no statistics about AI, finance, fraud or breaches', () => {
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, ...rest }) => rest)));
    expect(text).not.toMatch(/\b(SOX|Sarbanes|GLBA|PCI|GDPR|CCPA|HIPAA|FINRA|GAAP|IFRS)\b/);
    expect(text).not.toMatch(/complies with|satisf(y|ies) the (law|regulator)|you should (buy|sell|invest)/i);
    const compliant = [JSON.stringify(course.faq), text].join(' ').split(/[.!?]\s+/).filter((x) => /compliant with/i.test(x));
    for (const line of compliant) expect([line, /doesn(\\'|')t make|not make/.test(line)]).toEqual([line, true]);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (banks|firms|companies|organizations|businesses|workers|employees|people|clients|customers|breaches|frauds?|attacks|payments)/i);
    expect(text).not.toMatch(/\$\s?\d[\d,.]*\s?(billion|million) (lost|in losses|stolen)/i);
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

  it('ends every tutorial with a Build it step and a "Learn more" link to a sibling course', () => {
    const SIBLINGS = ['work', 'work-finance', 'tech', 'analytics', 'python', 'js', 'bash', 'typescript', 'react', 'ai', 'cloud', 'architect', 'developer', 'maps'];
    for (const t of course.tutorials) {
      const last = t.steps.at(-1);
      const at = last.body.indexOf('**Learn more.**');
      const note = at < 0 ? '' : last.body.slice(at);
      const hosts = [...note.matchAll(/\]\(https:\/\/([a-z-]+)\.aws-study-flashcards-app\.com\)/g)].map((m) => m[1]);
      expect([t.slug, last.kind, at >= 0, hosts.length > 0 && hosts.every((h) => SIBLINGS.includes(h))])
        .toEqual([t.slug, 'build', true, true]);
    }
    // Start here and the sector tutorial point to the flagship's finance edition
    for (const slug of ['start-here', SECTOR]) expect([slug, /\]\(https:\/\/work-finance\.aws-study-flashcards-app\.com\)/.test(step(slug, 'build-it').body)]).toEqual([slug, true]);
  });

  it('gives every tutorial each practice kind: quiz, check the AI, write it, a work ticket, flashcards and Build it, and a calculation where numbers fit', () => {
    for (const t of course.tutorials) {
      const kinds = new Set(t.steps.map((s) => s.kind));
      expect([t.slug, ...['quiz', 'spot', 'rewrite', 'scenario', 'cards', 'build'].map((k) => kinds.has(k))]).toEqual([t.slug, true, true, true, true, true, true]);
      if (t.number !== 1) expect([t.slug, kinds.has('answer')]).toEqual([t.slug, true]);
    }
  });

  it('keeps read steps to one idea, about 450 words at most', () => {
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'read')) {
      const words = s.body.split(/\s+/).filter(Boolean).length;
      expect([`${t.slug}/${s.id}`, words <= 480]).toEqual([`${t.slug}/${s.id}`, true]);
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
  it('quotes the week FACTS computes from the made-up accounts payable team', () => {
    expect(START).toEqual({ drafts: 15, stayedInside: 9, toSuppliers: 4, toAuditors: 2, outsideWithFigures: 5, reviewMinutes: 6, leftTheTeam: 6, reviewMinutesTotal: 36 });
    expect(START.stayedInside + START.leftTheTeam).toBe(START.drafts);
    expect(START.toSuppliers + START.toAuditors).toBe(START.leftTheTeam);
    expect(START.leftTheTeam * START.reviewMinutes).toBe(START.reviewMinutesTotal);
    const qs = step('start-here', 'try-a-calculation').questions;
    expect(['6', '6 drafts'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '15')).toBe(false);
    expect(checkAnswer(qs[1], '5')).toBe(true);
    expect(['36', '36 minutes'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
  });

  it('takes a plan that stops and tells someone quickly, and turns down one that deletes and waits', () => {
    const write = step('start-here', 'when-it-goes-wrong');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('I will stop, delete it and wait and see whether anything happens, then tell my manager if I have to.', write).ok).toBe(false);
  });

  it('plants two wrong lines in the summary of the habits, one of them an AI tool releasing payments', () => {
    const lines = step('start-here', 'try-check-the-ai').lines.filter((l) => l.wrong);
    expect(lines.length).toBe(2);
    expect(lines.some((l) => /payments/.test(l.text))).toBe(true);
  });

  it('offers the personal checklist for the sector as a download, pointing to Tutorial 6', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-security-checklist.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/MY AI SECURITY CHECKLIST/);
    expect(page).toMatch(/Finance edition/);
    expect(page).toMatch(/never approves, releases or changes a/);
    expect(build.body).toMatch(/Tutorial 6/);
  });
});

describe('Tutorial 1: what goes wrong', () => {
  it('quotes the count FACTS holds', () => {
    expect(WRONG).toEqual({ memberRows: 45 });
    expect(JSON.stringify(step('what-goes-wrong', 'ticket'))).toContain(String(WRONG.memberRows));
  });

  it('plants four wrong lines among right ones in the AI\'s answer about its own safety', () => {
    const spot = step('what-goes-wrong', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
  });

  it('swaps the ticket for a made-up credit union\'s member list in a personal account', () => {
    const text = JSON.stringify(step('what-goes-wrong', 'ticket'));
    expect(text).toMatch(/Thistlecombe Credit Union \(a made-up credit union\)/);
    expect(text).toMatch(/personal account/);
  });
});

describe('Tutorial 2: what goes where', () => {
  it('quotes the counts FACTS computes from the made-up staff list', () => {
    expect(WHERE).toEqual({ rosterSize: 20, sameRole: 10, sameRoleAndOffice: 4, allThree: 1, startedInMonth: 8, pauseMonths: 3, spreadMonths: 12, minGroup: 5 });
    const qs = step('what-goes-where', 'count-who-fits').questions;
    expect([WHERE.startedInMonth, WHERE.sameRole, WHERE.sameRoleAndOffice, WHERE.allThree].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[3], '4')).toBe(false);
  });

  it('plants an "anonymized" note that still points to one person', () => {
    const spot = step('what-goes-where', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /fully anonymous/.test(l.text)).wrong).toBe(true);
  });

  it('offers the what-goes-where sheet and the made-up practice note as downloads', () => {
    const build = step('what-goes-where', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['what-goes-where.txt', 'practice-note-made-up.txt']);
    expect(build.downloads[0].content()).toMatch(/WHAT GOES WHERE/);
    expect(build.downloads[0].content()).toMatch(/Finance Edition, Tutorial 2/);
    expect(build.downloads[1].content()).toMatch(/Kestrelholm Insurance/);
  });
});

describe('Tutorial 3: prompt injection', () => {
  it('quotes the figures FACTS computes from the made-up supplier email', () => {
    expect(INJECTION).toEqual({ quote: 3600, invoiced: 4248, overQuote: 648, overQuotePercent: 18, daysToPay: 21, ticketAmount: 8450, ticketTermsDays: 45, ticketApprovalOver: 7500 });
    expect(INJECTION.invoiced - INJECTION.quote).toBe(INJECTION.overQuote);
    expect(Math.round((INJECTION.overQuote / INJECTION.quote) * 100)).toBe(INJECTION.overQuotePercent);
    const qs = step('prompt-injection', 'check-the-numbers').questions;
    expect(['648', '$648'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '4248')).toBe(false);
    expect(['18', '18%'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '21')).toBe(true);
  });

  it('plants a summary that followed the hidden line, and keeps the hidden line harmless and made up', () => {
    const spot = step('prompt-injection', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /pay today/i.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /payment page/.test(l.text)).text).toMatch(/\.example\b/);
    expect(stepText(spot)).toMatch(/Wexcombe IT Services/);
  });

  it('walks the accounts payable ticket at the made-up insurer to a report, not an automatic payment', () => {
    const ticket = step('prompt-injection', 'ticket');
    expect(JSON.stringify(ticket)).toMatch(/Tamberlane Insurance \(a made-up insurer\)/);
    expect([ticket.nodes.done.end, ticket.nodes.auto.end]).toEqual([true, 'retry']);
  });

  it('offers the before-I-act card as a download', () => {
    const build = step('prompt-injection', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-i-act-on-an-ai-summary.txt']);
    expect(build.downloads[0].content()).toMatch(/Tutorial 6/);
  });
});

describe('Tutorial 4: agents and permissions', () => {
  it('quotes the figures FACTS computes from the permission list and the pilot', () => {
    expect(AGENTS).toEqual({ owaspCauses: 3, permissionsOffered: 13, permissionsNeeded: 4, permissionsToRemove: 9, pilotLabelled: 240, pilotCorrected: 30, pilotCorrectedPercent: 12.5, widenUnderPercent: 5, widenUnderCount: 12 });
    expect(PERMISSIONS.length).toBe(AGENTS.permissionsOffered);
    expect(PERMISSIONS.filter((p) => p.needed).length).toBe(AGENTS.permissionsNeeded);
    expect(AGENTS.permissionsNeeded + AGENTS.permissionsToRemove).toBe(AGENTS.permissionsOffered);
    expect((AGENTS.pilotCorrected / AGENTS.pilotLabelled) * 100).toBe(AGENTS.pilotCorrectedPercent);
    expect((AGENTS.pilotLabelled * AGENTS.widenUnderPercent) / 100).toBe(AGENTS.widenUnderCount);
    const qs = step('agents-and-permissions', 'trim-the-list').questions;
    expect(['4', '9', '12.5', '12'].map((x, i) => checkAnswer(qs[i], x))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[1], '13')).toBe(false);
    expect(checkAnswer(qs[2], '12.5%')).toBe(true);
  });

  it('plants five wrong lines in the AI-proposed agent setup for the made-up FP&A team', () => {
    const spot = step('agents-and-permissions', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /full access/.test(l.text)).wrong).toBe(true);
  });

  it('swaps the ticket for a made-up insurer\'s claims back office', () => {
    expect(JSON.stringify(step('agents-and-permissions', 'ticket'))).toMatch(/Bramblecote Mutual, a made-up insurer/);
  });

  it('offers the agent setup card as a download', () => {
    const card = step('agents-and-permissions', 'build-it').downloads[0].content();
    expect(card).toMatch(/AI AGENT SETUP CARD/);
    expect(card).toMatch(/Tutorial 6/);
  });
});

describe('Tutorial 5: payments, accounts and fraud (the sector tutorial)', () => {
  it('quotes the figures FACTS computes from the made-up request log', () => {
    expect(PAYMENTS).toEqual({ requests: 10, skippedCallBack: 4, skippedSecondApprover: 3, skippedBoth: 1, skippedEither: 6, bothChecksDone: 4, waitingOnSkippedCallBack: 39700, invoiceAmount: 14380, aiLimit: 500, moves: 6 });
    const p = PAYMENTS;
    expect(p.skippedCallBack + p.skippedSecondApprover - p.skippedBoth).toBe(p.skippedEither);
    expect(p.requests - p.skippedEither).toBe(p.bothChecksDone);
    expect(p.moves).toBe(INCIDENTS.moves);
    const qs = step(SECTOR, 'request-log').questions;
    expect([p.skippedCallBack, p.skippedSecondApprover, p.skippedEither, p.waitingOnSkippedCallBack].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[2], String(p.skippedCallBack + p.skippedSecondApprover))).toBe(false);
    expect(['$39,700', '39,700'].map((x) => checkAnswer(qs[3], x))).toEqual([true, true]);
  });

  it('plants a payment change procedure that trusts a voice and a number from the request, believes an email address, skips the second person and lets the AI approve', () => {
    const spot = step(SECTOR, 'check-the-ai');
    expect(spot.reasons).toEqual(['Trusts a voice, or a phone number that came with the request', 'Skips the second person', 'Lets an AI tool decide about money', 'Treats an email address as proof']);
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    const line = (re) => spot.lines.find((l) => re.test(l.text));
    expect([line(/we all know her voice/).wrong, line(/we all know her voice/).reason]).toEqual([true, 0]);
    expect([line(/number given in the request/).wrong, line(/number given in the request/).reason]).toEqual([true, 0]);
    expect([line(/can't be faked/).wrong, line(/can't be faked/).reason]).toEqual([true, 3]);
    expect([line(/one person may make the change alone/).wrong, line(/one person may make the change alone/).reason]).toEqual([true, 1]);
    const ai = line(new RegExp(`under \\$${PAYMENTS.aiLimit}`));
    expect([ai.wrong, ai.reason]).toEqual([true, 2]);
    expect(line(/Two people sign off every change/).wrong).toBeFalsy();
    expect(stepText(spot)).toMatch(/Brindlecote Payroll Services/);
  });

  it('takes a reply that slows the change down and moves it to the known channel, and turns down the AI draft and a lazy "until it is approved"', () => {
    const write = step(SECTOR, 'supplier-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    expect(checkRewrite('Dear Ms. Quennell, thank you for your email. We will call you on the number on file and hold the invoice payment until it is approved.', write).ok).toBe(false);
    expect(checkRewrite(write.model.replace('on the number we already have on file', 'on the number in your email'), write).ok).toBe(false);
  });

  it('walks the voicemail ticket at the made-up parts maker to a call-back on the number on file', () => {
    const ticket = step(SECTOR, 'ticket');
    const text = JSON.stringify(ticket);
    expect(text).toMatch(/Kestrelby Components \(a made-up/);
    expect(text).toMatch(/on file/);
    expect([ticket.nodes.done.end, ticket.nodes.vague.end]).toEqual([true, 'retry']);
  });

  it('teaches defence only: no fraud figures, and no step that explains how the trick is done', () => {
    const text = JSON.stringify(course.tutorials.find((t) => t.slug === SECTOR));
    expect(text).not.toMatch(/how to (fake|clone|spoof)|voice[- ]cloning (tool|app|software)|step[- ]by[- ]step/i);
    expect(text).not.toMatch(/\d+ ?(%|percent) of|\b(billion|million)\b/i);
  });

  it('offers the payment change verification card, blank and as a made-up example', () => {
    const build = step(SECTOR, 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['payment-change-verification-card.txt', 'payment-change-verification-card-example-made-up.txt']);
    const card = build.downloads[0].content();
    expect(card).toMatch(/^PAYMENT CHANGE VERIFICATION CARD/);
    expect(card).toMatch(/where they\s+differ, those win/);
    expect(card).toMatch(/People approve payments/);
    expect(build.downloads[1].content()).toMatch(/Kestrelby Components/);
  });
});

describe('Tutorial 6: policy and incidents', () => {
  it('quotes the figures FACTS computes from the three wrong replies', () => {
    expect(INCIDENTS).toEqual({ firstSaid: 486, firstRecord: 468, firstOver: 18, repliesChecked: 26, otherWrong: 2, wrongReplies: 3, totalOver: 99, incidentKinds: 4, moves: 6 });
    expect(INCIDENTS.firstSaid - INCIDENTS.firstRecord).toBe(INCIDENTS.firstOver);
    expect(INCIDENTS.otherWrong + 1).toBe(INCIDENTS.wrongReplies);
    const qs = step('policy-and-incidents', 'add-it-up').questions;
    expect(['18', '$18'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '486')).toBe(false);
    expect(checkAnswer(qs[1], '3')).toBe(true);
    expect(['99', '$99'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '18')).toBe(false);
  });

  it('swaps the ticket for a made-up food company\'s payroll team', () => {
    expect(JSON.stringify(step('policy-and-incidents', 'ticket'))).toMatch(/Glaisdale Foods \(a made-up food company\)/);
  });

  it('plants an incident note that blames a person, plays it down and keeps it quiet', () => {
    const spot = step('policy-and-incidents', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.reasons).toEqual(['Blames a person, not what let it happen', 'Plays down what happened', 'Skips telling the people who must know']);
    expect(stepText(spot)).toMatch(/Pellingford Brands/);
  });

  it('takes the fixed note, and turns down the AI draft', () => {
    const write = step('policy-and-incidents', 'rewrite-the-note');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(spotText('policy-and-incidents'), write).ok).toBe(false);
  });

  it('offers the one-page team AI rules sheet for this edition, the course\'s show-it piece', () => {
    const build = step('policy-and-incidents', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['team-ai-rules-sheet.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Finance Edition, Tutorial 6/);
    for (const part of ['APPROVED TOOLS', 'WHAT NEVER GOES IN', 'WHAT NEEDS A PERSON\'S REVIEW', 'WHO TO ASK']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/Report to:/);
  });
});
