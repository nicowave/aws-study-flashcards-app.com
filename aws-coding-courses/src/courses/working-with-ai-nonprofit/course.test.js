// Working with AI: Nonprofit and Development Edition: the edition shares the core course
// (../working-with-ai/) through editionOf (src/shared/edition.js), so these tests check two
// things. First, the sharing: each wrapped tutorial keeps the core's slug and step ids and swaps
// at least one step for a sector example (its work ticket always, its check-the-AI steps where
// the core example was not already a nonprofit one), and the core objects stay untouched.
// Second, the owner's rules, the same as the core's: no live AI, made-up examples labelled as
// made up and named in no other course, real organizations (NIST, OWASP) only as the source of
// a term, outside facts cited from an allowed host and read within the year, vendor-neutral, no
// legal, compliance or tax verdicts and no statistics, links between our sites with the old
// name, every tutorial ending in a Build it step with a "Learn what the AI just did" link, and
// every figure quoted in the text pinned from the wrappers' and the sector tutorial's FACTS.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import course from './index';
import core from '../working-with-ai/index';
import { FACTS as WORKS } from './tutorials/01-how-ai-works';
import { FACTS as LEARN } from './tutorials/02-learn-with-ai';
import { FACTS as READ } from './tutorials/04-read-what-the-ai-did';
import { FACTS as LOOP } from './tutorials/05-human-in-the-loop';
import { FACTS as GRANTS } from './tutorials/06-grants-donors-and-reports';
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
const SECTOR = 'grants-donors-and-reports';
const wrapped = course.tutorials.filter((t) => t.number > 0 && t.slug !== SECTOR);

// The organizations this edition invents, tutorial by tutorial (the core's own, such as
// Merrowind in the kept make-the-case steps, are checked by the core's test)
const ORGS = ['Larkspur Lane Food Bank', 'Halloway Center', 'Cindervale Community Garden', 'Tessaly Rural Water Program',
  'Kestrelford Tree Trust', 'Wickmere Street Community Health Outreach', 'Saltwick Community Kitchen', 'Corrowby Community Foundation',
  'Amberlow Literacy Partnership', 'Gildenbrook Arts Collective', 'Linnet Bay Refugee Welcome Service', 'Pennwhistle Youth Arts Trust',
  'Wrenfield Community Food Network', 'Ondrell Foundation', 'Velloran Welcome Center', 'Brookvane Wetlands Trust', 'Quintavelle Fund',
  'Thornacre Community Garden Project', 'Sorrelby Fund', 'Tellbrook Children\'s Fund'];
const CORE_ORGS = ['Quillmere', 'Odette', 'Brightwater', 'Brindlemoor', 'Marrowby', 'Fennick Hill', 'Bramblewick', 'Quellbrook', 'Thistlegate',
  'Mirelock', 'Plumhollow', 'Brackenmoor', 'Fernhallow', 'Merrowind', 'Tamberlyn'];

describe('the edition', () => {
  it('has a free Start here and a free Tutorial 1, the core\'s tutorials, the sector tutorial as 6 and the show-it piece as 7', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'how-ai-works', true], [2, 'learn-with-ai', false], [3, 'ask-for-useful-work', false],
      [4, 'read-what-the-ai-did', false], [5, 'human-in-the-loop', false], [6, SECTOR, false], [7, 'make-the-case', false],
    ]);
    expect(course.id).toBe('working-with-ai-nonprofit');
    expect(course.url).toBe('https://work-nonprofit.levelupstudyhub.com');
    expect(course.title).toBe('Working with AI: Nonprofit and Development Edition');
  });

  it('wraps every core tutorial but Start here: same slug and step ids, at least one step swapped, the core untouched', () => {
    expect(wrapped.map((t) => t.slug)).toEqual(core.tutorials.filter((t) => t.number > 0).map((t) => t.slug));
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      const swapped = t.steps.filter((s) => s !== c.steps.find((x) => x.id === s.id));
      expect([t.slug, t.steps.map((s) => s.id)]).toEqual([t.slug, c.steps.map((s) => s.id)]);
      expect([t.slug, swapped.length > 0]).toEqual([t.slug, true]);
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

  it('swaps every work ticket, and every check-the-AI step whose core example is not already a nonprofit one', () => {
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      for (const s of t.steps.filter((x) => x.kind === 'scenario' || x.kind === 'spot')) {
        const was = c.steps.find((x) => x.id === s.id);
        // make-the-case keeps its spot step: the core's worked case is the made-up Merrowind Foundation's grantee reports
        const kept = t.slug === 'make-the-case' && s.kind === 'spot';
        expect([`${t.slug}/${s.id}`, s === was]).toEqual([`${t.slug}/${s.id}`, kept]);
        if (!kept) expect([`${t.slug}/${s.id}`, stepText(s) === stepText(was)]).toEqual([`${t.slug}/${s.id}`, false]);
      }
    }
    expect(spotText('make-the-case')).toMatch(/Merrowind|grantee/);
  });

  it('adds up its hours in meta.json', () => {
    expect(course.hours).toBe(course.tutorials.reduce((n, t) => n + t.hours, 0));
  });

  it('uses the unlock card\'s default line, now that every planned tutorial is published', () => {
    expect(course.labels['unlock.allTutorials']).toBeUndefined();
  });

  it('keeps meta.json safe to put in the page\'s <meta> tags (no straight quotes or angle brackets)', () => {
    for (const key of ['title', 'pageTitle', 'description']) expect([key, /["<>]/.test(course[key])]).toEqual([key, false]);
  });

  it('answers the owner\'s questions in the FAQ: no live AI, no certification, no legal advice', () => {
    const answer = (q) => course.faq.find((f) => f.q === q)?.a;
    expect(answer('Does the course use a live AI?')).toMatch(/written in advance/);
    const cert = answer('Does it award a certification?');
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
    expect(answer('Is this legal or compliance advice?')).toMatch(/^No\./);
    expect(answer('Are the examples real?')).toMatch(/made up/);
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
    // The core's hosts: standards bodies and the AI and office-software makers' own documentation
    const HOSTS = ['nvlpubs.nist.gov', 'www.nist.gov', 'airc.nist.gov', 'genai.owasp.org', 'docs.claude.com', 'platform.claude.com', 'support.claude.com',
      'help.openai.com', 'platform.openai.com', 'support.google.com', 'cloud.google.com', 'learn.microsoft.com', 'support.microsoft.com'];
    const now = Date.now();
    for (const { t, s } of steps) {
      for (const src of s.sources || []) {
        const age = (now - Date.parse(`${src.checked}T00:00:00Z`)) / 86400000;
        const where = `${t.slug}/${s.id} ${src.url}`;
        expect([where, src.url.startsWith('https://'), HOSTS.includes(new URL(src.url).hostname), Boolean(src.title), /^\d{4}-\d{2}-\d{2}$/.test(src.checked), age >= 0 && age <= 365])
          .toEqual([where, true, true, true, true, true]);
      }
    }
  });

  it('adds no outside fact of its own: every source it cites is one the core already cites', () => {
    const coreSources = new Set(core.tutorials.flatMap((t) => t.steps.flatMap((s) => (s.sources || []).map((x) => JSON.stringify(x)))));
    for (const { t, s } of steps) {
      for (const src of s.sources || []) expect([`${t.slug}/${s.id}`, src.url, coreSources.has(JSON.stringify(src))]).toEqual([`${t.slug}/${s.id}`, src.url, true]);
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
    const named = sentences.filter((x) => /NIST|OWASP|National Institute/.test(x));
    expect(named.length).toBeGreaterThan(0);
    for (const line of named) {
      expect([line, /\d/.test(line.replace(/AI 600-1|LLM\d+:\d{4}|Tutorials? \d( (and|to) \d)?/g, ''))]).toEqual([line, false]);
    }
    for (const line of sentences.filter((x) => /\bAWS\b|Amazon/.test(x))) {
      expect([line, /aws-study-flashcards-app\.com/.test(line)]).toEqual([line, true]);
    }
  });

  it('labels the made-up organizations in every step that names them, and uses no stock or real-sounding sample names', () => {
    const MADE_UP = new RegExp([...ORGS, ...CORE_ORGS].join('|'));
    const named = steps.filter(({ s }) => MADE_UP.test(stepText(s)));
    // Every tutorial after Start here has a made-up organization
    expect(new Set(named.map(({ t }) => t.number))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up|invented/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    for (const org of ORGS) expect([org, allText.includes(org)]).toEqual([org, true]);
    expect(allText).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Initech|Globex|Initrode/i);
    // No real development bank, UN agency or well-known charity as an example
    expect(allText).not.toMatch(/World Bank|United Nations|UNICEF|UNHCR|USAID|Red Cross|Red Crescent|Oxfam|Save the Children|Gates Foundation|Ford Foundation|IMF\b/);
  });

  it('invents its own organizations: none of them appears in another course folder', () => {
    const root = new URL('..', import.meta.url).pathname;
    const files = [];
    const walk = (dir) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(js|json|md)$/.test(f)) files.push(p);
      }
    };
    for (const d of readdirSync(root)) if (d !== 'working-with-ai-nonprofit' && statSync(join(root, d)).isDirectory()) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const org of ORGS) expect([org, others.includes(org)]).toEqual([org, false]);
  });

  it('keeps a person in charge: no lesson says the AI replaces a colleague or decides, and the planted claims that do are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job)/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /cut two|replace|without a review|error-free|guarantee/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
  });

  it('gives no legal, compliance or tax verdicts, and quotes no statistics about AI or nonprofits', () => {
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, ...rest }) => rest)));
    expect(text).not.toMatch(/\b(HIPAA|GDPR|CCPA|FERPA)\b/);
    expect(text).not.toMatch(/complies with|satisf(y|ies) the (law|funder)|tax[- ]deductible/i);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (nonprofits|charities|organizations|companies|workers|employees|people|donors|funders)/i);
  });

  it('stays vendor-neutral: no AI product or company names in the lesson text', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ sources, ...rest }) => rest)));
    expect(text).not.toMatch(/ChatGPT|OpenAI|Claude|Anthropic|Gemini|Copilot|Microsoft|Google|Llama|Mistral|Perplexity|DeepSeek/);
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

  it('ends every tutorial with a Build it step and a "Learn what the AI just did" link to a sibling course', () => {
    const NOTE = (t) => (t.number === 0 ? 'Learn what the AI does underneath' : 'Learn what the AI just did');
    const SIBLINGS = ['analytics', 'tech', 'python', 'js', 'bash', 'typescript', 'react', 'ai', 'cloud', 'architect', 'developer', 'maps', 'ai-security-nonprofit'];
    for (const t of course.tutorials) {
      const last = t.steps.at(-1);
      const note = last.body.slice(Math.max(0, last.body.indexOf(NOTE(t))));
      const hosts = [...note.matchAll(/\]\(https:\/\/([a-z-]+)\.aws-study-flashcards-app\.com\)/g)].map((m) => m[1]);
      expect([t.slug, last.kind, last.body.includes(NOTE(t)), hosts.length > 0 && hosts.every((h) => SIBLINGS.includes(h))])
        .toEqual([t.slug, 'build', true, true]);
    }
  });

  it('gives every tutorial at least one check-the-AI step and a Build it step, and every paid one a quiz and flashcards', () => {
    for (const t of course.tutorials) {
      const kinds = new Set(t.steps.map((s) => s.kind));
      expect([t.slug, kinds.has('spot'), kinds.has('build')]).toEqual([t.slug, true, true]);
      if (t.number > 0) expect([t.slug, kinds.has('quiz'), kinds.has('cards')]).toEqual([t.slug, true, true]);
    }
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
    expect(allText).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{2712}\u{2714}-\u{27BF}]/u);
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
  });

  it('plants two wrong lines in the summary of the ground rules', () => {
    expect(step('start-here', 'try-check-the-ai').lines.filter((l) => l.wrong).length).toBe(2);
  });

  it('offers the ground-rules note for the sector as a download', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-ground-rules.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Nonprofit and development edition/);
    expect(page).toMatch(/AI drafts, I check, I decide/);
  });
});

describe('Tutorial 1: how AI works', () => {
  it('quotes the cutoff figures FACTS computes from the made-up volunteer expenses policy', () => {
    expect(WORKS).toEqual({ monthsSinceCutoff: 7, policyAfterCutoff: true, policyMonthsInForce: 5, mileageCentsPolicy: 40, mileageCentsAi: 65, claimDaysPolicy: 30, claimDaysAi: 90 });
    const qs = step('how-ai-works', 'cutoff-numbers').questions;
    expect(['7', '7 months'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '5')).toBe(false);
    expect(['no', 'No.'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[1], 'yes')).toBe(false);
    expect(checkAnswer(qs[2], '5')).toBe(true);
  });

  it('puts the policy\'s figures in the ticket\'s fix and the made-up ones in the AI draft', () => {
    const ticket = step('how-ai-works', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(`${WORKS.mileageCentsAi} cents`);
    expect(ticket.nodes.done.text).toContain(`${WORKS.mileageCentsPolicy} cents a mile, claims within ${WORKS.claimDaysPolicy} days`);
  });

  it('plants four wrong lines among right ones, the invented report among them', () => {
    const spot = step('how-ai-works', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    const line = spot.lines.find((l) => /Halloway/.test(l.text));
    expect(line.wrong).toBe(true);
    expect(line.explain).toMatch(/no such report/);
  });
});

describe('Tutorial 2: learn with AI', () => {
  it('quotes the figures FACTS computes from the made-up garden\'s volunteer hours', () => {
    expect(LEARN).toEqual({ hours: [3, 5, 6, 8, 43], hoursTotal: 65, hoursMean: 13, hoursMedian: 6, tutorMidRange: 23, hoursAboveMean: 1, extraVolunteer: 4, sixMedian: 5.5, sixMean: 11.5, sixTotal: 69, quoteThresholdGuide: 1000, quoteThresholdAi: 5000 });
    expect(LEARN.hoursTotal).toBe(LEARN.hours.reduce((n, x) => n + x, 0));
    expect(LEARN.hoursMean).toBe(LEARN.hoursTotal / LEARN.hours.length);
    expect(LEARN.sixTotal).toBe(LEARN.hoursTotal + LEARN.extraVolunteer);
    const qs = step('learn-with-ai', 'check-the-numbers').questions;
    expect(['6', '23', '13'].map((x) => checkAnswer(qs[0], x))).toEqual([true, false, false]);
    expect(checkAnswer(qs[1], '1')).toBe(true);
    expect(['5.5', '5,5'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[3], '11.5')).toBe(true);
    expect(checkAnswer(qs[3], '13')).toBe(false);
  });

  it('plants the tutor\'s mid-range as a wrong "median"', () => {
    const spot = step('learn-with-ai', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(3);
    expect(spot.lines.some((l) => l.wrong && l.text.includes(String(LEARN.tutorMidRange)))).toBe(true);
  });

  it('puts the field office guide\'s threshold in the ticket, and the AI\'s as the wrong one', () => {
    const text = JSON.stringify(step('learn-with-ai', 'ticket').nodes);
    expect(text).toContain(LEARN.quoteThresholdGuide.toLocaleString('en-US'));
    expect(text).toContain(LEARN.quoteThresholdAi.toLocaleString('en-US'));
  });

  it('offers the study log as a download', () => {
    const build = step('learn-with-ai', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-study-log.txt']);
    expect(build.downloads[0].content()).toMatch(/The source decides/);
  });
});

describe('Tutorial 3: ask for useful work', () => {
  it('takes the six-part request about the made-up tree trust, and turns down the vague one it replaces', () => {
    const write = step('ask-for-useful-work', 'write-the-request');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Write an email about the new planting day times.', write).ok).toBe(false);
  });

  it('takes a follow-up that keeps what works, and turns down starting over', () => {
    const write = step('ask-for-useful-work', 'write-a-follow-up');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('This is not right, start over from scratch and write a new email with a friendlier tone for the volunteers.', write).ok).toBe(false);
  });

  it('keeps the trustee summary ticket to the back office: no clinical advice', () => {
    const text = JSON.stringify(step('ask-for-useful-work', 'ticket'));
    expect(text).toMatch(/Wickmere Street Community Health Outreach/);
    expect(text).not.toMatch(/diagnos|dosage|prescri/i);
  });

  it('offers the request template for this edition as a download', () => {
    const build = step('ask-for-useful-work', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['useful-request-template.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Nonprofit and Development Edition, Tutorial 3/);
    expect(page).toMatch(/You decide what is sent/);
  });
});

describe('Tutorial 4: read what the AI did', () => {
  it('quotes the figures FACTS computes from the made-up tables', () => {
    expect(READ).toEqual({
      meals: { rows: 'B2:B7', aiRows: 'B2:B6', total: 19800, aiTotal: 15660, leftOut: 4140, leftOutMonth: 'June', missedRow: 7, average: 3300, roseEveryMonth: false, busiest: 'June' },
      grants: { aiCount: 5, count: 3, otherMonths: 2, february: 1 },
      reports: { all: 12, kisumu: 5, kisumuLate: 2, aiShare: 17, share: 40, rates: { Kisumu: 40, Mombasa: 50, Nakuru: 33.3 }, lowest: 'Nakuru' },
      ticket: { aiTotal: 399, total: 600, september: 201 },
    });
    expect(READ.meals.total - READ.meals.aiTotal).toBe(READ.meals.leftOut);
    expect(READ.meals.average * 6).toBe(READ.meals.total);
    expect(READ.grants.count + READ.grants.otherMonths).toBe(READ.grants.aiCount);
    expect(READ.ticket.total - READ.ticket.aiTotal).toBe(READ.ticket.september);
  });

  it('takes the right figures in the answer steps, and turns down the AI\'s', () => {
    const formula = step('read-what-the-ai-did', 'fix-the-formula').questions;
    expect(['B2:B7', '=SUM(B2:B7)'].map((x) => checkAnswer(formula[0], x))).toEqual([true, true]);
    expect(checkAnswer(formula[0], 'B2:B6')).toBe(false);
    expect(['19800', '19,800'].map((x) => checkAnswer(formula[1], x))).toEqual([true, true]);
    expect(checkAnswer(formula[1], '15660')).toBe(false);
    expect(checkAnswer(formula[2], '4140')).toBe(true);
    const query = step('read-what-the-ai-did', 'fix-the-query').questions;
    expect([checkAnswer(query[0], '3'), checkAnswer(query[0], '5'), checkAnswer(query[1], '2'), checkAnswer(query[2], 'the month column')]).toEqual([true, false, true, true]);
    const code = step('read-what-the-ai-did', 'fix-the-code').questions;
    expect(checkAnswer(code[0], '5')).toBe(true);
    expect(['40', '40%'].map((x) => checkAnswer(code[1], x))).toEqual([true, true]);
    expect(checkAnswer(code[1], '17')).toBe(false);
    expect(checkAnswer(code[2], 'Nakuru')).toBe(true);
    expect(checkAnswer(code[2], 'Kisumu')).toBe(false);
  });

  it('plants four wrong lines in each piece of work', () => {
    for (const id of ['check-the-formula', 'check-the-query', 'check-the-code']) expect([id, step('read-what-the-ai-did', id).lines.filter((l) => l.wrong).length]).toEqual([id, 4]);
  });

  it('takes a request for the work, and turns down "are you sure?"', () => {
    const write = step('read-what-the-ai-did', 'ask-for-the-work');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Are you sure? Is that right? Please double check your answer about the late reports and the rows.', write).ok).toBe(false);
  });

  it('offers the made-up partner reports as a download', () => {
    const build = step('read-what-the-ai-did', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-partner-reports.csv']);
    const rows = build.downloads[0].content().trim().split('\n');
    expect(rows[0]).toBe('report,office,days_to_arrive');
    expect(rows.length - 1).toBe(READ.reports.all);
  });
});

describe('Tutorial 5: human in the loop', () => {
  it('quotes the decision time FACTS holds', () => {
    expect(LOOP).toEqual({ decideDays: 10, aiDecideDays: 5 });
  });

  it('takes the fixed reply to the made-up welcome service\'s client, and turns down the AI draft\'s promises and leaks', () => {
    const write = step('human-in-the-loop', 'fix-the-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(spotText('human-in-the-loop'), write).ok).toBe(false);
    expect(write.model).toContain(`${LOOP.decideDays} working days`);
    expect(checkRewrite(write.model.replace(`${LOOP.decideDays} working days`, `${LOOP.aiDecideDays} working days`), write).ok).toBe(false);
  });

  it('plants five wrong lines in the AI draft', () => {
    expect(step('human-in-the-loop', 'check-the-ai').lines.filter((l) => l.wrong).length).toBe(5);
  });

  it('takes a reply to the manager that keeps a person approving', () => {
    const write = step('human-in-the-loop', 'answer-your-manager');
    expect(checkRewrite(write.model, write).ok).toBe(true);
  });

  it('offers the review checklist for this edition as a download', () => {
    const build = step('human-in-the-loop', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-it-leaves-the-team.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/BEFORE IT LEAVES THE TEAM/);
    expect(page).toMatch(/Nonprofit and Development Edition, Tutorial 5/);
  });
});

describe('Tutorial 6: grants, donors and reports (the sector tutorial)', () => {
  it('quotes the figures FACTS computes from the made-up records', () => {
    expect(GRANTS).toEqual({
      pantry: { visits: 2318, households: 587, people: 1642, stops: 9, volunteerHours: 1180, surveyed: 212, helped: 171, visitsPerHousehold: 3.9, aiPeople: 1700, peopleOverstated: 58, familiesOverstated: 1731 },
      classes: { sessions: 6, attendances: 28, people: 9, springPeople: 6, springAttendances: 24, peopleChange: 50, attendanceChange: 16.7, aiOverstated: 19 },
      ticket: { plantsTarget: 5000, plantsLogged: 3400, volunteerDays: 46, plantsShort: 1600 },
      garden: { sites: 4, gardeners: 63, visits: 1105, workshops: 38, pounds: 6400, surveyed: 52, eatMore: 41, wordLimit: 250 },
    });
    const { pantry: p, classes: c, ticket } = GRANTS;
    expect(p.aiPeople - p.people).toBe(p.peopleOverstated);
    expect(p.visits - p.households).toBe(p.familiesOverstated);
    expect(c.attendances - c.people).toBe(c.aiOverstated);
    expect(Math.round(((c.people - c.springPeople) / c.springPeople) * 100)).toBe(c.peopleChange);
    expect(ticket.plantsTarget - ticket.plantsLogged).toBe(ticket.plantsShort);
  });

  it('plants a funder report that counts visits as families, rounds up reach, claims an outcome and invents a quote', () => {
    const spot = step(SECTOR, 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.reasons).toEqual(['Gets a number wrong', 'Claims a result the records don\'t show', 'Invents a quote or a story']);
    const wrong = (re) => spot.lines.find((l) => re.test(l.text)).wrong;
    expect(wrong(new RegExp(`${GRANTS.pantry.visits.toLocaleString('en-US')} families`))).toBe(true);
    expect(wrong(new RegExp(`more than ${GRANTS.pantry.aiPeople.toLocaleString('en-US')} people`))).toBe(true);
    expect(wrong(/fallen by half/)).toBe(true);
    expect(wrong(/One mother told us/)).toBe(true);
    expect(wrong(new RegExp(`${GRANTS.pantry.volunteerHours.toLocaleString('en-US')} hours`))).toBeFalsy();
  });

  it('takes unique people, not attendances, in the answer step', () => {
    const qs = step(SECTOR, 'count-people').questions;
    const { classes: c } = GRANTS;
    expect([c.attendances, c.people, c.aiOverstated, c.peopleChange].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[1], String(c.attendances))).toBe(false);
    expect(['16.7', '16.7%', '17'].map((x) => checkAnswer(qs[4], x))).toEqual([true, true, true]);
    expect(checkAnswer(qs[4], '50')).toBe(false);
  });

  it('takes a donor story told with dignity and consent, and turns down the AI\'s pity story', () => {
    const write = step(SECTOR, 'donor-story');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    expect(write.source).toMatch(/desperate|starving/);
  });

  it('keeps the outcomes section in people\'s hands in the ticket: only the records\' figures reach the funder', () => {
    const text = JSON.stringify(step(SECTOR, 'ticket').nodes);
    expect(text).toContain(GRANTS.ticket.plantsLogged.toLocaleString('en-US'));
    expect(text).toContain(GRANTS.ticket.plantsTarget.toLocaleString('en-US'));
    expect(step(SECTOR, 'ticket').nodes.done.end).toBe(true);
  });

  it('offers the made-up fact sheet and the claims check as downloads, and builds from the fact sheet only', () => {
    const build = step(SECTOR, 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-garden-fact-sheet.txt', 'report-claims-check.txt']);
    const sheet = build.downloads[0].content();
    expect(sheet.split('\n').slice(0, 3).join(' ')).toMatch(/Made up for practice.*invented/s);
    for (const n of [GRANTS.garden.gardeners, GRANTS.garden.workshops, GRANTS.garden.surveyed, GRANTS.garden.eatMore]) expect([n, sheet.includes(String(n))]).toEqual([n, true]);
    expect(build.downloads[1].content()).toMatch(/CLAIMS CHECK/);
    expect(build.body).toMatch(/made[- ]up/i);
    expect(build.body).toMatch(/\[Data Analytics Basics\]\(https:\/\/analytics\.aws-study-flashcards-app\.com\)/);
  });
});

describe('Tutorial 7: make the case', () => {
  it('quotes the core\'s figures, as the worked case is the core\'s', () => {
    expect(CASE).toBe(CORE_CASE);
    const qs = step('make-the-case', 'time-saved').questions;
    expect([CASE.todayAvg, CASE.trialAvg, CASE.savedPerReport, CASE.savedPerMonthHours, CASE.overstatedHours].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true, true]);
  });

  it('swaps the clinic ticket for a made-up children\'s charity\'s supporter care team, with no tax advice', () => {
    const text = JSON.stringify(step('make-the-case', 'ticket'));
    expect(text).toMatch(/Tellbrook Children's Fund|Tellbrook Children\\'s Fund/);
    expect(text).toMatch(/supporter care/);
    expect(text).not.toMatch(/patient|gift aid|tax[- ]deductible/i);
  });

  it('offers the one-page use-case template for this edition, the course\'s show-it piece', () => {
    const build = step('make-the-case', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['one-page-ai-use-case.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Nonprofit and Development Edition, Tutorial 7/);
    for (const part of ['The problem', 'How long it takes today', 'The pilot', 'The checks', 'Who reviews, and what stays human', 'How we will know it works']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/A person decides/);
  });
});
