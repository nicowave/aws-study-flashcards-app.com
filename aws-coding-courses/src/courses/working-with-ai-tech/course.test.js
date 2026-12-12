// Working with AI: Tech Edition: the edition shares the core course (../working-with-ai/)
// through editionOf (src/shared/edition.js), so these tests check two things. First, the sharing:
// each wrapped tutorial keeps the core's slug and step ids and swaps at least one step for a tech
// example (its work ticket and every check-the-AI step), and the core objects stay untouched.
// Second, the owner's rules, the same as the core's: no live AI, made-up examples labelled as made
// up and named in no other course, real organizations (NIST, OWASP) only as the source of a term,
// outside facts only ones the core already cites, vendor-neutral (no AI, ticketing, chat or
// code-hosting brands), no legal or security-certification verdicts and no statistics, no secret
// in any example beyond an obviously masked placeholder, an AI that never runs code or changes
// production on its own, links between our sites with the old name, every tutorial ending in a
// Build it step with a "Learn what the AI ..." link, and every figure quoted in the text pinned
// from the wrappers' and the sector tutorial's FACTS.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import course from './index';
import core from '../working-with-ai/index';
import { FACTS as WORKS } from './tutorials/01-how-ai-works';
import { FACTS as LEARN } from './tutorials/02-learn-with-ai';
import { FACTS as READ } from './tutorials/04-read-what-the-ai-did';
import { FACTS as LOOP } from './tutorials/05-human-in-the-loop';
import { FACTS as TICKETS } from './tutorials/06-tickets-specs-and-code';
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
const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const SECTOR = 'tickets-specs-and-code';
const wrapped = course.tutorials.filter((t) => t.number > 0 && t.slug !== SECTOR);
// The downloads are functions: their text counts too
const withDownloads = allText + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');

// The companies this edition invents, tutorial by tutorial (the core's own are checked by the core's test)
const ORGS = ['Corvellan Software', 'Pellbrook Institute', 'Lintwhistle Apps', 'Harrowdene Systems', 'Orrinwick Software',
  'Cindermoss Medical Supply', 'Tollerby Apps', 'Vellacott Cloud', 'Dunholt Data', 'Tarrowfield Software', 'Wrenhollow Analytics',
  'Hollinvale Software', 'Kestermoor Medical Supply', 'Brackwell Software', 'Tindlecroft Apps', 'Quorrel Systems', 'Mossgarth Software'];
const CORE_ORGS = ['Quillmere', 'Odette', 'Brightwater', 'Brindlemoor', 'Marrowby', 'Fennick Hill', 'Bramblewick', 'Quellbrook', 'Thistlegate',
  'Mirelock', 'Plumhollow', 'Brackenmoor', 'Fernhallow', 'Merrowind', 'Tamberlyn'];

describe('the edition', () => {
  it('has a free Start here and a free Tutorial 1, the core\'s tutorials, the sector tutorial as 6 and the show-it piece as 7', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'how-ai-works', true], [2, 'learn-with-ai', false], [3, 'ask-for-useful-work', false],
      [4, 'read-what-the-ai-did', false], [5, 'human-in-the-loop', false], [6, SECTOR, false], [7, 'make-the-case', false],
    ]);
    expect(course.id).toBe('working-with-ai-tech');
    expect([course.mark, course.accent]).toEqual(['AI', '#7ee0ff']);
    expect(course.url).toBe('https://work-tech.levelupstudyhub.com');
    expect(course.title).toBe('Working with AI: Tech Edition');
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

  it('swaps every work ticket and every check-the-AI step for a tech one', () => {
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

  it('answers the owner\'s questions in the FAQ: how it differs, no live AI, no certification, no coding course, no legal or security advice', () => {
    const answer = (q) => course.faq.find((f) => f.q === q)?.a;
    expect(answer('How is this edition different from the core course?')).toMatch(/Working with AI to Level Up Your Career/);
    expect(answer('Does the course use a live AI?')).toMatch(/written in advance/);
    const cert = answer('Does it award a certification?');
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
    expect(answer('Will this teach me to code?')).toMatch(/^No\..*read and check what AI gives you/);
    expect(answer('Is this legal or security advice?')).toMatch(/^No\..*not legal, security-certification or financial advice/);
    expect(answer('Are the examples real?')).toMatch(/made up/);
    // Every question of the core's FAQ is answered here too (the legal one as the legal or security one)
    const own = course.faq.map((f) => f.q);
    for (const { q } of core.faq) {
      const asked = q === 'Is this legal or compliance advice?' ? 'Is this legal or security advice?' : q;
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
    expect(withDownloads).not.toMatch(/\b(Apple|Amazon\.com|Meta|Netflix|IBM|Intel|Cisco|Adobe|Atlassian|Shopify|Stripe|Twilio|Dropbox|Accenture|Infosys)\b/);
    // The made-up ticket thread says so at the top
    const thread = step(SECTOR, 'build-it').downloads[0].content();
    expect(thread.split('\n').slice(0, 3).join(' ')).toMatch(/Made up for practice.*invented/s);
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
    for (const d of readdirSync(root)) if (d !== 'working-with-ai-tech' && statSync(join(root, d)).isDirectory()) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const org of ORGS) expect([org, others.includes(org)]).toEqual([org, false]);
  });

  it('keeps a person in charge: no lesson says the AI replaces a colleague, runs code or changes production, and the planted claims that do are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job|engineer)/i);
    expect(text).not.toMatch(/(AI|the tool) (can |may |should |will )?(runs?|executes?|deploys?|pushes?|applies) (it |the (query|code|script|fix|change|update) )?(on|in|to) (production|the live)/i);
    expect(text).not.toMatch(/(AI|the tool) (can |may |should |will )?(change|update|modify)s? (production|the live (system|database))/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /cut two|replace|without a review|error-free|guarantee|will ship by/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
    // The sector tutorial says it plainly: never on production on your own, and never let the tool run it
    const code = step(SECTOR, 'code-you-dont-write').body;
    expect(code).toMatch(/Never run code, a query or a script on production on your own/);
    expect(code).toMatch(/Never let the tool run it for you/);
  });

  it('puts no secret in any example: keys, tokens and passwords appear only as masked placeholders', () => {
    expect(withDownloads).not.toMatch(/AKIA[0-9A-Z]{8,}|sk_(live|test)_|ghp_[A-Za-z0-9]|xox[abp]-|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}/);
    // password=..., token:abc, api_key = ... (a glossary line "API key: A secret ..." has a space after the colon and is fine)
    expect(withDownloads).not.toMatch(/(password|passwd|pwd|secret|token|api[_-]?key|key)\s*(=\s*|:)[^\s\[(<_*`'"]/i);
    // No long random-looking string of letters and digits (a real key or token would look like one)
    expect(withDownloads).not.toMatch(/\b(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Z])[A-Za-z0-9]{24,}\b/);
    // The sector thread masks the key it quotes
    expect(step(SECTOR, 'build-it').downloads[0].content()).toContain('key=[API key removed]');
  });

  it('gives no legal or security-certification verdicts, and quotes no statistics about AI, tickets or breaches', () => {
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, source, ...rest }) => rest)));
    expect(text).not.toMatch(/\b(GDPR|CCPA|HIPAA|SOC 2|SOC2|ISO 27001|PCI|FedRAMP|SOX)\b/);
    expect(text).not.toMatch(/complies with|compliant with|is legal to|is illegal to|against the law|certified secure/i);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (companies|firms|developers|engineers|workers|employees|people|teams|tickets|breaches|incidents|outages|bugs)/i);
  });

  it('stays vendor-neutral: no AI, ticketing, chat, code-hosting or monitoring names in the lesson text', () => {
    const text = JSON.stringify([course.tutorials.map((t) => t.steps.map(({ sources, ...rest }) => rest)), course.faq, course.lede, course.outcomes])
      + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');
    expect(text).not.toMatch(/ChatGPT|OpenAI|Claude|Anthropic|Gemini|Copilot|Microsoft|Google|Llama|Mistral|Perplexity|DeepSeek|Cursor/);
    expect(text).not.toMatch(/\b(Jira|Zendesk|ServiceNow|Freshdesk|GitHub|GitLab|Bitbucket|Slack|Teams|Zoom|Confluence|Notion|Linear|Asana|Trello|Datadog|PagerDuty|Splunk|Sentry|Intercom|Statuspage|Excel|Postgres|PostgreSQL|MySQL|Salesforce|HubSpot)\b/);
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
    // The sector tutorial points to Python for AWS, JavaScript for AWS and Data Analytics Basics
    const build = step(SECTOR, 'build-it').body;
    expect(build).toMatch(/\[Python for AWS\]\(https:\/\/python\.aws-study-flashcards-app\.com\)/);
    expect(build).toMatch(/\[JavaScript for AWS\]\(https:\/\/js\.aws-study-flashcards-app\.com\)/);
    expect(build).toMatch(/\[Data Analytics Basics\]\(https:\/\/analytics\.aws-study-flashcards-app\.com\)/);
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
    expect(checkRewrite('I will only use the approved tool with made-up information, I check every fact, and the AI deploys the fix to production.', write).ok).toBe(false);
  });

  it('plants two wrong lines in the summary of the course: a live AI and a real ticket thread pasted in', () => {
    const spot = step('start-here', 'try-check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(2);
    expect(spot.lines.find((l) => /live AI model/.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /real ticket thread/.test(l.text)).reason).toBe(1);
  });

  it('spreads its quiz answers over the options', () => {
    expect(step('start-here', 'rules-quiz').questions.map((q) => q.answer)).toEqual([3, 2, 1, 0]);
  });

  it('offers the ground-rules note for the sector as a download, pointing to Tutorial 7', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-ground-rules.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Tech edition/);
    expect(page).toMatch(/AI drafts, I check, I decide/);
    expect(page).toMatch(/API keys, passwords/);
    expect(page).toMatch(/never production on my own/);
    expect(build.body).toMatch(/Tutorial 7/);
  });
});

describe('Tutorial 1: how AI works', () => {
  it('quotes the cutoff figures FACTS computes from the made-up escalation policy', () => {
    expect(WORKS).toEqual({ monthsSinceCutoff: 7, policyAfterCutoff: true, policyMonthsInForce: 3, firstReplyMinutesPolicy: 30, firstReplyMinutesAi: 60, escalateHoursPolicy: 2, escalateHoursAi: 4 });
    const qs = step('how-ai-works', 'cutoff-numbers').questions;
    expect(['7', '7 months'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '3')).toBe(false);
    expect(['no', 'No.'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[1], 'yes')).toBe(false);
    expect(checkAnswer(qs[2], '3')).toBe(true);
    expect(checkAnswer(qs[2], '7')).toBe(false);
  });

  it('puts the policy\'s figures in the ticket\'s fix and the made-up ones in the AI draft', () => {
    const ticket = step('how-ai-works', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(`${WORKS.firstReplyMinutesAi} minutes`);
    expect(text).toContain(`${WORKS.escalateHoursAi} hours`);
    expect(ticket.nodes.done.text).toContain(`a first reply within ${WORKS.firstReplyMinutesPolicy} minutes, the on-call engineer after ${WORKS.escalateHoursPolicy} hours`);
    expect(ticket.ticket).toMatch(/Corvellan Software \(a made-up software company\)/);
    expect(ticket.nodes['too-wide'].end).toBe('retry');
  });

  it('plants four wrong lines among right ones, the invented study among them', () => {
    const spot = step('how-ai-works', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    const line = spot.lines.find((l) => /Pellbrook/.test(l.text));
    expect([line.wrong, line.reason]).toEqual([true, 2]);
    expect(spot.lines.find((l) => /escalation policy/.test(l.text)).wrong).toBe(true);
  });
});

describe('Tutorial 2: learn with AI', () => {
  it('quotes the figures FACTS computes from the made-up test-suite run times', () => {
    expect(LEARN).toEqual({ runs: [12, 14, 15, 17, 52], runsTotal: 110, runsMean: 22, runsMedian: 15, tutorMidRange: 32, runsAboveMean: 1, extraRun: 13, sixMedian: 14.5, sixMean: 20.5, sixTotal: 123, freezeDaysGuide: 5, freezeDaysAi: 2 });
    expect(LEARN.runsTotal).toBe(LEARN.runs.reduce((n, x) => n + x, 0));
    expect(LEARN.runsMean).toBe(LEARN.runsTotal / LEARN.runs.length);
    expect(LEARN.runsMedian).toBe([...LEARN.runs].sort((a, b) => a - b)[2]);
    expect(LEARN.tutorMidRange).toBe((Math.min(...LEARN.runs) + Math.max(...LEARN.runs)) / 2);
    expect(LEARN.runsAboveMean).toBe(LEARN.runs.filter((d) => d > LEARN.runsMean).length);
    expect(LEARN.sixTotal).toBe(LEARN.runsTotal + LEARN.extraRun);
    expect(LEARN.sixMean).toBe(LEARN.sixTotal / 6);
    const six = [...LEARN.runs, LEARN.extraRun].sort((a, b) => a - b);
    expect(LEARN.sixMedian).toBe((six[2] + six[3]) / 2);
    const qs = step('learn-with-ai', 'check-the-numbers').questions;
    expect(['15', '32', '22'].map((x) => checkAnswer(qs[0], x))).toEqual([true, false, false]);
    expect(checkAnswer(qs[1], '1')).toBe(true);
    expect(['14.5', '14,5'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[3], '20.5')).toBe(true);
    expect(checkAnswer(qs[3], '22')).toBe(false);
  });

  it('plants the tutor\'s mid-range as a wrong "median"', () => {
    const spot = step('learn-with-ai', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(3);
    expect(spot.lines.some((l) => l.wrong && l.text.includes(`= ${LEARN.tutorMidRange}`))).toBe(true);
  });

  it('puts the release guide\'s freeze in the ticket, and the AI\'s as the wrong one', () => {
    const ticket = step('learn-with-ai', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(`${LEARN.freezeDaysAi} working days`);
    expect(ticket.nodes.done.text).toContain(`it starts ${LEARN.freezeDaysGuide} working days before the release`);
    expect(ticket.ticket).toMatch(/Lintwhistle Apps \(a made-up small app maker\)/);
  });

  it('offers the study log as a download', () => {
    const build = step('learn-with-ai', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-study-log.txt']);
    expect(build.downloads[0].content()).toMatch(/The source decides/);
  });
});

describe('Tutorial 3: ask for useful work', () => {
  it('takes the six-part request to the made-up software company\'s customers, and turns down the vague one it replaces', () => {
    const write = step('ask-for-useful-work', 'write-the-request');
    expect(write.model).toMatch(/Harrowdene Systems/);
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Write an email about the planned maintenance.', write).ok).toBe(false);
  });

  it('takes a follow-up that keeps what works, and turns down starting over', () => {
    const write = step('ask-for-useful-work', 'write-a-follow-up');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('This is not right, start over from scratch and write a new email with a friendlier tone for the admins.', write).ok).toBe(false);
  });

  it('plants a maintenance email with a made-up date, a made-up password reset, the wrong reader and filler', () => {
    const spot = step('ask-for-useful-work', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /^Hi team/.test(l.text)).reason).toBe(1);
    expect(spot.lines.find((l) => /commitment to innovation/.test(l.text)).reason).toBe(2);
    expect(spot.lines.find((l) => /Saturday, June 20/.test(l.text)).reason).toBe(0);
    expect(spot.lines.find((l) => /reset their passwords/.test(l.text)).reason).toBe(0);
  });

  it('swaps the summary ticket for a made-up software company\'s QA team, keeping customer details, logs and keys out', () => {
    const ticket = step('ask-for-useful-work', 'ticket');
    expect(ticket.ticket).toMatch(/Orrinwick Software \(a made-up software company\)/);
    expect(ticket.nodes.done.text).toMatch(/no customer details, logs or keys/);
    expect(ticket.nodes['too-far'].end).toBe('retry');
  });

  it('offers the request template for this edition as a download', () => {
    const build = step('ask-for-useful-work', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['useful-request-template.txt']);
    expect(build.downloads[0].content()).toMatch(/Tech Edition, Tutorial 3/);
  });
});

describe('Tutorial 4: read what the AI did', () => {
  it('quotes the figures FACTS computes from the made-up tables', () => {
    expect(READ).toEqual({
      tickets: { rows: 'B2:B7', aiRows: 'B2:B6', total: 7800, aiTotal: 6225, leftOut: 1575, leftOutMonth: 'June', missedRow: 7, average: 1300, roseEveryMonth: false, busiest: 'June' },
      bugs: { aiCount: 5, count: 3, otherMonths: 2, february: 1 },
      chats: { all: 12, mobile: 5, mobileLate: 2, aiShare: 17, share: 40, rates: { Mobile: 40, Billing: 50, Reports: 33.3 }, lowest: 'Reports' },
      ticket: { aiTotal: 122, total: 193, september: 71 },
    });
    expect(READ.tickets.total - READ.tickets.aiTotal).toBe(READ.tickets.leftOut);
    expect(READ.tickets.average * 6).toBe(READ.tickets.total);
    expect(READ.bugs.count + READ.bugs.otherMonths).toBe(READ.bugs.aiCount);
    expect(READ.ticket.total - READ.ticket.aiTotal).toBe(READ.ticket.september);
    expect(Math.round((READ.chats.mobileLate / READ.chats.mobile) * 100)).toBe(READ.chats.share);
    expect(Math.round((READ.chats.mobileLate / READ.chats.all) * 100)).toBe(READ.chats.aiShare);
  });

  it('takes the right figures in the answer steps, and turns down the AI\'s', () => {
    const formula = step('read-what-the-ai-did', 'fix-the-formula').questions;
    expect(['B2:B7', '=SUM(B2:B7)'].map((x) => checkAnswer(formula[0], x))).toEqual([true, true]);
    expect(checkAnswer(formula[0], 'B2:B6')).toBe(false);
    expect(['7800', '7,800'].map((x) => checkAnswer(formula[1], x))).toEqual([true, true]);
    expect(checkAnswer(formula[1], '6225')).toBe(false);
    expect(checkAnswer(formula[2], '1575')).toBe(true);
    const query = step('read-what-the-ai-did', 'fix-the-query').questions;
    expect([checkAnswer(query[0], '3'), checkAnswer(query[0], '5'), checkAnswer(query[1], '2'), checkAnswer(query[2], 'the month column')]).toEqual([true, false, true, true]);
    const code = step('read-what-the-ai-did', 'fix-the-code').questions;
    expect(checkAnswer(code[0], '5')).toBe(true);
    expect(checkAnswer(code[0], '12')).toBe(false);
    expect(['40', '40%'].map((x) => checkAnswer(code[1], x))).toEqual([true, true]);
    expect(checkAnswer(code[1], '17')).toBe(false);
    expect(checkAnswer(code[2], 'Reports')).toBe(true);
    expect(checkAnswer(code[2], 'Mobile')).toBe(false);
  });

  it('plants four wrong lines in each piece of work', () => {
    for (const id of ['check-the-formula', 'check-the-query', 'check-the-code']) expect([id, step('read-what-the-ai-did', id).lines.filter((l) => l.wrong).length]).toEqual([id, 4]);
    expect(spotText('read-what-the-ai-did', 'check-the-formula')).toContain(READ.tickets.aiTotal.toLocaleString('en-US'));
    expect(spotText('read-what-the-ai-did', 'check-the-code')).toContain(`${READ.chats.aiShare}%`);
  });

  it('puts the demo figures in the ticket at the made-up data software company', () => {
    const text = JSON.stringify(step('read-what-the-ai-did', 'ticket'));
    expect(text).toMatch(/Dunholt Data \(a made-up data software company\)/);
    for (const n of [READ.ticket.aiTotal, READ.ticket.total]) expect([n, text.includes(String(n))]).toEqual([n, true]);
  });

  it('takes a request for the work, and turns down "are you sure?"', () => {
    const write = step('read-what-the-ai-did', 'ask-for-the-work');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Are you sure? Is that right? Please double check your answer about the late chats and the rows.', write).ok).toBe(false);
  });

  it('offers the made-up support chats as a download', () => {
    const build = step('read-what-the-ai-did', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-support-chats.csv']);
    const rows = build.downloads[0].content().trim().split('\n');
    expect(rows[0]).toBe('chat,product,minutes_to_reply');
    expect(rows.length - 1).toBe(READ.chats.all);
    const mobile = rows.slice(1).map((r) => r.split(',')).filter((r) => r[1] === 'Mobile');
    expect([mobile.length, mobile.filter((r) => Number(r[2]) > 30).length]).toEqual([READ.chats.mobile, READ.chats.mobileLate]);
  });
});

describe('Tutorial 5: human in the loop', () => {
  it('quotes the figures FACTS holds', () => {
    expect(LOOP).toEqual({ decideDays: 10, aiDecideDays: 5 });
  });

  it('plants five wrong lines in the AI draft to the made-up customer: promises and leaks', () => {
    const spot = step('human-in-the-loop', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /We guarantee/.test(l.text)).reason).toBe(0);
    expect(spot.lines.find((l) => /law firm in your city/.test(l.text)).reason).toBe(1);
    expect(spot.lines.find((l) => l.text.includes(`${LOOP.aiDecideDays} business days`)).wrong).toBe(true);
  });

  it('takes the fixed reply, and turns down the AI draft\'s promises and leaks', () => {
    const write = step('human-in-the-loop', 'fix-the-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(spotText('human-in-the-loop'), write).ok).toBe(false);
    expect(write.model).toContain(`${LOOP.decideDays} business days`);
    expect(checkRewrite(write.model.replace(`${LOOP.decideDays} business days`, `${LOOP.aiDecideDays} business days`), write).ok).toBe(false);
  });

  it('takes a reply to the manager at the made-up reporting software company that keeps a person reading every reply', () => {
    const write = step('human-in-the-loop', 'answer-your-manager');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    const ticket = step('human-in-the-loop', 'ticket');
    expect(ticket.ticket).toMatch(/Wrenhollow Analytics \(a made-up company that sells reporting software\)/);
    expect(ticket.nodes['too-wide'].end).toBe('retry');
  });

  it('offers the review checklist for this edition as a download', () => {
    const build = step('human-in-the-loop', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-it-leaves-the-team.txt']);
    expect(build.downloads[0].content()).toMatch(/Tech Edition, Tutorial 5/);
  });
});

describe('Tutorial 6: tickets, specs and code (the sector tutorial)', () => {
  it('quotes the figures FACTS computes from the made-up incident, ticket export, ticket and release', () => {
    const { incident: i, desk: d, ticket: t, release: r, quiz: q } = TICKETS;
    expect([i.settingChanged, i.firstAlert, i.firstTicket, i.declared, i.fixed, i.resendConfirmed]).toEqual(['08:47', '08:52', '09:04', '09:10', '11:37', '11:55']);
    expect([i.tickets, i.customers]).toEqual([214, 131]);
    expect(i.minutesToFix).toBe(minutes(i.fixed) - minutes(i.firstAlert));
    expect(i.aiMinutes).toBe(minutes(i.fixed) - minutes(i.declared));
    expect([i.minutesToFix, i.aiMinutes]).toEqual([165, 147]);
    expect([d.tickets, d.customers, d.repeatTickets, d.hoursToFix, d.aiHours, d.hoursLeftOut]).toEqual([9, 5, 4, 19.5, 3, 16.5]);
    expect(d.repeatTickets).toBe(d.tickets - d.customers);
    expect(d.hoursLeftOut).toBe(d.hoursToFix - d.aiHours);
    expect([d.firstReport, d.fixed, d.aiFrom]).toEqual(['Dec 7, 15:30', 'Dec 8, 11:00', 'Dec 8, 08:00']);
    expect([t.pilot, t.trialAccounts]).toEqual([40, 1286]);
    expect([r.version, r.merged, r.notMerged]).toEqual(['4.2', 4, 2]);
    expect([q.tickets, q.customers]).toEqual([48, 30]);
  });

  it('plants an incident summary with a wrong start time, tickets counted as customers, an unconfirmed cause and a promised date', () => {
    const spot = step(SECTOR, 'check-the-ai');
    const { incident: i } = TICKETS;
    expect(spot.reasons).toEqual(['Gets a time wrong against the timeline', 'Counts tickets as customers', 'Gives a cause nobody confirmed', 'Promises a date nobody gave']);
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    const line = (re) => spot.lines.find((l) => re.test(l.text));
    expect([line(/began at/).wrong, line(/began at/).reason]).toEqual([true, 0]);
    expect(line(/began at/).text).toContain(i.declared);
    expect([line(/customers were affected/).wrong, line(/customers were affected/).reason]).toEqual([true, 1]);
    expect(line(/customers were affected/).text).toContain(String(i.tickets));
    expect([line(/surge/).wrong, line(/surge/).reason]).toEqual([true, 2]);
    expect([line(/permanent fix/).wrong, line(/permanent fix/).reason]).toEqual([true, 3]);
    expect(line(/Outbox/).wrong).toBeFalsy();
  });

  it('counts the ticket export right, and turns down the AI\'s figures', () => {
    const qs = step(SECTOR, 'ticket-export').questions;
    const { desk: d } = TICKETS;
    expect([d.customers, d.repeatTickets, d.hoursToFix, d.hoursLeftOut].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[0], String(d.tickets))).toBe(false);
    expect(checkAnswer(qs[2], String(d.aiHours))).toBe(false);
    expect(checkAnswer(qs[2], '19,5')).toBe(true);
  });

  it('takes a support reply that confirms what is known and promises no date, and turns down the AI draft\'s promises', () => {
    const write = step(SECTOR, 'support-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    for (const extra of [' It will be fixed by Friday.', ' We guarantee it will not happen again.', ' It was caused by a database update.']) {
      expect([extra, checkRewrite(write.model + extra, write).ok]).toEqual([extra, false]);
    }
  });

  it('walks the plan-change ticket at the made-up planning app maker to an engineer who reviews and runs the query', () => {
    const ticket = step(SECTOR, 'ticket');
    expect(ticket.ticket).toMatch(/Tindlecroft Apps \(a made-up company that makes a team-planning app/);
    expect(ticket.nodes.done.text).toContain(`exactly ${TICKETS.ticket.pilot} accounts changed`);
    expect(ticket.nodes.done.end).toBe(true);
    expect(ticket.nodes['too-soon'].end).toBe('retry');
  });

  it('offers the made-up ticket thread, its key masked, and the release-notes check as downloads', () => {
    const build = step(SECTOR, 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-ticket-thread.txt', 'release-notes-check.txt']);
    const thread = build.downloads[0].content();
    expect(thread).toMatch(/QUORREL SYSTEMS, RELEASE 4\.2/);
    expect(thread).toContain('key=[API key removed]');
    expect(build.downloads[1].content()).toMatch(/RELEASE NOTES CHECK/);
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

  it('swaps the worked case for a made-up software company\'s technical writer, with five planted claims', () => {
    const spot = step('make-the-case', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /cut two writer jobs/.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /without a review/.test(l.text)).wrong).toBe(true);
    expect(stepText(step('make-the-case', 'time-saved'))).toMatch(/Mossgarth Software/);
  });

  it('swaps the clinic ticket for a made-up hospital supplier\'s service desk', () => {
    const text = JSON.stringify(step('make-the-case', 'ticket'));
    expect(text).toMatch(/Cindermoss Medical Supply \(a made-up company that supplies hospitals\)/);
    expect(text).not.toMatch(/patient|clinic/i);
  });

  it('offers the one-page use-case template for this edition, the course\'s show-it piece', () => {
    const build = step('make-the-case', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['one-page-ai-use-case.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Tech Edition, Tutorial 7/);
    for (const part of ['The problem', 'How long it takes today', 'The pilot', 'The checks', 'Who reviews, and what stays human', 'How we will know it works']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/A person decides/);
  });
});
