// Working with AI to Level Up Your Career: the owner's rules for the course text. No live
// AI (every practice answer says it was written in advance), made-up examples labelled as
// made up, real organizations (NIST, OWASP) only as the source of a term and never with a
// figure, outside facts cited from an allowed host and read within the year, links between
// our sites written with the old name, every tutorial ending in a Build it step with a
// "Learn what the AI just did" link, figures quoted in the text pinned from each tutorial's
// FACTS, and answers that keep a person in charge.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import course from './index';
import { FACTS } from './tutorials/01-how-ai-works';
import { FACTS as LEARN } from './tutorials/02-learn-with-ai';
import { FACTS as READ } from './tutorials/04-read-what-the-ai-did';
import { FACTS as CASE } from './tutorials/06-make-the-case';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));
const allText = JSON.stringify(course);
const stepText = (s) => JSON.stringify(s);
const step = (slug, id) => course.tutorials.find((t) => t.slug === slug).steps.find((s) => s.id === id);

describe('the course', () => {
  it('has a free Start here and a free Tutorial 1, then the paid tutorials, with the planned slugs in order', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'how-ai-works', true], [2, 'learn-with-ai', false], [3, 'ask-for-useful-work', false],
      [4, 'read-what-the-ai-did', false], [5, 'human-in-the-loop', false], [6, 'make-the-case', false],
    ]);
  });

  it('uses the unlock card\'s default line, now that every planned tutorial is published', () => {
    expect(course.labels['unlock.allTutorials']).toBeUndefined();
  });

  it('adds up its hours in meta.json', () => {
    expect(course.hours).toBe(course.tutorials.reduce((n, t) => n + t.hours, 0));
  });

  it('keeps meta.json safe to put in the page\'s <meta> tags (no straight quotes or angle brackets)', () => {
    for (const key of ['title', 'pageTitle', 'description']) expect([key, /["<>]/.test(course[key])]).toEqual([key, false]);
  });

  it('answers the two questions the owner asked for in the FAQ', () => {
    const qs = course.faq.map((f) => f.q);
    expect(qs).toContain('Does the course use a live AI?');
    expect(qs).toContain('Does it award a certification?');
    const cert = course.faq.find((f) => f.q === 'Does it award a certification?').a;
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
  });
});

describe('lesson text', () => {
  it('never calls a live AI, and says every practice AI answer was written in advance', () => {
    expect(step('start-here', 'how-it-works').body).toMatch(/No live AI runs on this site/);
    expect(course.faq.find((f) => f.q === 'Does the course use a live AI?').a).toMatch(/written in advance/);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      expect([`${t.slug}/${s.id}`, /written in advance for this lesson/.test(s.task)]).toEqual([`${t.slug}/${s.id}`, true]);
    }
  });

  it('cites an https source on an allowed host, read within the last year, wherever it cites one', () => {
    // Standards bodies and the AI and office-software makers' own documentation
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

  it('names real organizations only as the source of a term, never with a figure (NIST and OWASP; AWS only in links to our own games)', () => {
    // Every piece of lesson text, sources left out (they name their publisher by design)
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
      // A document's own number (NIST AI 600-1, LLM09:2025) is a name, not a figure
      expect([line, /\d/.test(line.replace(/AI 600-1|LLM\d+:\d{4}/g, ''))]).toEqual([line, false]);
    }
    for (const line of sentences.filter((x) => /\bAWS\b|Amazon/.test(x))) {
      expect([line, /aws-study-flashcards-app\.com/.test(line)]).toEqual([line, true]);
    }
  });

  it('labels the made-up organizations in every step that names them, and uses no stock or real-sounding sample names', () => {
    // Every invented organization in the lessons, tutorial by tutorial
    const MADE_UP = /Quillmere|Odette|Brightwater|Brindlemoor|Marrowby|Fennick Hill|Bramblewick|Quellbrook|Thistlegate|Mirelock|Plumhollow|Brackenmoor|Fernhallow|Merrowind|Tamberlyn/;
    const named = steps.filter(({ s }) => MADE_UP.test(stepText(s)));
    // Start here has no example organization; every tutorial after it does
    expect(new Set(named.map(({ t }) => t.number))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    expect(allText).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Initech|Globex|Initrode/i);
  });

  it('keeps a person in charge: no lesson says the AI replaces a colleague or decides for you', () => {
    // The planted claims in check-the-AI steps are the exception: they are marked wrong
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job)/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /cut two|replace|without a review|error-free|guarantee/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
  });

  it('marks the planted source as invented where it is explained', () => {
    const line = step('how-ai-works', 'check-the-ai').lines.find((l) => /Brightwater/.test(l.text));
    expect(line.wrong).toBe(true);
    expect(line.explain).toMatch(/no such study/);
  });

  it('stays vendor-neutral: no AI product or company names in the lesson text', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ sources, ...rest }) => rest)));
    expect(text).not.toMatch(/ChatGPT|OpenAI|Claude|Anthropic|Gemini|Copilot|Microsoft|Google|Llama|Mistral/);
  });

  it('writes links between our sites with the old name, so onThisName() can keep the visitor on theirs', () => {
    // The course's own text (siblings come from courseSites.js, which has its own test)
    // The course's own address (meta.json url) is on levelupstudyhub.com only (owner, 2026-12-12): not lesson text
    const { siblings, url: ownAddress, ...own } = course;
    const text = JSON.stringify(own);
    const links = [...text.matchAll(/\]\((https:[^)]+)\)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(0);
    for (const url of links) expect([url, new URL(url).hostname.endsWith('aws-study-flashcards-app.com')]).toEqual([url, true]);
    expect(text).not.toMatch(/levelupstudyhub\.com/);
  });

  it('ends every tutorial with a Build it step and a "Learn what the AI just did" link to a sibling course', () => {
    // Start here has no AI answer to learn from: its note points at the subject courses all the same
    const NOTE = (t) => (t.number === 0 ? 'Learn what the AI does underneath' : 'Learn what the AI just did');
    const SIBLINGS = ['analytics', 'tech', 'python', 'js', 'bash', 'typescript', 'react', 'ai', 'cloud', 'architect', 'developer', 'maps'];
    for (const t of course.tutorials) {
      const last = t.steps.at(-1);
      const note = last.body.slice(Math.max(0, last.body.indexOf(NOTE(t))));
      const hosts = [...note.matchAll(/\]\(https:\/\/([a-z]+)\.aws-study-flashcards-app\.com\)/g)].map((m) => m[1]);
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

  it('spreads quiz answers over the options (no position used for more than 40% of answers)', () => {
    const answers = steps.filter(({ s }) => s.kind === 'quiz').flatMap(({ s }) => s.questions.map((q) => q.answer));
    const counts = answers.reduce((m, a) => ({ ...m, [a]: (m[a] || 0) + 1 }), {});
    for (const n of Object.values(counts)) expect(n / answers.length).toBeLessThanOrEqual(0.4);
    for (const { s } of steps.filter(({ s }) => s.kind === 'quiz')) {
      const per = s.questions.reduce((m, q) => ({ ...m, [q.answer]: (m[q.answer] || 0) + 1 }), {});
      for (const n of Object.values(per)) expect(n).toBeLessThanOrEqual(Math.ceil(s.questions.length / 2));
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
  const write = step('start-here', 'tell-your-manager');
  it('takes a message that keeps a person in charge, and turns down one that leaves out the check or hands over the decision', () => {
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('I only use the approved tool with made-up information, no customer data. I check everything it writes and the final call is mine.', write).ok).toBe(true);
    expect(checkRewrite('I will use the approved tool with made-up information only, no customer data, and I will decide what to send based on it.', write).ok).toBe(false);
    expect(checkRewrite('I will use the approved tool with public information only. I review everything, and then the AI decides what is best to send.', write).ok).toBe(false);
    expect(checkRewrite('I will use AI tools for my work and check what they write, and I make the final decision.', write).ok).toBe(false);
  });

  it('offers the ground-rules note as a download', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-ground-rules.txt']);
    expect(build.downloads[0].content()).toMatch(/AI drafts, I check, I decide/);
  });
});

describe('Tutorial 1: how AI works', () => {
  it('quotes the cutoff figures FACTS computes', () => {
    expect(FACTS).toEqual({ monthsSinceCutoff: 5, policyAfterCutoff: true, policyMonthsInForce: 3, mealLimitPolicy: 60, mealLimitAi: 75, receiptsOverPolicy: 25, receiptsOverAi: 50 });
    const qs = step('how-ai-works', 'cutoff-numbers').questions;
    expect(['5', '5 months', ' 5 Months'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true, true]);
    expect(['6', '4'].map((x) => checkAnswer(qs[0], x))).toEqual([false, false]);
    expect(['no', 'No.', 'NO'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true, true]);
    expect(checkAnswer(qs[1], 'yes')).toBe(false);
    expect(checkAnswer(qs[2], '3')).toBe(true);
  });

  it('puts the right figures in the ticket and the made-up ones in the AI draft', () => {
    const ticket = step('how-ai-works', 'ticket');
    expect(ticket.nodes.draft.text).toMatch(/\$75 a day.*over \$50/);
    expect(ticket.nodes.policy.text).toMatch(/\$60 a day.*over \$25/);
    expect(ticket.nodes.done.text).toMatch(/\$60 a day, receipts over \$25/);
  });

  it('plants four wrong lines among right ones in the AI\'s explanation of itself', () => {
    const spot = step('how-ai-works', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
  });
});

describe('Tutorial 2: learn with AI', () => {
  it('quotes the figures FACTS computes', () => {
    expect(LEARN).toEqual({ calls: [4, 6, 7, 9, 44], callsTotal: 70, callsMean: 14, callsMedian: 7, tutorMidRange: 24, callsAboveMean: 1, extraCall: 5, sixMedian: 6.5, sixMean: 12.5, receiptYearsGuide: 7, receiptYearsAi: 3 });
    const qs = step('learn-with-ai', 'check-the-numbers').questions;
    expect([['7', true], ['24', false], ['14', false]].map(([x]) => checkAnswer(qs[0], x))).toEqual([true, false, false]);
    expect(checkAnswer(qs[2], '6.5')).toBe(true);
    expect(checkAnswer(qs[2], '6,5')).toBe(true);
    expect(checkAnswer(qs[3], '12.5')).toBe(true);
    expect(checkAnswer(qs[3], '14')).toBe(false);
  });

  it('plants the tutor\'s mid-range as a wrong "median"', () => {
    const spot = step('learn-with-ai', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(3);
    expect(spot.lines.some((l) => l.wrong && l.text.includes(String(LEARN.tutorMidRange)))).toBe(true);
  });

  it('takes a tutor request, and turns down one that asks for the work to be done', () => {
    const write = step('learn-with-ai', 'tutor-request');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Explain what a median is and then do my homework on it, write the report for me in plain words.', write).ok).toBe(false);
  });

  it('turns down an explanation that says the tool knows the latest', () => {
    const write = step('learn-with-ai', 'explain-it-back');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('The AI tool knows the latest policy because it is always up to date with the training data and the cutoff.', write).ok).toBe(false);
  });

  it('offers the study log as a download', () => {
    const build = step('learn-with-ai', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-study-log.txt']);
    expect(build.downloads[0].content()).toMatch(/The source decides/);
  });
});

describe('Tutorial 3: ask for useful work', () => {
  it('takes the six-part request, and turns down the vague one it replaces', () => {
    const write = step('ask-for-useful-work', 'write-the-request');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Write an email about the new Saturday hours.', write).ok).toBe(false);
  });

  it('takes a follow-up that keeps what works, and turns down starting over', () => {
    const write = step('ask-for-useful-work', 'write-a-follow-up');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('This is not right, start over from scratch and write a new email with a friendlier tone for the volunteers.', write).ok).toBe(false);
  });

  it('offers the request template as a download', () => {
    const build = step('ask-for-useful-work', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['useful-request-template.txt']);
    expect(build.downloads[0].content()).toMatch(/You decide what is sent/);
  });
});

describe('Tutorial 4: read what the AI did', () => {
  it('quotes the figures FACTS computes', () => {
    expect(READ).toEqual({
      donations: { rows: 'B2:B7', aiRows: 'B2:B6', total: 27720, aiTotal: 21660, leftOut: 6060, leftOutMonth: 'June', missedRow: 7, average: 4620, roseEveryMonth: false },
      permits: { aiCount: 5, count: 3, otherMonths: 2, february: 1 },
      invoices: { all: 12, north: 5, northLate: 2, aiShare: 17, share: 40, rates: { North: 40, South: 50, East: 33.3 }, lowest: 'East' },
      ticket: { aiTotal: 312, total: 468, september: 156 },
    });
    expect(READ.donations.total - READ.donations.aiTotal).toBe(READ.donations.leftOut);
    expect(READ.permits.count + READ.permits.otherMonths).toBe(READ.permits.aiCount);
  });

  it('takes the right figures in the answer steps, and turns down the AI\'s', () => {
    const formula = step('read-what-the-ai-did', 'fix-the-formula').questions;
    expect(['B2:B7', '=SUM(B2:B7)'].map((x) => checkAnswer(formula[0], x))).toEqual([true, true]);
    expect(checkAnswer(formula[0], 'B2:B6')).toBe(false);
    expect(['27720', '$27,720'].map((x) => checkAnswer(formula[1], x))).toEqual([true, true]);
    expect(checkAnswer(formula[1], '21660')).toBe(false);
    const code = step('read-what-the-ai-did', 'fix-the-code').questions;
    expect(['40', '40%'].map((x) => checkAnswer(code[1], x))).toEqual([true, true]);
    expect(checkAnswer(code[1], '17')).toBe(false);
    expect(checkAnswer(code[2], 'East')).toBe(true);
  });

  it('plants four wrong lines in each piece of work', () => {
    for (const id of ['check-the-formula', 'check-the-query', 'check-the-code']) expect([id, step('read-what-the-ai-did', id).lines.filter((l) => l.wrong).length]).toEqual([id, 4]);
  });

  it('takes a request for the work, and turns down "are you sure?"', () => {
    const write = step('read-what-the-ai-did', 'ask-for-the-work');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Are you sure? Is that right? Please double check your answer about the late invoices and the rows.', write).ok).toBe(false);
  });

  it('offers the made-up invoices as a download', () => {
    const build = step('read-what-the-ai-did', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-invoices.csv']);
    expect(build.downloads[0].content().split('\n')[0]).toBe('invoice,region,days_to_pay');
  });
});

describe('Tutorial 5: human in the loop', () => {
  it('takes the fixed reply, and turns down the AI draft\'s promises and leaks', () => {
    const write = step('human-in-the-loop', 'fix-the-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    const draft = step('human-in-the-loop', 'check-the-ai').lines.map((l) => l.text).join(' ');
    expect(checkRewrite(draft, write).ok).toBe(false);
    expect(checkRewrite(write.model.replace('within 10 working days', 'within 5 working days'), write).ok).toBe(false);
  });

  it('takes a reply to the manager that keeps a person approving, and turns down one where the AI decides', () => {
    const write = step('human-in-the-loop', 'answer-your-manager');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Thanks, Ines. Let the AI decide which replies to send, using the approved tool only, and we will measure the minutes for a month.', write).ok).toBe(false);
  });

  it('offers the review checklist as a download', () => {
    const build = step('human-in-the-loop', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-it-leaves-the-team.txt']);
    expect(build.downloads[0].content()).toMatch(/BEFORE IT LEAVES THE TEAM/);
  });
});

describe('Tutorial 6: make the case', () => {
  it('quotes the figures FACTS computes, with the review counted in the time saved', () => {
    expect(CASE).toEqual({ todayTimes: [48, 55, 46, 52, 49], trialTimes: [22, 19, 24, 18, 17], trialReports: 5, todayAvg: 50, trialAvg: 20, savedPerReport: 30, shareSaved: 60, reportsPerMonth: 12, savedPerMonthMinutes: 360, savedPerMonthHours: 6, corrected: 3, aiDraftMinutes: 4, aiClaimSaved: 46, aiClaimMonthHours: 9.2, overstatedHours: 3.2 });
    expect(CASE.savedPerMonthHours * 60).toBe(CASE.savedPerReport * CASE.reportsPerMonth);
    const qs = step('make-the-case', 'time-saved').questions;
    expect([50, 20, 30, 6, 3.2].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true, true]);
    expect(checkAnswer(qs[2], '46')).toBe(false);
    expect(checkAnswer(qs[3], '9.2')).toBe(false);
  });

  it('takes the honest summary, and turns down the AI draft\'s inflated claims', () => {
    const write = step('make-the-case', 'write-the-summary');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    const draft = step('make-the-case', 'check-the-ai').lines.map((l) => l.text).join(' ');
    expect(checkRewrite(draft, write).ok).toBe(false);
    expect(checkRewrite(write.model.replace('for calls with grantees', 'so we can cut two jobs'), write).ok).toBe(false);
  });

  it('offers the one-page use-case template, the course\'s show-it piece', () => {
    const build = step('make-the-case', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['one-page-ai-use-case.txt']);
    const page = build.downloads[0].content();
    for (const part of ['The problem', 'How long it takes today', 'The pilot', 'The checks', 'Who reviews, and what stays human', 'How we will know it works']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/A person decides/);
  });
});
