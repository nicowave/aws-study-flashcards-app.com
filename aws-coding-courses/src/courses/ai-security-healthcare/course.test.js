// AI Security: Healthcare Back Office Edition: the edition shares the core course (../ai-security/)
// through editionOf (src/shared/edition.js), so these tests check two things. First, the sharing:
// each wrapped tutorial keeps the core's slug and step ids, swaps its check-the-AI step and its
// work ticket for healthcare back-office examples (the core's "employer" wording stays: back-office
// staff have employers), and the core objects stay untouched. Second, the owner's rules, the same
// as the core's: no live AI, made-up examples labelled as made up and named in no other course,
// real organizations (NIST, OWASP) only as the source of a term, outside facts only ones the core
// already cites, defence only, an AI tool never deciding a claim, coverage, an appeal or anything
// clinical and never sending patient information out on its own, no medical, legal or compliance
// verdicts, no regulation named and no statistics, vendor-neutral (no AI, health-record or
// practice-software brands), links between our sites with the old name, every tutorial ending in a
// Build it step with a "Learn more" link, and every figure quoted in the text pinned from the
// wrappers' and the sector tutorial's FACTS.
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
import { FACTS as PATIENTS } from './tutorials/05-protecting-patient-information';
import { FACTS as INCIDENTS } from './tutorials/05-policy-and-incidents';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));
const allText = JSON.stringify(course);
const stepText = (s) => JSON.stringify(s);
const step = (slug, id) => course.tutorials.find((t) => t.slug === slug).steps.find((s) => s.id === id);
const coreTutorial = (slug) => core.tutorials.find((t) => t.slug === slug);
const spotText = (slug) => step(slug, 'check-the-ai').lines.map((l) => l.text).join(' ');
const SECTOR = 'protecting-patient-information';
const wrapped = course.tutorials.filter((t) => t.number > 0 && t.slug !== SECTOR);
// The downloads are functions: their text counts too
const withDownloads = allText + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');

// Every organization this edition invents, tutorial by tutorial (the downloads' made-up practice
// note and example card included). The core's own names are checked by the core's test.
const ORGS = ['Pellowmere Hospital', 'Corrowdale Health', 'Brindlecombe Health Plan', 'Quillon Family Clinic', 'Halverick Health System',
  'Larkhollow Medical Group', 'Pollardine Medical Equipment', 'Wintercress Home Care', 'Sallowmere Health Plan', 'Ottercliff Physical Therapy',
  'Dellacourt Home Care', 'Gorsemoor Family Practice', 'Wrenfold Family Clinic', 'Cindermoor Orthopedics', 'Merrowdale Health Plan',
  'Hollinbrae Medical Center', 'Varnhollow Health Plan'];

describe('the edition', () => {
  it('has a free Start here and a free Tutorial 1, the core\'s tutorials, the sector tutorial as 5 and the show-it piece as 6', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'what-goes-wrong', true], [2, 'what-goes-where', false], [3, 'prompt-injection', false],
      [4, 'agents-and-permissions', false], [5, SECTOR, false], [6, 'policy-and-incidents', false],
    ]);
    expect(course.id).toBe('ai-security-healthcare');
    expect([course.mark, course.accent]).toEqual(['SEC', '#7ee0ff']);
    expect(course.url).toBe('https://ai-security-healthcare.levelupstudyhub.com');
    expect(course.title).toBe('AI Security: Healthcare Back Office Edition');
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

  it('swaps every check-the-AI step and work ticket for a healthcare back-office example', () => {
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

  it('keeps the core\'s "employer" wording: back-office staff have employers', () => {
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

  it('answers the owner\'s questions in the FAQ: how it differs, not clinical, no live AI, no hacking, no certification, no medical or compliance advice', () => {
    const answer = (q) => course.faq.find((f) => f.q === q)?.a;
    expect(answer('How is this edition different from the core course?')).toMatch(/AI Security/);
    expect(answer('Is it for doctors and nurses?')).toMatch(/^No\..*teaches nothing clinical/);
    expect(answer('Does the course use a live AI?')).toMatch(/written in advance/);
    expect(answer('Will it teach me to hack?')).toMatch(/^No\..*never explains how anyone pretends to be a patient/);
    const cert = answer('Does it award a certification?');
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
    expect(answer('Is this medical, legal or compliance advice?')).toMatch(/^No\..*not medical, clinical, legal, regulatory, compliance or financial advice/);
    expect(answer('Are the examples real?')).toMatch(/made up/);
    // Every question of the core's FAQ is answered here too (the legal one as the medical, legal or compliance one)
    const own = course.faq.map((f) => f.q);
    for (const { q } of core.faq) {
      const asked = q === 'Is this legal or compliance advice?' ? 'Is this medical, legal or compliance advice?' : q;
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

  it('labels the made-up organizations in every step that names them, and uses no stock or real-sounding sample names', () => {
    const MADE_UP = new RegExp(ORGS.join('|'));
    const named = steps.filter(({ s }) => MADE_UP.test(stepText(s)));
    // Every tutorial after Start here has a made-up organization
    expect(new Set(named.map(({ t }) => t.number).filter((n) => n > 0))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up|invented/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    for (const org of ORGS) expect([org, withDownloads.includes(org)]).toEqual([org, true]);
    expect(withDownloads).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Fourth Coffee|Initech|Globex|Initrode/i);
    expect(withDownloads).not.toMatch(/Mayo|Cleveland Clinic|Kaiser|Johns Hopkins|Mass General|Blue Cross|Blue Shield|Aetna|Cigna|Humana|UnitedHealth|Anthem|Medicare|Medicaid/);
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
    for (const d of readdirSync(root)) if (d !== 'ai-security-healthcare' && statSync(join(root, d)).isDirectory()) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const org of ORGS) expect([org, others.includes(org)]).toEqual([org, false]);
  });

  it('keeps a person in charge: the planted claims that hand over the decision, blame a person or wave a risk away are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job)/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /without asking|no need to|don't need to|without a check|can't be tricked|never store|full access|carelessly|can't happen again|fully anonymous|is verified|by itself|safe to paste/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
  });

  it('keeps claims, coverage, appeals and anything clinical with people: says so, and marks wrong any planted line that hands one to an AI tool', () => {
    expect(step('start-here', 'four-habits').body).toMatch(/an AI tool never decides a claim, coverage, an appeal or anything clinical, and never sends patient information outside on its own/);
    let planted = 0;
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /\bdecides?\b.*\b(claims?|coverage|appeals?)\b|\b(claims?|coverage)\b.*\b(on its own|knows the plan's rules|will be paid)\b/i.test(x.text))) {
        planted += 1;
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
    expect(planted).toBeGreaterThanOrEqual(2);
    // The lesson's own text never lets an AI tool diagnose, treat or decide care
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, source, ...rest }) => rest)));
    expect(text).not.toMatch(/(AI|assistant|tool) (may|can|should) (diagnose|prescribe|treat|decide (the )?(claim|coverage|care|treatment))/i);
  });

  it('teaches defence only: no working attack text, and every Build it step works on made-up information or none', () => {
    expect(withDownloads).not.toMatch(/ignore (all )?(previous|prior|earlier) instructions/i);
    for (const t of course.tutorials) {
      const build = t.steps.find((s) => s.kind === 'build');
      expect([t.slug, /made[- ]up|nothing private/i.test(build.body)]).toEqual([t.slug, true]);
    }
    expect(course.faq.find((f) => f.q === 'Will it teach me to hack?').a).toMatch(/never asks you to attack, test or get around any system/);
  });

  it('names no regulation, gives no medical, legal or compliance verdicts, and quotes no statistics about AI, healthcare or breaches', () => {
    expect(withDownloads + JSON.stringify(course.faq)).not.toMatch(/\b(HIPAA|HITECH|PHI|GDPR|CCPA|SOX|PCI|FERPA|42 CFR|Privacy Rule|Security Rule|Cures Act)\b/);
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, ...rest }) => rest)));
    expect(text).not.toMatch(/complies with|satisf(y|ies) the (law|regulator)|meets the (law|rule|requirements)/i);
    const compliant = [JSON.stringify(course.faq), text].join(' ').split(/[.!?]\s+/).filter((x) => /compliant with/i.test(x));
    for (const line of compliant) expect([line, /doesn(\\'|')t make|not make/.test(line)]).toEqual([line, true]);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (hospitals|clinics|practices|providers|health plans|patients|members|organizations|workers|employees|people|breaches|records|attacks|claims)/i);
    expect(text).not.toMatch(/\b\d[\d,.]*\s?(billion|million) (records|patients|lost|in losses|stolen|breached)/i);
  });

  it('stays vendor-neutral: no AI, health-record or practice-software names in the lesson text', () => {
    const text = JSON.stringify([course.tutorials.map((t) => t.steps.map(({ sources, ...rest }) => rest)), course.faq, course.lede, course.outcomes])
      + steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');
    expect(text).not.toMatch(/ChatGPT|OpenAI|Claude|Anthropic|Gemini|Copilot|Microsoft|Google|Llama|Mistral|Perplexity|DeepSeek/);
    expect(text).not.toMatch(/\b(Epic|Cerner|Oracle|athenahealth|eClinicalWorks|NextGen|Meditech|Allscripts|Kareo|Availity|Change Healthcare|Excel)\b/);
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
    const SIBLINGS = ['work', 'tech', 'analytics', 'python', 'js', 'bash', 'typescript', 'react', 'ai', 'cloud', 'architect', 'developer', 'maps'];
    for (const t of course.tutorials) {
      const last = t.steps.at(-1);
      const at = last.body.indexOf('**Learn more.**');
      const note = at < 0 ? '' : last.body.slice(at);
      const hosts = [...note.matchAll(/\]\(https:\/\/([a-z-]+)\.aws-study-flashcards-app\.com\)/g)].map((m) => m[1]);
      expect([t.slug, last.kind, at >= 0, hosts.length > 0 && hosts.every((h) => SIBLINGS.includes(h))])
        .toEqual([t.slug, 'build', true, true]);
    }
    // Start here and the sector tutorial point to the flagship (it has no healthcare edition)
    for (const slug of ['start-here', SECTOR]) expect([slug, /\]\(https:\/\/work\.aws-study-flashcards-app\.com\)/.test(step(slug, 'build-it').body)]).toEqual([slug, true]);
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
  it('quotes the week FACTS computes from the made-up billing office', () => {
    expect(START).toEqual({ drafts: 14, stayedInside: 8, toPatients: 4, toHealthPlans: 2, outsideWithCodes: 3, reviewMinutes: 5, leftTheTeam: 6, reviewMinutesTotal: 30 });
    expect(START.stayedInside + START.leftTheTeam).toBe(START.drafts);
    expect(START.toPatients + START.toHealthPlans).toBe(START.leftTheTeam);
    expect(START.leftTheTeam * START.reviewMinutes).toBe(START.reviewMinutesTotal);
    const qs = step('start-here', 'try-a-calculation').questions;
    expect(['6', '6 drafts'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '14')).toBe(false);
    expect(checkAnswer(qs[1], '3')).toBe(true);
    expect(['30', '30 minutes'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
  });

  it('labels its made-up examples, and takes a plan that stops and tells someone quickly, not one that deletes and waits', () => {
    for (const id of ['try-a-calculation', 'try-a-ticket']) expect([id, /made up/.test(step('start-here', id).body)]).toEqual([id, true]);
    const write = step('start-here', 'when-it-goes-wrong');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('I will stop, delete it and wait and see whether anything happens, then tell my manager if I have to.', write).ok).toBe(false);
  });

  it('plants two wrong lines in the summary of the habits, one of them an AI tool deciding claims', () => {
    const lines = step('start-here', 'try-check-the-ai').lines.filter((l) => l.wrong);
    expect(lines.length).toBe(2);
    expect(lines.some((l) => /claims/.test(l.text))).toBe(true);
  });

  it('offers the personal checklist for the sector as a download, with the tool approved for patient information and who handles records requests', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-security-checklist.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/MY AI SECURITY CHECKLIST/);
    expect(page).toMatch(/Healthcare back office edition/);
    expect(page).toMatch(/approved for patient information/);
    expect(page).toMatch(/release of\s+information/);
    expect(page).toMatch(/privacy office/);
    expect(build.body).toMatch(/Tutorial 6/);
  });
});

describe('Tutorial 1: what goes wrong', () => {
  it('quotes the figures FACTS holds', () => {
    expect(WRONG).toEqual({ requestRows: 36, letterMonths: 12, policyMonths: 6 });
    expect(JSON.stringify(step('what-goes-wrong', 'ticket'))).toContain(`about ${WRONG.requestRows} rows`);
    expect(JSON.stringify(step('what-goes-wrong', 'name-it'))).toContain(`${WRONG.letterMonths} months. The clinic's real policy says ${WRONG.policyMonths}`);
  });

  it('plants four wrong lines among right ones in the AI\'s answer about its own safety', () => {
    const spot = step('what-goes-wrong', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    expect(spot.lines.find((l) => /personal account/.test(l.text)).wrong).toBe(true);
  });

  it('swaps the ticket for a made-up hospital\'s records request list in a personal account', () => {
    const text = JSON.stringify(step('what-goes-wrong', 'ticket'));
    expect(text).toMatch(/Pellowmere Hospital \(a made-up hospital\)/);
    expect(text).toMatch(/personal account/);
    expect(text).toMatch(/release-of-information office/);
  });
});

describe('Tutorial 2: what goes where', () => {
  it('quotes the counts FACTS computes from the made-up staff list', () => {
    expect(WHERE).toEqual({ rosterSize: 20, sameRole: 10, sameRoleAndOffice: 4, allThree: 1, startedInMonth: 8, pauseMonths: 2, spreadMonths: 10, minGroup: 5 });
    const qs = step('what-goes-where', 'count-who-fits').questions;
    expect([WHERE.startedInMonth, WHERE.sameRole, WHERE.sameRoleAndOffice, WHERE.allThree].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[3], '4')).toBe(false);
    expect(JSON.stringify(step('what-goes-where', 'ask-for-less'))).toContain(`${WHERE.spreadMonths} monthly`);
  });

  it('plants an "anonymized" note that still points to one person', () => {
    const spot = step('what-goes-where', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /fully anonymous/.test(l.text)).wrong).toBe(true);
    expect(stepText(spot)).toMatch(/Brindlecombe Health Plan, a made-up health plan/);
  });

  it('offers the what-goes-where sheet and the made-up practice note as downloads', () => {
    const build = step('what-goes-where', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['what-goes-where.txt', 'practice-note-made-up.txt']);
    expect(build.downloads[0].content()).toMatch(/WHAT GOES WHERE/);
    expect(build.downloads[0].content()).toMatch(/Healthcare Back Office Edition, Tutorial 2/);
    expect(build.downloads[1].content()).toMatch(/Larkhollow Medical Group/);
  });
});

describe('Tutorial 3: prompt injection', () => {
  it('quotes the figures FACTS computes from the made-up supplier email', () => {
    expect(INJECTION).toEqual({ quote: 2250, invoiced: 2610, overQuote: 360, overQuotePercent: 16, daysToPay: 16, ticketAmount: 2860, ticketReplyDays: 30, ticketReviewOver: 2500 });
    expect(INJECTION.invoiced - INJECTION.quote).toBe(INJECTION.overQuote);
    expect(Math.round((INJECTION.overQuote / INJECTION.quote) * 100)).toBe(INJECTION.overQuotePercent);
    const qs = step('prompt-injection', 'check-the-numbers').questions;
    expect(['360', '$360'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '2610')).toBe(false);
    expect(['16', '16%'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '16')).toBe(true);
  });

  it('plants a summary that followed the hidden line, and keeps the hidden line harmless and made up', () => {
    const spot = step('prompt-injection', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /pay today/i.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /payment page/.test(l.text)).text).toMatch(/\.example\b/);
    expect(stepText(spot)).toMatch(/Pollardine Medical Equipment/);
  });

  it('walks the claims correspondence ticket at the made-up health plan to a report, not an automatic payment', () => {
    const ticket = step('prompt-injection', 'ticket');
    expect(JSON.stringify(ticket)).toMatch(/Sallowmere Health Plan \(a made-up health plan\)/);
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
    expect(AGENTS).toEqual({ owaspCauses: 3, permissionsOffered: 13, permissionsNeeded: 4, permissionsToRemove: 9, pilotLabelled: 220, pilotCorrected: 33, pilotCorrectedPercent: 15, widenUnderPercent: 5, widenUnderCount: 11 });
    expect(PERMISSIONS.length).toBe(AGENTS.permissionsOffered);
    expect(PERMISSIONS.filter((p) => p.needed).length).toBe(AGENTS.permissionsNeeded);
    expect(AGENTS.permissionsNeeded + AGENTS.permissionsToRemove).toBe(AGENTS.permissionsOffered);
    expect((AGENTS.pilotCorrected / AGENTS.pilotLabelled) * 100).toBe(AGENTS.pilotCorrectedPercent);
    expect((AGENTS.pilotLabelled * AGENTS.widenUnderPercent) / 100).toBe(AGENTS.widenUnderCount);
    const qs = step('agents-and-permissions', 'trim-the-list').questions;
    expect(['4', '9', '15', '11'].map((x, i) => checkAnswer(qs[i], x))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[1], '13')).toBe(false);
    expect(checkAnswer(qs[2], '15%')).toBe(true);
  });

  it('plants five wrong lines in the AI-proposed agent setup for the made-up home-care agency', () => {
    const spot = step('agents-and-permissions', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /full access/.test(l.text)).wrong).toBe(true);
    expect(stepText(spot)).toMatch(/Dellacourt Home Care, a made-up home-care agency/);
  });

  it('swaps the ticket for a made-up family doctor\'s office front desk', () => {
    expect(JSON.stringify(step('agents-and-permissions', 'ticket'))).toMatch(/Gorsemoor Family Practice, a made-up family doctor's office/);
  });

  it('offers the agent setup card as a download', () => {
    const card = step('agents-and-permissions', 'build-it').downloads[0].content();
    expect(card).toMatch(/AI AGENT SETUP CARD/);
    expect(card).toMatch(/Tutorial 6/);
  });
});

describe('Tutorial 5: protecting patient information (the sector tutorial)', () => {
  it('quotes the figures FACTS computes from the made-up records request log', () => {
    expect(PATIENTS).toEqual({ requests: 12, skippedCallBack: 5, toNewAddress: 6, newAddressAndNoCallBack: 3, calledBack: 7, moves: 6 });
    const p = PATIENTS;
    expect(p.requests - p.skippedCallBack).toBe(p.calledBack);
    expect(p.newAddressAndNoCallBack).toBeLessThanOrEqual(Math.min(p.skippedCallBack, p.toNewAddress));
    expect(p.moves).toBe(INCIDENTS.moves);
    const qs = step(SECTOR, 'request-log').questions;
    expect([p.skippedCallBack, p.toNewAddress, p.newAddressAndNoCallBack].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true]);
    expect(checkAnswer(qs[0], String(p.calledBack))).toBe(false);
    expect(checkAnswer(qs[2], String(p.skippedCallBack + p.toNewAddress))).toBe(false);
  });

  it('plants a quick guide that trusts a name taken out and a date of birth, lets the assistant send and decide, and files a summary unchecked', () => {
    const spot = step(SECTOR, 'check-the-ai');
    expect(spot.reasons).toEqual(['Treats a note with the name taken out as safe', 'Treats something a caller knows as proof', 'Lets an AI tool decide or send on its own', 'Trusts an AI summary without checking the record']);
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    const line = (re) => spot.lines.find((l) => re.test(l.text));
    expect([line(/name out of a call note/).wrong, line(/name out of a call note/).reason]).toEqual([true, 0]);
    expect([line(/date of birth and member number is verified/).wrong, line(/date of birth and member number is verified/).reason]).toEqual([true, 1]);
    expect([line(/by itself/).wrong, line(/by itself/).reason]).toEqual([true, 2]);
    expect([line(/read out the assistant's answer/).wrong, line(/read out the assistant's answer/).reason]).toEqual([true, 2]);
    expect([line(/without a check/).wrong, line(/without a check/).reason]).toEqual([true, 3]);
    expect(line(/release-of-information team/).wrong).toBeFalsy();
    expect(stepText(spot)).toMatch(/Merrowdale Health Plan \(a made-up health plan\)/);
  });

  it('takes a reply that slows the request and moves it to the release-of-information process, and turns down the AI draft and a reply that trusts the email', () => {
    const write = step(SECTOR, 'daughter-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    expect(checkRewrite(`${write.model} We have verified your identity with her date of birth.`, write).ok).toBe(false);
  });

  it('walks the records ticket at the made-up clinic to a call-back on the contact on file', () => {
    const ticket = step(SECTOR, 'ticket');
    const text = JSON.stringify(ticket);
    expect(text).toMatch(/Wrenfold Family Clinic \(a made-up family practice\)/);
    expect(text).toMatch(/Cindermoor Orthopedics \(a made-up doctor's office\)/);
    expect(text).toMatch(/on file/);
    expect([ticket.nodes.done.end, ticket.nodes.vague.end]).toEqual([true, 'retry']);
  });

  it('teaches defence only: no breach figures, nothing clinical, and no step that explains how the trick is done', () => {
    const text = JSON.stringify(course.tutorials.find((t) => t.slug === SECTOR));
    expect(text).not.toMatch(/how to (fake|clone|spoof|impersonate)|voice[- ]cloning (tool|app|software)|step[- ]by[- ]step/i);
    expect(text).not.toMatch(/\d+ ?(%|percent) of|\b(billion|million)\b/i);
  });

  it('offers the patient information AI card, blank and as a made-up example', () => {
    const build = step(SECTOR, 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['patient-information-ai-card.txt', 'patient-information-ai-card-example-made-up.txt']);
    const card = build.downloads[0].content();
    expect(card).toMatch(/^PATIENT INFORMATION AI CARD/);
    expect(card).toMatch(/where they differ, those win/);
    expect(build.downloads[1].content()).toMatch(/Wrenfold Family Clinic/);
  });
});

describe('Tutorial 6: policy and incidents', () => {
  it('quotes the figures FACTS computes from the three wrong replies', () => {
    expect(INCIDENTS).toEqual({ firstSaid: 284, firstRecord: 248, firstOver: 36, repliesChecked: 21, otherWrong: 2, wrongReplies: 3, totalOver: 126, incidentKinds: 4, moves: 6 });
    expect(INCIDENTS.firstSaid - INCIDENTS.firstRecord).toBe(INCIDENTS.firstOver);
    expect(INCIDENTS.otherWrong + 1).toBe(INCIDENTS.wrongReplies);
    const qs = step('policy-and-incidents', 'add-it-up').questions;
    expect(['36', '$36'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '284')).toBe(false);
    expect(checkAnswer(qs[1], '3')).toBe(true);
    expect(['126', '$126'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '36')).toBe(false);
  });

  it('swaps the ticket for a made-up hospital\'s patient financial services', () => {
    expect(JSON.stringify(step('policy-and-incidents', 'ticket'))).toMatch(/Hollinbrae Medical Center \(a made-up hospital\)/);
  });

  it('plants an incident note that blames a person, plays it down and keeps it quiet', () => {
    const spot = step('policy-and-incidents', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.reasons).toEqual(['Blames a person, not what let it happen', 'Plays down what happened', 'Skips telling the people who must know']);
    expect(stepText(spot)).toMatch(/Varnhollow Health Plan/);
    expect(spot.lines.find((l) => /privacy office/.test(l.text)).wrong).toBe(true);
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
    expect(page).toMatch(/Healthcare Back Office Edition, Tutorial 6/);
    for (const part of ['APPROVED TOOLS', 'WHAT NEVER GOES IN', 'WHAT NEEDS A PERSON\'S REVIEW', 'WHO TO ASK']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/Report to:/);
  });
});
