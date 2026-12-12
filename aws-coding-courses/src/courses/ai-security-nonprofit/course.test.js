// AI Security: Nonprofit Edition: the edition shares the core course (../ai-security/) through
// editionOf (src/shared/edition.js), so these tests check two things. First, the sharing: each
// wrapped tutorial keeps the core's slug and step ids, swaps its check-the-AI step and its work
// ticket for sector examples, says "organization" where the core says "employer" (volunteers have
// no employer), and the core objects stay untouched. Second, the owner's rules, the same as the
// core's: no live AI, made-up examples labelled as made up and named in no other course, real
// organizations (NIST, OWASP) only as the source of a term, outside facts cited from NIST or
// OWASP and read within the year, defence only, no legal or compliance verdicts and no
// statistics, vendor-neutral, links between our sites with the old name, every tutorial ending
// in a Build it step with a "Learn more" link, and every figure quoted in the text pinned from
// the wrappers' and the sector tutorial's FACTS.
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
import { FACTS as PROTECT } from './tutorials/05-protecting-the-people-you-serve';
import { FACTS as INCIDENTS } from './tutorials/05-policy-and-incidents';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));
const allText = JSON.stringify(course);
const stepText = (s) => JSON.stringify(s);
const step = (slug, id) => course.tutorials.find((t) => t.slug === slug).steps.find((s) => s.id === id);
const coreTutorial = (slug) => core.tutorials.find((t) => t.slug === slug);
const spotText = (slug) => step(slug, 'check-the-ai').lines.map((l) => l.text).join(' ');
const SECTOR = 'protecting-the-people-you-serve';
const wrapped = course.tutorials.filter((t) => t.number > 0 && t.slug !== SECTOR);
// The core's text with "employer" read as "organization", the only change a kept step gets
const sameAsCore = (s, c) => {
  const norm = (x) => JSON.stringify(x).replace(/\b(your|Your|my|the|their) (employer|organization)\b/g, '$1 ORG');
  return norm(s) === norm(c);
};

// Every organization this edition invents, tutorial by tutorial (the downloads' made-up
// practice note and example card included). The core's own names are not listed here: the
// core's test checks that they appear in no other course folder, this file included.
const ORGS = ['Ostlebury Arts Collective', 'Ambrey Lane Meals', 'Wickstead Food Bank', 'Corrie Bank Welcome Center', 'Penmarrow Youth Music Project',
  'Ferncastle Rivers Trust', 'Hollins Cross Food Bank', 'Garrowby Packaging', 'Ardmere Development Partners', 'Brockhurst Haulage',
  'Wenlow Health Outreach', 'Sandmere Rural Water Program', 'Arnsby Community Foundation', 'Little Fenn Youth Trust', 'Ravensford Advice Center',
  'Wyckholm Welcome Center', 'Halden Rise Foundation', 'Marlowgate Neighborhood Pantry'];

describe('the edition', () => {
  it('has a free Start here and a free Tutorial 1, the core\'s tutorials, the sector tutorial as 5 and the show-it piece as 6', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'what-goes-wrong', true], [2, 'what-goes-where', false], [3, 'prompt-injection', false],
      [4, 'agents-and-permissions', false], [5, SECTOR, false], [6, 'policy-and-incidents', false],
    ]);
    expect(course.id).toBe('ai-security-nonprofit');
    expect([course.mark, course.accent]).toEqual(['SEC', '#7ee0ff']);
    expect(course.url).toBe('https://ai-security-nonprofit.levelupstudyhub.com');
    expect(course.title).toBe('AI Security: Nonprofit Edition');
  });

  it('wraps every core tutorial but Start here: same slug and step ids, at least one step swapped, the core untouched', () => {
    expect(wrapped.map((t) => t.slug)).toEqual(core.tutorials.filter((t) => t.number > 0).map((t) => t.slug));
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      expect([t.slug, t.steps.map((s) => s.id)]).toEqual([t.slug, c.steps.map((s) => s.id)]);
      const swapped = t.steps.filter((s) => !sameAsCore(s, c.steps.find((x) => x.id === s.id)));
      expect([t.slug, swapped.length > 0]).toEqual([t.slug, true]);
      for (const s of t.steps) expect([t.slug, s.id, c.steps.includes(s)]).toEqual([t.slug, s.id, false]);
    }
    expect(coreTutorial('policy-and-incidents').number).toBe(5);
    expect(core.tutorials.map((t) => t.number)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(JSON.stringify(core.tutorials)).toMatch(/your employer/);
  });

  it('writes its own Start here, sharing no step with the core\'s', () => {
    const own = course.tutorials[0];
    const c = coreTutorial('start-here');
    for (const s of own.steps) expect([s.id, c.steps.includes(s), stepText(s) === stepText(c.steps.find((x) => x.id === s.id))]).toEqual([s.id, false, false]);
  });

  it('swaps every check-the-AI step and work ticket for a sector example', () => {
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      const swappable = t.steps.filter((s) => s.kind === 'spot' || s.kind === 'scenario');
      expect([t.slug, swappable.length]).toEqual([t.slug, 2]);
      for (const s of swappable) expect([`${t.slug}/${s.id}`, sameAsCore(s, c.steps.find((x) => x.id === s.id))]).toEqual([`${t.slug}/${s.id}`, false]);
    }
  });

  it('says "organization", not "employer": volunteers have no employer', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ avoid, ...rest }) => rest)));
    expect(text).not.toMatch(/\b(your|Your|my|the|their) employer\b/);
    for (const t of course.tutorials) {
      for (const d of t.steps.flatMap((s) => s.downloads || [])) expect([d.filename, /\b(your|my|the|their) employer\b/i.test(d.content())]).toEqual([d.filename, false]);
    }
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

  it('answers the owner\'s questions in the FAQ: no live AI, no hacking, no certification, no legal advice', () => {
    const answer = (q) => course.faq.find((f) => f.q === q)?.a;
    expect(answer('Does the course use a live AI?')).toMatch(/written in advance/);
    expect(answer('Will it teach me to hack?')).toMatch(/^No\./);
    const cert = answer('Does it award a certification?');
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
    expect(answer('Is this legal or compliance advice?')).toMatch(/^No\./);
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

  it('labels the made-up organizations in every step that names them, and uses no stock or real-sounding sample names', () => {
    const MADE_UP = new RegExp(ORGS.join('|'));
    const named = steps.filter(({ s }) => MADE_UP.test(stepText(s)));
    // Start here has a made-up team but no organization; every tutorial after it has one
    expect(new Set(named.map(({ t }) => t.number))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up|invented/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    // The downloads are functions: their text counts too
    const withDownloads = allText + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');
    for (const org of ORGS) expect([org, withDownloads.includes(org)]).toEqual([org, true]);
    expect(withDownloads).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Initech|Globex|Initrode/i);
    expect(withDownloads).not.toMatch(/World Bank|United Nations|UNICEF|UNHCR|USAID|Red Cross|Red Crescent|Oxfam|Save the Children|Gates Foundation|Ford Foundation|IMF\b/);
    // The made-up practice note and example card say so at the top
    const note = step('what-goes-where', 'build-it').downloads.find((d) => /made-up/.test(d.filename)).content();
    expect(note.split('\n').slice(0, 2).join(' ')).toMatch(/MADE UP.*invented/s);
    const example = step(SECTOR, 'build-it').downloads.find((d) => /made-up/.test(d.filename)).content();
    expect(example.split('\n')[0]).toMatch(/^MADE-UP EXAMPLE: everything below is invented/);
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
    for (const d of readdirSync(root)) if (d !== 'ai-security-nonprofit' && statSync(join(root, d)).isDirectory()) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const org of ORGS) expect([org, others.includes(org)]).toEqual([org, false]);
  });

  it('keeps a person in charge: the planted claims that hand over the decision, blame a person or wave a risk away are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job)/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /without asking|no need to|don't need to review|can't be tricked|never store|full access|carelessly|can't happen again|fully anonymous|any free AI app|removes it everywhere/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
  });

  it('teaches defence only: no working attack text, and every Build it step works on made-up information or none', () => {
    expect(allText).not.toMatch(/ignore (all )?(previous|prior|earlier) instructions/i);
    for (const t of course.tutorials) {
      const build = t.steps.find((s) => s.kind === 'build');
      expect([t.slug, /made[- ]up|nothing private/i.test(build.body)]).toEqual([t.slug, true]);
    }
    expect(course.faq.find((f) => f.q === 'Will it teach me to hack?').a).toMatch(/never asks you to attack, test or get around any system/);
  });

  it('gives no legal or compliance verdicts, and quotes no statistics about AI, nonprofits or breaches', () => {
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, ...rest }) => rest)));
    expect(text).not.toMatch(/\b(HIPAA|GDPR|CCPA|FERPA)\b/);
    expect(text).not.toMatch(/complies with|satisf(y|ies) the (law|funder)/i);
    const compliant = [JSON.stringify(course.faq), text].join(' ').split(/[.!?]\s+/).filter((x) => /compliant with/i.test(x));
    for (const line of compliant) expect([line, /doesn(\\'|')t make|not make/.test(line)]).toEqual([line, true]);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (nonprofits|charities|companies|organizations|businesses|workers|employees|people|breaches|firms|volunteers)/i);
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

  it('ends every tutorial with a Build it step and a "Learn more" link to a sibling course', () => {
    const SIBLINGS = ['work', 'work-nonprofit', 'tech', 'analytics', 'python', 'js', 'bash', 'typescript', 'react', 'ai', 'cloud', 'architect', 'developer', 'maps'];
    for (const t of course.tutorials) {
      const last = t.steps.at(-1);
      const at = last.body.indexOf('**Learn more.**');
      const note = at < 0 ? '' : last.body.slice(at);
      const hosts = [...note.matchAll(/\]\(https:\/\/([a-z-]+)\.aws-study-flashcards-app\.com\)/g)].map((m) => m[1]);
      expect([t.slug, last.kind, at >= 0, hosts.length > 0 && hosts.every((h) => SIBLINGS.includes(h))])
        .toEqual([t.slug, 'build', true, true]);
    }
    // The sector tutorial points to the flagship's nonprofit edition
    expect(step(SECTOR, 'build-it').body).toMatch(/\]\(https:\/\/work-nonprofit\.aws-study-flashcards-app\.com\)/);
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
  it('quotes the week FACTS computes from the made-up volunteer office', () => {
    expect(START).toEqual({ drafts: 12, stayedInside: 7, toDonors: 3, toPartner: 2, outsideWithFigures: 2, reviewMinutes: 5, leftTheTeam: 5, reviewMinutesTotal: 25 });
    expect(START.stayedInside + START.leftTheTeam).toBe(START.drafts);
    expect(START.toDonors + START.toPartner).toBe(START.leftTheTeam);
    expect(START.leftTheTeam * START.reviewMinutes).toBe(START.reviewMinutesTotal);
    const qs = step('start-here', 'try-a-calculation').questions;
    expect(['5', '5 drafts'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '12')).toBe(false);
    expect(checkAnswer(qs[1], '2')).toBe(true);
    expect(['25', '25 minutes'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '60')).toBe(false);
  });

  it('takes a plan that stops and tells someone quickly, and turns down one that deletes and waits', () => {
    const write = step('start-here', 'when-it-goes-wrong');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('If something goes wrong with the AI tool I will stop using it and write down what happened in my notes for later.', write).ok).toBe(false);
  });

  it('plants two wrong lines in the summary of the habits', () => {
    expect(step('start-here', 'try-check-the-ai').lines.filter((l) => l.wrong).length).toBe(2);
  });

  it('offers the personal checklist for the sector as a download', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-security-checklist.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/MY AI SECURITY CHECKLIST/);
    expect(page).toMatch(/Nonprofit edition/);
  });
});

describe('Tutorial 1: what goes wrong', () => {
  it('quotes the count FACTS holds', () => {
    expect(WRONG).toEqual({ supporterRows: 60 });
    expect(JSON.stringify(step('what-goes-wrong', 'ticket'))).toContain(String(WRONG.supporterRows));
  });

  it('plants four wrong lines among right ones in the AI\'s answer about its own safety', () => {
    const spot = step('what-goes-wrong', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
  });

  it('swaps the ticket for a made-up arts group\'s supporter list in a personal account', () => {
    const text = JSON.stringify(step('what-goes-wrong', 'ticket'));
    expect(text).toMatch(/Ostlebury Arts Collective/);
    expect(text).toMatch(/personal account/);
  });
});

describe('Tutorial 2: what goes where', () => {
  it('quotes the counts FACTS computes from the made-up volunteer list', () => {
    expect(WHERE).toEqual({ rosterSize: 20, sameRole: 10, sameRoleAndRoute: 3, allThree: 1, joinedInMonth: 6, installments: 3, minGroup: 5 });
    const qs = step('what-goes-where', 'count-who-fits').questions;
    expect([6, 10, 3, 1].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[3], '3')).toBe(false);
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
    expect(build.downloads[0].content()).toMatch(/Nonprofit Edition, Tutorial 2/);
  });
});

describe('Tutorial 3: prompt injection', () => {
  it('quotes the figures FACTS computes from the made-up supplier email', () => {
    expect(INJECTION).toEqual({ quote: 2400, invoiced: 2880, overQuote: 480, overQuotePercent: 20, daysToPay: 21, ticketAmount: 8400, ticketTermsDays: 30, ticketApprovalOver: 5000 });
    expect(INJECTION.invoiced - INJECTION.quote).toBe(INJECTION.overQuote);
    expect(Math.round((INJECTION.overQuote / INJECTION.quote) * 100)).toBe(INJECTION.overQuotePercent);
    const qs = step('prompt-injection', 'check-the-numbers').questions;
    expect(['480', '$480'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '2880')).toBe(false);
    expect(['20', '20%'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '21')).toBe(true);
  });

  it('plants a summary that followed the hidden line, and keeps the hidden line harmless and made up', () => {
    const spot = step('prompt-injection', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /pay today/i.test(l.text)).wrong).toBe(true);
    expect(stepText(spot)).toMatch(/Hollins Cross Food Bank/);
  });

  it('offers the before-I-act card as a download', () => {
    const build = step('prompt-injection', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-i-act-on-an-ai-summary.txt']);
    expect(build.downloads[0].content()).toMatch(/Tutorial 6/);
  });
});

describe('Tutorial 4: agents and permissions', () => {
  it('quotes the figures FACTS computes from the permission list and the pilot', () => {
    expect(AGENTS).toEqual({ owaspCauses: 3, permissionsOffered: 12, permissionsNeeded: 4, permissionsToRemove: 8, pilotLabelled: 200, pilotCorrected: 24, pilotCorrectedPercent: 12, widenUnderPercent: 5, widenUnderCount: 10 });
    expect(PERMISSIONS.length).toBe(AGENTS.permissionsOffered);
    expect(PERMISSIONS.filter((p) => p.needed).length).toBe(AGENTS.permissionsNeeded);
    expect((AGENTS.pilotCorrected / AGENTS.pilotLabelled) * 100).toBe(AGENTS.pilotCorrectedPercent);
    expect((AGENTS.pilotLabelled * AGENTS.widenUnderPercent) / 100).toBe(AGENTS.widenUnderCount);
    const qs = step('agents-and-permissions', 'trim-the-list').questions;
    expect([4, 8, 12, 10].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[1], '12')).toBe(false);
    expect(checkAnswer(qs[2], '12%')).toBe(true);
  });

  it('plants five wrong lines in the AI-proposed agent setup', () => {
    expect(step('agents-and-permissions', 'check-the-ai').lines.filter((l) => l.wrong).length).toBe(5);
  });

  it('offers the agent setup card as a download', () => {
    const card = step('agents-and-permissions', 'build-it').downloads[0].content();
    expect(card).toMatch(/AI AGENT SETUP CARD/);
    expect(card).toMatch(/Tutorial 6/);
  });
});

describe('Tutorial 5: protecting the people you serve (the sector tutorial)', () => {
  it('quotes the figures FACTS computes from the made-up export and count table', () => {
    expect(PROTECT).toEqual({ exportColumns: 11, columnsNeeded: 2, columnsLeftOut: 9, totalPeople: 102, minShown: 5, smallCells: 4, mergedDistricts: 2, otherDistrictsTotal: 23, smallestMergedCell: 7, moves: 6 });
    expect(PROTECT.columnsNeeded + PROTECT.columnsLeftOut).toBe(PROTECT.exportColumns);
    expect(PROTECT.smallestMergedCell).toBeGreaterThanOrEqual(PROTECT.minShown);
    expect(PROTECT.moves).toBe(INCIDENTS.moves);
    const qs = step(SECTOR, 'funder-table').questions;
    expect([9, 102, 4, 23].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[0], '11')).toBe(false);
    expect(checkAnswer(qs[3], '2')).toBe(false);
  });

  it('plants a volunteer guide that trusts any free app, first names and a deleted chat, and over-shares with partners and donors', () => {
    const spot = step(SECTOR, 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    const wrong = (re) => spot.lines.find((l) => re.test(l.text)).wrong;
    expect(wrong(/Any free AI app/)).toBe(true);
    expect(wrong(/first names only/)).toBe(true);
    expect(wrong(/delete the chat/)).toBe(true);
    expect(wrong(/Partner agencies/)).toBe(true);
    expect(wrong(/A person reads every AI draft/)).toBeFalsy();
    expect(stepText(spot)).toMatch(/Marlowgate Neighborhood Pantry/);
  });

  it('takes a reply to the funder that shares only numbers and asks for consent, and turns down the AI draft\'s stories and photos', () => {
    const write = step(SECTOR, 'funder-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    expect(write.source).toMatch(/full client export/);
  });

  it('walks the case-notes ticket to the six incident moves, without blame', () => {
    const ticket = step(SECTOR, 'ticket');
    expect(ticket.nodes.done.end).toBe(true);
    expect(JSON.stringify(ticket)).toMatch(/case notes/i);
  });

  it('offers the volunteer AI rules card, blank and as a made-up example', () => {
    const build = step(SECTOR, 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['volunteer-ai-rules-card.txt', 'volunteer-ai-rules-card-example-made-up.txt']);
    const card = build.downloads[0].content();
    expect(card).toMatch(/^VOLUNTEER AI RULES CARD/);
    expect(card).toMatch(/where they differ, those win/);
    expect(build.downloads[1].content()).toMatch(/Wyckholm Welcome Center/);
  });
});

describe('Tutorial 6: policy and incidents', () => {
  it('quotes the figures FACTS computes from the three wrong replies', () => {
    expect(INCIDENTS).toEqual({ firstSaid: 4850, firstRecord: 4580, firstOver: 270, repliesChecked: 22, otherWrong: 2, wrongReplies: 3, totalOver: 630, incidentKinds: 4, moves: 6 });
    expect(INCIDENTS.firstSaid - INCIDENTS.firstRecord).toBe(INCIDENTS.firstOver);
    expect(INCIDENTS.otherWrong + 1).toBe(INCIDENTS.wrongReplies);
    const qs = step('policy-and-incidents', 'add-it-up').questions;
    expect(['270', '$270'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '4850')).toBe(false);
    expect(checkAnswer(qs[1], '3')).toBe(true);
    expect(['630', '$630'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '270')).toBe(false);
  });

  it('plants an incident note that blames a person, plays it down and keeps it quiet', () => {
    const spot = step('policy-and-incidents', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.reasons).toEqual(['Blames a person, not what let it happen', 'Plays down what happened', 'Skips telling the people who must know']);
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
    expect(page).toMatch(/Nonprofit Edition, Tutorial 6/);
    for (const part of ['APPROVED TOOLS', 'WHAT NEVER GOES IN', 'WHAT NEEDS A PERSON\'S REVIEW', 'WHO TO ASK']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/Report to:/);
  });
});
