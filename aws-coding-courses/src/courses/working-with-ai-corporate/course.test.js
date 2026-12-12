// Working with AI: Corporate Edition: the edition shares the core course (../working-with-ai/)
// through editionOf (src/shared/edition.js), so these tests check two things. First, the sharing:
// each wrapped tutorial keeps the core's slug and step ids and swaps at least one step for a
// company example (its work ticket and every check-the-AI step), and the core objects stay
// untouched. Second, the owner's rules, the same as the core's: no live AI, made-up examples
// labelled as made up and named in no other course, real organizations (NIST, OWASP) only as the
// source of a term, outside facts only ones the core already cites, vendor-neutral (no AI,
// office-suite, chat, CRM or HR-software brands), no legal, employment-law or HR-compliance
// verdicts and no statistics, a person deciding about people, links between our sites with the
// old name, every tutorial ending in a Build it step with a "Learn what the AI ..." link, and every
// figure quoted in the text pinned from the wrappers' and the sector tutorial's FACTS.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import course from './index';
import core from '../working-with-ai/index';
import { FACTS as WORKS } from './tutorials/01-how-ai-works';
import { FACTS as LEARN } from './tutorials/02-learn-with-ai';
import { FACTS as ASK } from './tutorials/03-ask-for-useful-work';
import { FACTS as READ } from './tutorials/04-read-what-the-ai-did';
import { FACTS as LOOP } from './tutorials/05-human-in-the-loop';
import { FACTS as PEOPLE } from './tutorials/06-meetings-reports-and-people';
import { FACTS as CASE } from './tutorials/06-make-the-case';
import { FACTS as CORE_CASE } from '../working-with-ai/tutorials/06-make-the-case';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));
const allText = JSON.stringify(course);
const stepText = (s) => JSON.stringify(s);
const step = (slug, id) => course.tutorials.find((t) => t.slug === slug).steps.find((s) => s.id === id);
const coreTutorial = (slug) => core.tutorials.find((t) => t.slug === slug);
const spotText = (slug, id = 'check-the-ai') => step(slug, id).lines.map((l) => l.text).join(' ');
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const days = (from, to) => Math.round((Date.parse(`${to} 00:00 UTC`) - Date.parse(`${from} 00:00 UTC`)) / 86400000);
const SECTOR = 'meetings-reports-and-people';
const wrapped = course.tutorials.filter((t) => t.number > 0 && t.slug !== SECTOR);
// The downloads are functions: their text counts too
const withDownloads = allText + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');

// The companies this edition invents, tutorial by tutorial (the core's own are checked by the core's test)
const ORGS = ['Ostlecombe Components', 'Pellwater Institute', 'Wrenhallow Home Stores', 'Kettlewyn Logistics', 'Sedgecombe Mutual',
  'Brisgold Consulting', 'Marlowick Advisory', 'Calderwick Outfitters', 'Quorleigh Logistics', 'Vennacott Plastics', 'Corbelline Valves',
  'Draycombe Retail Group', 'Pellmarch Components', 'Strandvale Home Retail', 'Ostlake Business Services', 'Marlowfield Insurance',
  'Brisemore Facilities Services', 'Lanthorne Insurance', 'Strathbury Home Appliances'];
const CORE_ORGS = ['Quillmere', 'Odette', 'Brightwater', 'Brindlemoor', 'Marrowby', 'Fennick Hill', 'Bramblewick', 'Quellbrook', 'Thistlegate',
  'Mirelock', 'Plumhollow', 'Brackenmoor', 'Fernhallow', 'Merrowind', 'Tamberlyn'];

describe('the edition', () => {
  it('has a free Start here and a free Tutorial 1, the core\'s tutorials, the sector tutorial as 6 and the show-it piece as 7', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'how-ai-works', true], [2, 'learn-with-ai', false], [3, 'ask-for-useful-work', false],
      [4, 'read-what-the-ai-did', false], [5, 'human-in-the-loop', false], [6, SECTOR, false], [7, 'make-the-case', false],
    ]);
    expect(course.id).toBe('working-with-ai-corporate');
    expect([course.mark, course.accent]).toEqual(['AI', '#7ee0ff']);
    expect(course.url).toBe('https://work-corporate.levelupstudyhub.com');
    expect(course.title).toBe('Working with AI: Corporate Edition');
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

  it('swaps every work ticket and every check-the-AI step for a company one', () => {
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      for (const s of t.steps.filter((x) => x.kind === 'scenario' || x.kind === 'spot')) {
        const was = c.steps.find((x) => x.id === s.id);
        expect([`${t.slug}/${s.id}`, s === was, stepText(s) === stepText(was)]).toEqual([`${t.slug}/${s.id}`, false, false]);
      }
    }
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

  it('answers the owner\'s questions in the FAQ: how it differs, no live AI, no certification, no legal or HR advice', () => {
    const answer = (q) => course.faq.find((f) => f.q === q)?.a;
    expect(answer('How is this edition different from the core course?')).toMatch(/Working with AI to Level Up Your Career/);
    expect(answer('Does the course use a live AI?')).toMatch(/written in advance/);
    const cert = answer('Does it award a certification?');
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
    expect(answer('Is this legal or HR advice?')).toMatch(/^No\..*not legal, employment, HR, compliance or financial advice/);
    expect(answer('Is this legal or HR advice?')).toMatch(/a person decides/);
    expect(answer('Are the examples real?')).toMatch(/made up/);
    // Every question of the core's FAQ is answered here too (the legal one as the legal or HR one)
    const own = course.faq.map((f) => f.q);
    for (const { q } of core.faq) {
      const asked = q === 'Is this legal or compliance advice?' ? 'Is this legal or HR advice?' : q;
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

  it('labels the made-up companies in every step that names them, and uses no stock or real-sounding sample names', () => {
    const MADE_UP = new RegExp([...ORGS, ...CORE_ORGS].join('|'));
    const named = steps.filter(({ s }) => MADE_UP.test(stepText(s)));
    // Every tutorial after Start here has a made-up company
    expect(new Set(named.map(({ t }) => t.number))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up|invented/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    for (const org of ORGS) expect([org, withDownloads.includes(org)]).toEqual([org, true]);
    expect(withDownloads).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Fourth Coffee|Initech|Globex|Initrode|Hooli|Dunder|Wayne Enterprises|Stark Industries|Umbrella Corp|Cyberdyne|Wonka|Vandelay|Sterling Cooper|Pied Piper/i);
    // No real-sounding big-company names as examples
    expect(withDownloads).not.toMatch(/\b(Walmart|Amazon\.com|Target Corp|Costco|FedEx|UPS|Deloitte|KPMG|PwC|Accenture|McKinsey|Allstate|State Farm|Allianz|Prudential|General Electric|Siemens|Bosch)\b/);
    // The made-up transcript says so at the top
    const transcript = step(SECTOR, 'build-it').downloads[0].content();
    expect(transcript.split('\n').slice(0, 3).join(' ')).toMatch(/Made up for practice.*invented/s);
  });

  it('invents its own companies: none of them appears in another course folder', () => {
    const root = new URL('..', import.meta.url).pathname;
    const files = [];
    const walk = (dir) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(js|json|md)$/.test(f)) files.push(p);
      }
    };
    for (const d of readdirSync(root)) if (d !== 'working-with-ai-corporate' && statSync(join(root, d)).isDirectory()) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const org of ORGS) expect([org, others.includes(org)]).toEqual([org, false]);
  });

  it('keeps a person in charge: no lesson says the AI replaces a colleague or decides about a person, and the planted claims that do are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job)/i);
    expect(text).not.toMatch(/(AI|the tool) (can |may |should |will )?(decides?|chooses?|picks?) (who|which (candidate|employee|person))/i);
    expect(text).not.toMatch(/(AI|the tool) (can |may |should |will )?(hires?|fires?|promotes?|rates?|screens? out) (a |the )?(candidate|employee|colleague|person|people|staff)/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /cut two|replace|without a review|error-free|guarantee/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
    // The sector tutorial says it plainly: a person decides about people, and HR and legal set the rules
    const people = step(SECTOR, 'decisions-about-people').body;
    expect(people).toMatch(/a person decides/i);
    expect(people).toMatch(/HR and legal/);
  });

  it('gives no legal, employment-law or HR-compliance verdicts, and quotes no statistics about AI, bias or work', () => {
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, source, ...rest }) => rest)));
    expect(text).not.toMatch(/\b(GDPR|CCPA|EEOC|Title VII|ADA|ADEA|FLSA|FMLA|NLRA|WARN Act|HIPAA|SOX|Sarbanes)\b/);
    expect(text).not.toMatch(/Civil Rights Act|Equal Pay Act|employment law says|the law requires|complies with|compliant with|is legal to|is illegal to|against the law/i);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (companies|firms|workers|employees|people|managers|staff|teams|candidates|hiring managers|meetings)/i);
  });

  it('stays vendor-neutral: no AI, office-suite, chat, CRM or HR-software names in the lesson text', () => {
    const text = JSON.stringify([course.tutorials.map((t) => t.steps.map(({ sources, ...rest }) => rest)), course.faq, course.lede, course.outcomes])
      + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');
    expect(text).not.toMatch(/ChatGPT|OpenAI|Claude|Anthropic|Gemini|Copilot|Microsoft|Google|Llama|Mistral|Perplexity|DeepSeek/);
    expect(text).not.toMatch(/\b(Excel|Outlook|PowerPoint|Teams|Slack|Zoom|Webex|Salesforce|HubSpot|Workday|SAP|Oracle|Notion|Jira|Asana|Trello|Otter|Fireflies)\b/);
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
    const SIBLINGS = ['analytics', 'tech', 'python', 'js', 'bash', 'typescript', 'react', 'ai', 'cloud', 'architect', 'developer', 'maps', 'ai-security'];
    for (const t of course.tutorials) {
      const last = t.steps.at(-1);
      const note = last.body.slice(Math.max(0, last.body.indexOf(NOTE(t))));
      const hosts = [...note.matchAll(/\]\(https:\/\/([a-z-]+)\.aws-study-flashcards-app\.com\)/g)].map((m) => m[1]);
      expect([t.slug, last.kind, last.body.includes(NOTE(t)), hosts.length > 0 && hosts.every((h) => SIBLINGS.includes(h))])
        .toEqual([t.slug, 'build', true, true]);
    }
    // The sector tutorial points to Data Analytics Basics and Tech Basics for Everyone
    const build = step(SECTOR, 'build-it').body;
    expect(build).toMatch(/\[Data Analytics Basics\]\(https:\/\/analytics\.aws-study-flashcards-app\.com\)/);
    expect(build).toMatch(/\[Tech Basics for Everyone\]\(https:\/\/tech\.aws-study-flashcards-app\.com\)/);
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
    expect(checkRewrite('I will only use the approved tool with made-up information, I check every fact, and the AI signs off on the final report.', write).ok).toBe(false);
  });

  it('plants two wrong lines in the summary of the course', () => {
    const spot = step('start-here', 'try-check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(2);
    expect(spot.lines.find((l) => /live AI model/.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /performance reviews/.test(l.text)).reason).toBe(1);
  });

  it('spreads its quiz answers over the options', () => {
    expect(step('start-here', 'rules-quiz').questions.map((q) => q.answer)).toEqual([0, 1, 2, 3]);
  });

  it('offers the ground-rules note for the sector as a download, pointing to Tutorial 7', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-ground-rules.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Corporate edition/);
    expect(page).toMatch(/AI drafts, I check, I decide/);
    expect(page).toMatch(/people decide about people/);
    expect(page).toMatch(/record or transcribe/);
    expect(build.body).toMatch(/Tutorial 7/);
    expect(build.body).toMatch(/Learn what the AI does underneath/);
  });
});

describe('Tutorial 1: how AI works', () => {
  it('quotes the cutoff figures FACTS computes from the made-up purchase card policy', () => {
    expect(WORKS).toEqual({ monthsSinceCutoff: 7, policyAfterCutoff: true, policyMonthsInForce: 4, purchaseLimitPolicy: 2500, purchaseLimitAi: 5000, approvalOverPolicy: 500, approvalOverAi: 1000 });
    const qs = step('how-ai-works', 'cutoff-numbers').questions;
    expect(['7', '7 months'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '4')).toBe(false);
    expect(['no', 'No.'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[1], 'yes')).toBe(false);
    expect(checkAnswer(qs[2], '4')).toBe(true);
    expect(checkAnswer(qs[2], '7')).toBe(false);
  });

  it('puts the policy\'s figures in the ticket\'s fix and the made-up ones in the AI draft', () => {
    const ticket = step('how-ai-works', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(usd(WORKS.purchaseLimitAi));
    expect(text).toContain(usd(WORKS.approvalOverAi));
    expect(ticket.nodes.done.text).toContain(`a single purchase up to ${usd(WORKS.purchaseLimitPolicy)}, a manager's approval first for anything over ${usd(WORKS.approvalOverPolicy)}`);
    expect(ticket.ticket).toMatch(/Ostlecombe Components \(a made-up manufacturer\)/);
    expect(ticket.nodes['too-wide'].end).toBe('retry');
  });

  it('plants four wrong lines among right ones, the invented study among them', () => {
    const spot = step('how-ai-works', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    const line = spot.lines.find((l) => /Pellwater/.test(l.text));
    expect([line.wrong, line.reason]).toEqual([true, 2]);
    expect(line.explain).toMatch(/no such study/i);
    expect(spot.lines.find((l) => /purchase card policy/.test(l.text)).wrong).toBe(true);
  });
});

describe('Tutorial 2: learn with AI', () => {
  it('quotes the figures FACTS computes from the made-up days to fill five store jobs', () => {
    expect(LEARN).toEqual({ days: [15, 19, 22, 25, 69], daysTotal: 150, daysMean: 30, daysMedian: 22, tutorMidRange: 42, daysAboveMean: 1, extraJob: 18, sixMedian: 20.5, sixMean: 28, sixTotal: 168, quotesThresholdManual: 10000, quotesThresholdAi: 25000, quotesNeeded: 3 });
    expect(LEARN.daysTotal).toBe(LEARN.days.reduce((n, x) => n + x, 0));
    expect(LEARN.daysMean).toBe(LEARN.daysTotal / LEARN.days.length);
    expect(LEARN.daysMedian).toBe([...LEARN.days].sort((a, b) => a - b)[2]);
    expect(LEARN.tutorMidRange).toBe((Math.min(...LEARN.days) + Math.max(...LEARN.days)) / 2);
    expect(LEARN.daysAboveMean).toBe(LEARN.days.filter((d) => d > LEARN.daysMean).length);
    expect(LEARN.sixTotal).toBe(LEARN.daysTotal + LEARN.extraJob);
    expect(LEARN.sixMean).toBe(LEARN.sixTotal / 6);
    const six = [...LEARN.days, LEARN.extraJob].sort((a, b) => a - b);
    expect(LEARN.sixMedian).toBe((six[2] + six[3]) / 2);
    const qs = step('learn-with-ai', 'check-the-numbers').questions;
    expect(['22', '42', '30'].map((x) => checkAnswer(qs[0], x))).toEqual([true, false, false]);
    expect(checkAnswer(qs[1], '1')).toBe(true);
    expect(['20.5', '20,5'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[3], '28')).toBe(true);
    expect(checkAnswer(qs[3], '30')).toBe(false);
  });

  it('plants the tutor\'s mid-range as a wrong "median"', () => {
    const spot = step('learn-with-ai', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(3);
    expect(spot.lines.some((l) => l.wrong && l.text.includes(`= ${LEARN.tutorMidRange} days`))).toBe(true);
  });

  it('puts the purchasing manual\'s quote rule in the ticket, and the AI\'s as the wrong one', () => {
    const ticket = step('learn-with-ai', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(usd(LEARN.quotesThresholdManual));
    expect(text).toContain(usd(LEARN.quotesThresholdAi));
    expect(ticket.nodes.done.text).toContain(`${LEARN.quotesNeeded} written quotes for anything over ${usd(LEARN.quotesThresholdManual)}`);
    expect(ticket.ticket).toMatch(/Kettlewyn Logistics \(a made-up logistics firm\)/);
  });

  it('offers the study log as a download', () => {
    const build = step('learn-with-ai', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-study-log.txt']);
    expect(build.downloads[0].content()).toMatch(/The source decides/);
  });
});

describe('Tutorial 3: ask for useful work', () => {
  it('takes the six-part request to the made-up insurer\'s assistants, and turns down the vague one it replaces', () => {
    const write = step('ask-for-useful-work', 'write-the-request');
    expect(write.model).toMatch(/Sedgecombe Mutual/);
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Write an email about the new leadership meeting time.', write).ok).toBe(false);
  });

  it('takes a follow-up that keeps what works, and turns down starting over', () => {
    const write = step('ask-for-useful-work', 'write-a-follow-up');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('This is not right, start over from scratch and write a new email with a friendlier tone for the assistants.', write).ok).toBe(false);
  });

  it('plants a meeting email with made-up details, the wrong reader and filler', () => {
    const spot = step('ask-for-useful-work', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /valued policyholders/.test(l.text)).reason).toBe(1);
    expect(spot.lines.find((l) => /commitment to excellence/.test(l.text)).reason).toBe(2);
    expect(spot.lines.find((l) => /in person/.test(l.text)).reason).toBe(0);
  });

  it('swaps the leadership summary ticket for a made-up consulting firm\'s marketing team, with the notes\' figures', () => {
    const ticket = step('ask-for-useful-work', 'ticket');
    const text = JSON.stringify(ticket);
    expect(text).toMatch(/Brisgold Consulting \(a made-up consulting firm\)/);
    expect(ASK).toEqual({ enquiriesNotes: 21, enquiriesAi: 12 });
    for (const n of [ASK.enquiriesNotes, ASK.enquiriesAi]) expect([n, text.includes(String(n))]).toEqual([n, true]);
    expect(ticket.nodes['too-far'].end).toBe('retry');
  });

  it('offers the request template for this edition as a download', () => {
    const build = step('ask-for-useful-work', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['useful-request-template.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Corporate Edition, Tutorial 3/);
    expect(page).toMatch(/You decide what is sent/);
  });
});

describe('Tutorial 4: read what the AI did', () => {
  it('quotes the figures FACTS computes from the made-up tables', () => {
    expect(READ).toEqual({
      signups: { rows: 'B2:B7', aiRows: 'B2:B6', total: 8400, aiTotal: 6500, leftOut: 1900, leftOutMonth: 'June', missedRow: 7, average: 1400, roseEveryMonth: false, fellIn: ['March', 'May'], busiest: 'June' },
      trainings: { aiCount: 5, count: 3, otherMonths: 2, february: 1 },
      orders: { all: 12, north: 5, northLate: 2, aiShare: 17, share: 40, rates: { North: 40, South: 50, East: 33.3 }, lowest: 'East' },
      ticket: { aiTotal: 85, total: 136, september: 51 },
    });
    expect(READ.signups.total - READ.signups.aiTotal).toBe(READ.signups.leftOut);
    expect(READ.signups.average * 6).toBe(READ.signups.total);
    expect(READ.trainings.count + READ.trainings.otherMonths).toBe(READ.trainings.aiCount);
    expect(READ.ticket.total - READ.ticket.aiTotal).toBe(READ.ticket.september);
    expect(Math.round((READ.orders.northLate / READ.orders.north) * 100)).toBe(READ.orders.share);
    expect(Math.round((READ.orders.northLate / READ.orders.all) * 100)).toBe(READ.orders.aiShare);
  });

  it('takes the right figures in the answer steps, and turns down the AI\'s', () => {
    const formula = step('read-what-the-ai-did', 'fix-the-formula').questions;
    expect(['B2:B7', '=SUM(B2:B7)'].map((x) => checkAnswer(formula[0], x))).toEqual([true, true]);
    expect(checkAnswer(formula[0], 'B2:B6')).toBe(false);
    expect(['8400', '8,400'].map((x) => checkAnswer(formula[1], x))).toEqual([true, true]);
    expect(checkAnswer(formula[1], '6500')).toBe(false);
    expect(checkAnswer(formula[2], '1900')).toBe(true);
    const query = step('read-what-the-ai-did', 'fix-the-query').questions;
    expect([checkAnswer(query[0], '3'), checkAnswer(query[0], '5'), checkAnswer(query[1], '2'), checkAnswer(query[2], 'the month column')]).toEqual([true, false, true, true]);
    const code = step('read-what-the-ai-did', 'fix-the-code').questions;
    expect(checkAnswer(code[0], '5')).toBe(true);
    expect(checkAnswer(code[0], '12')).toBe(false);
    expect(['40', '40%'].map((x) => checkAnswer(code[1], x))).toEqual([true, true]);
    expect(checkAnswer(code[1], '17')).toBe(false);
    expect(checkAnswer(code[2], 'East')).toBe(true);
    expect(checkAnswer(code[2], 'North')).toBe(false);
  });

  it('plants four wrong lines in each piece of work', () => {
    for (const id of ['check-the-formula', 'check-the-query', 'check-the-code']) expect([id, step('read-what-the-ai-did', id).lines.filter((l) => l.wrong).length]).toEqual([id, 4]);
    expect(spotText('read-what-the-ai-did', 'check-the-formula')).toContain(READ.signups.aiTotal.toLocaleString('en-US'));
    expect(spotText('read-what-the-ai-did', 'check-the-code')).toContain(`${READ.orders.aiShare}%`);
  });

  it('puts the stoppage figures in the ticket at the made-up manufacturer', () => {
    const text = JSON.stringify(step('read-what-the-ai-did', 'ticket'));
    expect(text).toMatch(/Vennacott Plastics \(a made-up manufacturer\)/);
    for (const n of [READ.ticket.aiTotal, READ.ticket.total]) expect([n, text.includes(String(n))]).toEqual([n, true]);
  });

  it('takes a request for the work, and turns down "are you sure?"', () => {
    const write = step('read-what-the-ai-did', 'ask-for-the-work');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Are you sure? Is that right? Please double check your answer about the late orders and the rows.', write).ok).toBe(false);
  });

  it('offers the made-up purchase orders as a download', () => {
    const build = step('read-what-the-ai-did', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-purchase-orders.csv']);
    const rows = build.downloads[0].content().trim().split('\n');
    expect(rows[0]).toBe('order,warehouse,days_to_deliver');
    expect(rows.length - 1).toBe(READ.orders.all);
    const north = rows.slice(1).map((r) => r.split(',')).filter((r) => r[1] === 'North');
    expect([north.length, north.filter((r) => Number(r[2]) > 14).length]).toEqual([READ.orders.north, READ.orders.northLate]);
  });
});

describe('Tutorial 5: human in the loop', () => {
  it('quotes the figures FACTS holds', () => {
    expect(LOOP).toEqual({ decideDays: 10, aiDecideDays: 5, valvesOrdered: 40 });
  });

  it('plants five wrong lines in the AI draft to the made-up valve maker\'s customer: promises and leaks', () => {
    const spot = step('human-in-the-loop', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /We guarantee/.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /contract dispute/.test(l.text)).reason).toBe(1);
    expect(spot.lines.find((l) => l.text.includes(`${LOOP.aiDecideDays} business days`)).wrong).toBe(true);
    expect(spotText('human-in-the-loop')).toContain(`${LOOP.valvesOrdered} valves`);
  });

  it('takes the fixed reply, and turns down the AI draft\'s promises and leaks', () => {
    const write = step('human-in-the-loop', 'fix-the-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(spotText('human-in-the-loop'), write).ok).toBe(false);
    expect(write.model).toContain(`${LOOP.decideDays} business days`);
    expect(checkRewrite(write.model.replace(`${LOOP.decideDays} business days`, `${LOOP.aiDecideDays} business days`), write).ok).toBe(false);
  });

  it('takes a reply to the manager at the made-up retailer that keeps a person approving and people deciding about colleagues', () => {
    const write = step('human-in-the-loop', 'answer-your-manager');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    const ticket = step('human-in-the-loop', 'ticket');
    expect(JSON.stringify(ticket)).toMatch(/Draycombe Retail Group \(a made-up retailer\)/);
    expect(ticket.nodes['too-wide'].end).toBe('retry');
  });

  it('offers the review checklist for this edition as a download', () => {
    const build = step('human-in-the-loop', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-it-leaves-the-team.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/BEFORE IT LEAVES THE TEAM/);
    expect(page).toMatch(/Corporate Edition, Tutorial 5/);
  });
});

describe('Tutorial 6: meetings, reports and people (the sector tutorial)', () => {
  it('quotes the figures FACTS computes from the made-up move, tracker, review, ticket and transcript', () => {
    const { move: m, tracker: k, review: r, ticket: t, build: b } = PEOPLE;
    // The status report about the warehouse move
    expect(m.donePct).toBe((m.done / m.milestones) * 100);
    expect(m.aiPct).not.toBe(m.donePct);
    expect(m.movedDays).toBe(days(m.goLiveWas, m.goLive));
    // The project tracker: the right base and the wrong ones
    expect(k.inScope).toBe(k.milestones - k.dropped);
    expect(k.donePct).toBe((k.done / k.inScope) * 100);
    expect(k.wrongBasePct).toBe((k.done / k.milestones) * 100);
    expect(k.aiPct).toBe((k.aiCounted / k.milestones) * 100);
    expect(k.aiCounted).toBe(k.done + k.inProgress);
    expect(k.goLiveLateDays).toBe(days(k.goLivePlanned, k.goLiveForecast));
    expect([k.milestones, k.dropped, k.done, k.inProgress, k.donePct, k.goLiveLateDays, k.openLate]).toEqual([12, 2, 6, 3, 60, 21, 3]);
    // The review comment, the ticket and the Build it step's transcript
    expect([r.backlogFrom, r.backlogTo, r.trained, r.refundErrors, r.missedHandovers]).toEqual([140, 35, 2, 3, 2]);
    expect([t.minutes, t.attendees, t.listSize]).toEqual([10, 7, 60]);
    expect(b.servicingMovedDays).toBe(days(b.servicingWas, b.servicing));
    expect([b.attendees, b.agreedActions, b.quote]).toEqual([5, 3, 4850]);
  });

  it('plants a status report with an invented percentage, an action nobody agreed to, a moved date and a confidential figure', () => {
    const spot = step(SECTOR, 'check-the-ai');
    const { move: m } = PEOPLE;
    expect(spot.reasons).toEqual(['A figure the tracker doesn\'t support', 'Gives work to someone who didn\'t agree to it', 'Moves a date without saying so', 'Shares confidential information the readers shouldn\'t see']);
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    const line = (re) => spot.lines.find((l) => re.test(l.text));
    expect([line(new RegExp(`${m.aiPct}% complete`)).wrong, line(/complete/).reason]).toEqual([true, 0]);
    expect([line(/Tomasz/).wrong, line(/Tomasz/).reason]).toEqual([true, 1]);
    expect([line(/Go-live/).wrong, line(/Go-live/).reason]).toEqual([true, 2]);
    expect(line(/Go-live/).text).toContain('March 9, 2027');
    expect([line(/lease/).wrong, line(/lease/).reason]).toEqual([true, 3]);
    expect(line(/lease/).text).toContain(usd(m.lease));
    expect(line(/^Next week/).wrong).toBeFalsy();
    expect(stepText(spot)).toMatch(/Pellmarch Components/);
  });

  it('counts the tracker on the right base, and turns down the AI\'s percentages', () => {
    const qs = step(SECTOR, 'tracker-numbers').questions;
    const { tracker: k } = PEOPLE;
    expect([k.inScope, k.donePct, k.aiCounted, k.goLiveLateDays, k.openLate].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true, true]);
    expect(checkAnswer(qs[1], '60%')).toBe(true);
    expect([k.wrongBasePct, k.aiPct].map((n) => checkAnswer(qs[1], String(n)))).toEqual([false, false]);
    expect(checkAnswer(qs[0], String(k.milestones))).toBe(false);
    expect(stepText(step(SECTOR, 'tracker-numbers'))).toMatch(/Strandvale Home Retail.*made up for practice/);
  });

  it('takes a review comment about the work, and turns down labels about the person and verdicts on the job', () => {
    const write = step(SECTOR, 'review-comment');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    for (const extra of [' He also helped a new colleague settle in.', ' We will check in on the goal at the mid-year review.']) {
      expect([extra, checkRewrite(write.model + extra, write).ok]).toEqual([extra, true]);
    }
    for (const extra of [' He is not a team player.', ' He should think about whether this role is right for him.', ' He has a negative attitude.']) {
      expect([extra, checkRewrite(write.model + extra, write).ok]).toEqual([extra, false]);
    }
  });

  it('walks the ten-minute meeting-notes ticket at the made-up insurer to notes a person checked before they went out', () => {
    const ticket = step(SECTOR, 'ticket');
    const text = JSON.stringify(ticket);
    expect(text).toMatch(/Marlowfield Insurance \(a made-up insurer\)/);
    expect(text).toContain(`${PEOPLE.ticket.minutes} minutes`);
    expect(ticket.nodes.done.end).toBe(true);
    expect(ticket.nodes['too-soon'].end).toBe('retry');
  });

  it('offers the made-up meeting transcript and the action-item check as downloads', () => {
    const build = step(SECTOR, 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-meeting-transcript.txt', 'action-item-check.txt']);
    const transcript = build.downloads[0].content();
    expect(transcript).toMatch(/BRISEMORE FACILITIES SERVICES/);
    expect(transcript).toContain(`Attendees (${PEOPLE.build.attendees})`);
    expect(transcript).toContain(usd(PEOPLE.build.quote));
    expect(build.downloads[1].content()).toMatch(/ACTION-ITEM CHECK/);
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

  it('swaps the worked case for a made-up insurer\'s executive assistants, with five planted claims', () => {
    const spot = step('make-the-case', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /cut two assistant jobs/.test(l.text)).wrong).toBe(true);
    expect(stepText(spot)).toMatch(/Lanthorne Insurance/);
    expect(stepText(step('make-the-case', 'time-saved'))).toMatch(/Lanthorne Insurance \(a made-up insurer\)/);
  });

  it('swaps the clinic ticket for a made-up appliance maker\'s customer support team', () => {
    const text = JSON.stringify(step('make-the-case', 'ticket'));
    expect(text).toMatch(/Strathbury Home Appliances \(a made-up appliance maker\)/);
    expect(text).toMatch(/warranty/);
    expect(text).not.toMatch(/patient|clinic/i);
  });

  it('offers the one-page use-case template for this edition, the course\'s show-it piece', () => {
    const build = step('make-the-case', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['one-page-ai-use-case.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Corporate Edition, Tutorial 7/);
    for (const part of ['The problem', 'How long it takes today', 'The pilot', 'The checks', 'Who reviews, and what stays human', 'How we will know it works']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/A person decides/);
  });
});
