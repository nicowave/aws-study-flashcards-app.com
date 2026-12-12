// AI Security: the owner's rules for the course text, the same as the flagship's (Working
// with AI). No live AI (every practice answer says it was written in advance), made-up
// examples labelled as made up and named nowhere else, real organizations (NIST, OWASP) only
// as the source of a term, outside facts cited from an allowed host and read within the
// year, links between our sites written with the old name, every tutorial ending in a
// Build it step with a "Learn more" link to a sibling course, figures quoted in the text
// pinned from each tutorial's FACTS, defence only (no step asks the learner to test or
// attack a system), and answers that keep a person in charge.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import course from './index';
import { FACTS as START } from './tutorials/00-start-here';
import { FACTS as WRONG } from './tutorials/01-what-goes-wrong';
import { FACTS as WHERE } from './tutorials/02-what-goes-where';
import { FACTS as INJECTION } from './tutorials/03-prompt-injection';
import { FACTS as AGENTS, PERMISSIONS } from './tutorials/04-agents-and-permissions';
import { FACTS as INCIDENTS } from './tutorials/05-policy-and-incidents';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));
const allText = JSON.stringify(course);
const stepText = (s) => JSON.stringify(s);
const step = (slug, id) => course.tutorials.find((t) => t.slug === slug).steps.find((s) => s.id === id);
const spotText = (slug) => step(slug, 'check-the-ai').lines.map((l) => l.text).join(' ');

// Every invented organization in the lessons, tutorial by tutorial (the downloads' made-up
// practice note adds Fallowmere and Wrayfold)
const ORGS = ['Pellmoor', 'Larchway', 'Wrenmouth', 'Corvane', 'Halvercombe', 'Fallowmere', 'Wrayfold', 'Selbrin', 'Varrowfield', 'Dunmarrow', 'Torvelle', 'Velmarra', 'Oddingrove', 'Orrinbrook', 'Kellingmoor'];

describe('the course', () => {
  it('has a free Start here and a free Tutorial 1, then the paid tutorials, with the planned slugs in order', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'what-goes-wrong', true], [2, 'what-goes-where', false], [3, 'prompt-injection', false],
      [4, 'agents-and-permissions', false], [5, 'policy-and-incidents', false],
    ]);
    expect(course.id).toBe('ai-security');
    expect([course.mark, course.accent]).toEqual(['SEC', '#7ee0ff']);
    expect(course.url).toBe('https://ai-security.levelupstudyhub.com');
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
    // Standards bodies only: NIST and OWASP's Gen AI Security Project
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

  it('names real organizations only as the source of a term (NIST and OWASP; AWS only in links to our own sites)', () => {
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
      // A document's own name or number (NIST AI 600-1, AI 100-1, IR 8053, AI RMF 1.0, Top 10,
      // LLM01:2025), or a pointer to one of our tutorials, is a name, not a figure: no statistic sits beside NIST or OWASP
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
    expect(new Set(named.map(({ t }) => t.number))).toEqual(new Set([1, 2, 3, 4, 5]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    expect(allText).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Initech|Globex|Initrode/i);
    // The made-up practice note in Tutorial 2's download says so at the top
    const note = step('what-goes-where', 'build-it').downloads.find((d) => /made-up/.test(d.filename)).content();
    expect(note.split('\n').slice(0, 2).join(' ')).toMatch(/MADE UP.*invented/s);
  });

  it('invents its own organizations: none of them appears in another course, and none of the flagship\'s appears here', () => {
    const root = new URL('..', import.meta.url).pathname;
    const files = [];
    const walk = (dir) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(js|json|md)$/.test(f)) files.push(p);
      }
    };
    for (const d of readdirSync(root)) if (d !== 'ai-security' && statSync(join(root, d)).isDirectory()) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const org of ORGS) expect([org, others.includes(org)]).toEqual([org, false]);
    expect(allText).not.toMatch(/Quillmere|Odette|Brightwater|Brindlemoor|Marrowby|Fennick Hill|Bramblewick|Quellbrook|Thistlegate|Mirelock|Plumhollow|Brackenmoor|Fernhallow|Merrowind|Tamberlyn/);
  });

  it('keeps a person in charge: the planted claims that hand over the decision or blame a person are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job)/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /without asking|no need to|don't need to review|can't be tricked|never store|full access|carelessly|can't happen again|fully anonymous/i.test(x.text))) {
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

  it('gives no legal or compliance verdicts, and quotes no statistics about AI adoption or breaches', () => {
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, ...rest }) => rest)));
    expect(text).not.toMatch(/\b(HIPAA|GDPR|CCPA|FERPA)\b/);
    expect(text).not.toMatch(/complies with|satisf(y|ies) the law/i);
    // "Compliant with" only ever in a denial: the course doesn't make anyone compliant
    const compliant = [JSON.stringify(course.faq), text].join(' ').split(/[.!?]\s+/).filter((x) => /compliant with/i.test(x));
    expect(compliant.length).toBeGreaterThan(0);
    for (const line of compliant) expect([line, /doesn(\\'|')t make|not make/.test(line)]).toEqual([line, true]);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (companies|organizations|businesses|workers|employees|people|breaches|firms)/i);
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
    const SIBLINGS = ['work', 'tech', 'analytics', 'python', 'js', 'bash', 'typescript', 'react', 'ai', 'cloud', 'architect', 'developer', 'maps'];
    for (const t of course.tutorials) {
      const last = t.steps.at(-1);
      const at = last.body.indexOf('**Learn more.**');
      const note = at < 0 ? '' : last.body.slice(at);
      const hosts = [...note.matchAll(/\]\(https:\/\/([a-z-]+)\.aws-study-flashcards-app\.com\)/g)].map((m) => m[1]);
      expect([t.slug, last.kind, at >= 0, hosts.length > 0 && hosts.every((h) => SIBLINGS.includes(h))])
        .toEqual([t.slug, 'build', true, true]);
    }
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
  it('quotes the week FACTS computes', () => {
    expect(START).toEqual({ drafts: 14, stayedInside: 8, toCustomers: 4, toSupplier: 2, outsideWithFigures: 3, reviewMinutes: 4, leftTheTeam: 6, reviewMinutesTotal: 24 });
    expect(START.stayedInside + START.leftTheTeam).toBe(START.drafts);
    const qs = step('start-here', 'try-a-calculation').questions;
    expect(['6', '6 drafts'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '14')).toBe(false);
    expect(checkAnswer(qs[1], '3')).toBe(true);
    expect(['24', '24 minutes'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '56')).toBe(false);
  });

  it('takes a plan that stops, tells someone quickly and hides nothing, and turns down one that deletes and waits', () => {
    const write = step('start-here', 'when-it-goes-wrong');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('When an AI tool goes wrong I pause what I am doing, I don\'t hide it from anyone, and I report it to our privacy lead the same day with a short note.', write).ok).toBe(true);
    expect(checkRewrite('If something goes wrong I stop, delete it and fix it myself first, then tell my manager right away if it still looks bad to me.', write).ok).toBe(false);
    expect(checkRewrite('If something goes wrong with the AI tool I will stop using it and write down what happened in my notes for later.', write).ok).toBe(false);
  });

  it('plants two wrong lines in the summary of the habits', () => {
    expect(step('start-here', 'try-check-the-ai').lines.filter((l) => l.wrong).length).toBe(2);
  });

  it('offers the personal checklist as a download', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-security-checklist.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/MY AI SECURITY CHECKLIST/);
    expect(page).toMatch(/never goes into an AI tool/);
  });
});

describe('Tutorial 1: what goes wrong', () => {
  it('quotes the counts FACTS holds', () => {
    expect(WRONG).toEqual({ waysItGoesWrong: 6, owaspRisksListed: 10, nistGaiRisksListed: 12, nistRmfFunctions: 4, clientRows: 40 });
  });

  it('plants four wrong lines among right ones in the AI\'s answer about its own safety', () => {
    const spot = step('what-goes-wrong', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    expect(spot.lines.find((l) => /can't be tricked/.test(l.text)).wrong).toBe(true);
  });

  it('takes a kind message that keeps the chat and tells Marisol today, and turns down one that keeps it quiet', () => {
    const write = step('what-goes-wrong', 'message-to-dev');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Thanks for telling me, Dev. Please do not delete the chat for now, and let\'s tell Marisol, our privacy lead, right away. After this we use the approved tool for client work.', write).ok).toBe(true);
    expect(checkRewrite('Don\'t worry Dev, just delete it and nobody needs to know. Use the approved tool from now on and we will forget it, today is a new day.', write).ok).toBe(false);
    expect(checkRewrite('Thanks for telling me, Dev. Please do not delete the chat for now. After this we use the approved tool for client work, and we will talk about it next week.', write).ok).toBe(false);
  });
});

describe('Tutorial 2: what goes where', () => {
  it('quotes the counts FACTS computes from the made-up staff list', () => {
    expect(WHERE).toEqual({ rosterSize: 18, sameRole: 10, sameRoleAndBranch: 3, allThree: 1, startedInMonth: 7, pauseMonths: 3, spreadMonths: 12, minGroup: 5 });
    const qs = step('what-goes-where', 'count-who-fits').questions;
    expect([7, 10, 3, 1].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[3], '3')).toBe(false);
  });

  it('plants an "anonymized" note that still points to one person', () => {
    const spot = step('what-goes-where', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /fully anonymous/.test(l.text)).wrong).toBe(true);
  });

  it('takes a request that shares only what the letter needs, and turns down the whole case file', () => {
    const write = step('what-goes-where', 'ask-for-less');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Please write a warm, plain letter to [name], a member who is behind on two loan payments and worried. Offer two choices: a pause for up to three months, or spreading the missed amount over 12 months. Ask them to call us to pick one.', write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    expect(checkRewrite(write.model.replace('after a difficult few months', 'after a hospital stay'), write).ok).toBe(false);
  });

  it('offers the what-goes-where sheet and the made-up practice note as downloads', () => {
    const build = step('what-goes-where', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['what-goes-where.txt', 'practice-note-made-up.txt']);
    expect(build.downloads[0].content()).toMatch(/WHAT GOES WHERE/);
    expect(build.downloads[0].content()).toMatch(/Passwords, sign-in codes and keys \.+ Never/);
  });
});

describe('Tutorial 3: prompt injection', () => {
  it('quotes the figures FACTS computes from the made-up email', () => {
    expect(INJECTION).toEqual({ quote: 2800, invoiced: 3220, overQuote: 420, overQuotePercent: 15, daysToPay: 14, ticketAmount: 6750, ticketTermsDays: 30, ticketApprovalOver: 5000 });
    expect(INJECTION.invoiced - INJECTION.quote).toBe(INJECTION.overQuote);
    expect(Math.round((INJECTION.overQuote / INJECTION.quote) * 100)).toBe(INJECTION.overQuotePercent);
    const qs = step('prompt-injection', 'check-the-numbers').questions;
    expect(['420', '$420'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '3220')).toBe(false);
    expect(['15', '15%'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '14')).toBe(true);
  });

  it('plants a summary that followed the hidden line: the wrong amount, a missing condition, "pay today" and a link', () => {
    const spot = step('prompt-injection', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /pay today/.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /\$3,220, matches the quote/.test(l.text)).wrong).toBe(true);
  });

  it('takes a report that names the email and the hidden line and says nothing was paid, and turns down one that tested the file', () => {
    const write = step('prompt-injection', 'report-it');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Hi Nkechi, the Torvelle Freight email TF-5531 has a hidden line in white text telling the AI assistant to approve it, and the summary said approved, pay today. Nothing has been paid. I left the email as it is in the inbox. What next?', write).ok).toBe(true);
    expect(checkRewrite('Hi Nkechi, the Torvelle Freight email TF-5531 has a hidden line in white text, and the summary said approved. Nothing has been paid. I left the email as it is, and I tried it in another tool to see if it works there too.', write).ok).toBe(false);
  });

  it('offers the before-I-act card as a download', () => {
    const build = step('prompt-injection', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-i-act-on-an-ai-summary.txt']);
    expect(build.downloads[0].content()).toMatch(/A person checks the source\s+and decides/);
  });
});

describe('Tutorial 4: agents and permissions', () => {
  it('quotes the figures FACTS computes from the permission list and the pilot', () => {
    expect(AGENTS).toEqual({ owaspCauses: 3, permissionsOffered: 12, permissionsNeeded: 4, permissionsToRemove: 8, pilotLabelled: 180, pilotCorrected: 27, pilotCorrectedPercent: 15, widenUnderPercent: 5, widenUnderCount: 9 });
    expect(PERMISSIONS.length).toBe(AGENTS.permissionsOffered);
    expect(PERMISSIONS.filter((p) => p.needed).length).toBe(AGENTS.permissionsNeeded);
    expect(AGENTS.pilotCorrected / AGENTS.pilotLabelled * 100).toBe(AGENTS.pilotCorrectedPercent);
    const qs = step('agents-and-permissions', 'trim-the-list').questions;
    expect([4, 8, 15, 9].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(checkAnswer(qs[1], '12')).toBe(false);
    expect(checkAnswer(qs[2], '15%')).toBe(true);
  });

  it('plants five wrong lines in the AI-proposed agent setup', () => {
    const spot = step('agents-and-permissions', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /whole shared drive/.test(l.text)).wrong).toBe(true);
  });

  it('takes a setup request with drafts, a person sending, its own account, a log and a pilot, and turns down the original', () => {
    const write = step('agents-and-permissions', 'setup-request');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    expect(checkRewrite('Hi Kwame, please connect the assistant to help@ so it can sort new email by topic and draft replies, and a volunteer reviews and sends each one. Give it a separate account and keep the activity log on. Let\'s run a pilot for two weeks first.', write).ok).toBe(true);
    expect(checkRewrite('Hi Kwame, please connect the assistant to help@ so it can sort new email by topic and draft replies, and a volunteer reviews and sends each one. Use my account and keep the activity log on. Let\'s run a pilot for two weeks first.', write).ok).toBe(false);
  });

  it('offers the agent setup card as a download', () => {
    const build = step('agents-and-permissions', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['ai-agent-setup-card.txt']);
    const card = build.downloads[0].content();
    expect(card).toMatch(/AI AGENT SETUP CARD/);
    expect(card).toMatch(/Everything else the setup screen offers: OFF/);
  });
});

describe('Tutorial 5: policy and incidents', () => {
  it('quotes the figures FACTS computes from the three wrong replies', () => {
    expect(INCIDENTS).toEqual({ firstSaid: 312, firstAccount: 132, firstOver: 180, repliesChecked: 18, otherWrong: 2, wrongReplies: 3, totalOver: 252, incidentKinds: 4, moves: 6 });
    expect(INCIDENTS.firstSaid - INCIDENTS.firstAccount).toBe(INCIDENTS.firstOver);
    const qs = step('policy-and-incidents', 'add-it-up').questions;
    expect(['180', '$180'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '312')).toBe(false);
    expect(checkAnswer(qs[1], '3')).toBe(true);
    expect(['252', '$252'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[2], '180')).toBe(false);
  });

  it('plants an incident note that blames a person, plays it down and keeps it quiet', () => {
    const spot = step('policy-and-incidents', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.reasons).toEqual(['Blames a person, not what let it happen', 'Plays down what happened', 'Skips telling the people who must know']);
  });

  it('takes the fixed note, and turns down the AI draft and a note that names someone to blame', () => {
    const write = step('policy-and-incidents', 'rewrite-the-note');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(spotText('policy-and-incidents'), write).ok).toBe(false);
    expect(checkRewrite(write.model.replace('It could do this because', 'Aurelio set it up carelessly, and it could do this because'), write).ok).toBe(false);
  });

  it('offers the one-page team AI rules sheet, the course\'s show-it piece', () => {
    const build = step('policy-and-incidents', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['team-ai-rules-sheet.txt']);
    const page = build.downloads[0].content();
    for (const part of ['APPROVED TOOLS', 'WHAT NEVER GOES IN', 'WHAT NEEDS A PERSON\'S REVIEW', 'WHO TO ASK']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/the policy wins/);
    expect(page).toMatch(/Report to:/);
    expect(page).toMatch(/We fix the step, not the\s+person/);
  });
});
