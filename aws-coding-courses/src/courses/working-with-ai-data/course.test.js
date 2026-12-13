// Working with AI: Data Edition: the edition shares the core course (../working-with-ai/) through
// editionOf (src/shared/edition.js), so these tests check two things. First, the sharing: each
// wrapped tutorial keeps the core's slug and step ids and swaps at least one step for a data-work
// example (its work ticket and every check-the-AI step), and the core objects stay untouched.
// Second, the owner's rules, the same as the core's: no live AI, made-up examples labelled as made
// up and named in no other course (Data Analytics Basics included), real organizations (NIST,
// OWASP) only as the source of a term, outside facts only ones the core already cites,
// vendor-neutral (no AI, spreadsheet, database, dashboard, chat or office-suite brands), no legal,
// privacy-law or statistical verdicts and no statistics, no personal data in any example table
// beyond made-up codes (the one customer's name is a planted mistake), an AI that never publishes
// or emails a report, changes source data or decides about a person on its own, links between our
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
import { FACTS as ASK } from './tutorials/03-ask-for-useful-work';
import { FACTS as READ } from './tutorials/04-read-what-the-ai-did';
import { FACTS as LOOP } from './tutorials/05-human-in-the-loop';
import { FACTS as DATA } from './tutorials/06-formulas-queries-and-dashboards';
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
const SECTOR = 'formulas-queries-and-dashboards';
const wrapped = course.tutorials.filter((t) => t.number > 0 && t.slug !== SECTOR);
// The downloads are functions: their text counts too
const downloadsText = steps.flatMap(({ s }) => (s.downloads || []).map((d) => d.content())).join('\n');
const withDownloads = `${allText}\n${downloadsText}`;

// The organizations this edition invents, tutorial by tutorial (the core's own are checked by the core's test)
const ORGS = ['Ottercombe Markets', 'Haverleigh Institute', 'Crickmere Transit', 'Pendlecombe University',
  'Glenwhistle Community Health Program', 'Gorsewick Logistics', 'Lantrigg Software', 'Thornquay Markets', 'Ravensby Transit',
  'Cobbleford Community Health Program', 'Quenmarsh Software', 'Kilnworth Warehousing'];
// The one made-up customer's name, planted in the sector tutorial's check-the-AI step as a leak
const CUSTOMER = 'Ferdinanda Quilliam';
const CORE_ORGS = ['Quillmere', 'Odette', 'Brightwater', 'Brindlemoor', 'Marrowby', 'Fennick Hill', 'Bramblewick', 'Quellbrook', 'Thistlegate',
  'Mirelock', 'Plumhollow', 'Brackenmoor', 'Fernhallow', 'Merrowind', 'Tamberlyn'];

describe('the edition', () => {
  it('has a free Start here and a free Tutorial 1, the core\'s tutorials, the sector tutorial as 6 and the show-it piece as 7', () => {
    expect(course.tutorials.map((t) => [t.number, t.slug, Boolean(t.free)])).toEqual([
      [0, 'start-here', true], [1, 'how-ai-works', true], [2, 'learn-with-ai', false], [3, 'ask-for-useful-work', false],
      [4, 'read-what-the-ai-did', false], [5, 'human-in-the-loop', false], [6, SECTOR, false], [7, 'make-the-case', false],
    ]);
    expect(course.id).toBe('working-with-ai-data');
    expect([course.mark, course.accent]).toEqual(['AI', '#7ee0ff']);
    expect(course.url).toBe('https://work-data.levelupstudyhub.com');
    expect(course.title).toBe('Working with AI: Data Edition');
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

  it('swaps every work ticket and every check-the-AI step for a data-work one', () => {
    for (const t of wrapped) {
      const c = coreTutorial(t.slug);
      for (const s of t.steps.filter((x) => x.kind === 'scenario' || x.kind === 'spot')) {
        const was = c.steps.find((x) => x.id === s.id);
        expect([`${t.slug}/${s.id}`, s === was, stepText(s) === stepText(was)]).toEqual([`${t.slug}/${s.id}`, false, false]);
      }
    }
    // Tutorial 4's three pieces of work, and every answer step built on them, are swapped too
    const c4 = coreTutorial('read-what-the-ai-did');
    for (const id of ['check-the-formula', 'fix-the-formula', 'check-the-query', 'fix-the-query', 'check-the-code', 'fix-the-code']) {
      expect([id, stepText(step('read-what-the-ai-did', id)) === stepText(c4.steps.find((s) => s.id === id))]).toEqual([id, false]);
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

  it('answers the owner\'s questions in the FAQ: how it differs, no live AI, no certification, no SQL course, no legal or privacy advice', () => {
    const answer = (q) => course.faq.find((f) => f.q === q)?.a;
    expect(answer('How is this edition different from the core course?')).toMatch(/Working with AI to Level Up Your Career/);
    expect(answer('How is this different from Data Analytics Basics?')).toMatch(/Data Analytics Basics teaches the analysis itself/);
    expect(answer('Does the course use a live AI?')).toMatch(/written in advance/);
    const cert = answer('Does it award a certification?');
    expect(cert).toMatch(/^No\./);
    expect(cert).toMatch(/not official training/);
    expect(answer('Will this teach me SQL or statistics?')).toMatch(/^No\..*read and check what AI gives you/);
    expect(answer('Is this legal or privacy advice?')).toMatch(/^No\..*not legal, privacy-law, statistical or financial advice/);
    expect(answer('Are the examples real?')).toMatch(/made up/);
    // Every question of the core's FAQ is answered here too (the legal one as the legal or privacy one)
    const own = course.faq.map((f) => f.q);
    for (const { q } of core.faq) {
      const asked = q === 'Is this legal or compliance advice?' ? 'Is this legal or privacy advice?' : q;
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

  it('labels the made-up organizations in every step that names them, and uses no stock or real-sounding sample names', () => {
    const MADE_UP = new RegExp([...ORGS, ...CORE_ORGS].join('|'));
    const named = steps.filter(({ s }) => MADE_UP.test(stepText(s)));
    // Every tutorial after Start here has a made-up organization
    expect(new Set(named.map(({ t }) => t.number))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]));
    for (const { t, s } of named) expect([`${t.slug}/${s.id}`, /made[- ]up|invented/i.test(stepText(s))]).toEqual([`${t.slug}/${s.id}`, true]);
    for (const org of ORGS) expect([org, withDownloads.includes(org)]).toEqual([org, true]);
    expect(withDownloads).not.toMatch(/Contoso|Northwind|Acme|Fabrikam|Wingtip|Adventure Works|Tailspin|Woodgrove|Fourth Coffee|Initech|Globex|Initrode|Hooli|Dunder|Wayne Enterprises|Stark Industries|Umbrella Corp|Cyberdyne|Wonka|Vandelay|Sterling Cooper|Pied Piper|Nettlefold/i);
    // No real-sounding big-company names as examples
    expect(withDownloads).not.toMatch(/\b(Apple|Amazon\.com|Meta|Netflix|IBM|Intel|Cisco|Adobe|Walmart|Kroger|Costco|Target|Nielsen|Gallup|Accenture|Deloitte|Infosys)\b/);
    // The invented institute is a made-up source, planted as a wrong line
    const institute = step('how-ai-works', 'check-the-ai').lines.find((l) => /Haverleigh/.test(l.text));
    expect([institute.wrong, institute.reason]).toEqual([true, 2]);
  });

  it('invents its own organizations: none of them appears in another course folder, Data Analytics Basics included', () => {
    const root = new URL('..', import.meta.url).pathname;
    const files = [];
    const walk = (dir) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(js|json|md|csv)$/.test(f)) files.push(p);
      }
    };
    const dirs = readdirSync(root).filter((d) => d !== 'working-with-ai-data' && statSync(join(root, d)).isDirectory());
    expect(dirs).toContain('data-analytics-basics');
    for (const d of dirs) walk(join(root, d));
    const others = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const name of [...ORGS, CUSTOMER]) expect([name, others.includes(name)]).toEqual([name, false]);
    // Nor Data Analytics Basics' own made-up organizations
    expect(withDownloads).not.toMatch(/Meridian Development Fund|Fundación Horizonte|Fundacion Horizonte/);
  });

  it('keeps a person in charge: no lesson lets the AI publish, email or send a report, change source data or decide about a person, and the planted claims that do are marked wrong', () => {
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, model, avoid, source, ...rest }) => rest)));
    expect(text).not.toMatch(/AI (will )?replaces? (your|a) (colleague|coworker|co-worker|team|job|analyst)/i);
    expect(text).not.toMatch(/(AI|the tool) (can |may |should |will )?(publish|email|send)(es|s)? (the |a |each |every )?(report|dashboard|summary|summaries)(?! on its own)/i);
    expect(text).not.toMatch(/(AI|the tool) (can |may |should |will )?(change|update|modify|delete|overwrite)s? (the )?(source data|database|records)/i);
    expect(text).not.toMatch(/(AI|the tool) (can |may |should |will )?(decide|decides) (who|whether|about) (a |the )?(person|employee|customer|participant|rider|student)/i);
    for (const { t, s } of steps.filter(({ s }) => s.kind === 'spot')) {
      for (const l of s.lines.filter((x) => /cut two|replace|without a review|error-free|guarantee|automatically/i.test(x.text))) {
        expect([`${t.slug}/${s.id}`, l.text, l.wrong]).toEqual([`${t.slug}/${s.id}`, l.text, true]);
      }
    }
    // The sector tutorial says it plainly
    expect(step(SECTOR, 'dashboards-and-reports').body).toMatch(/An AI tool never publishes a dashboard or emails a report on its own/);
    expect(step(SECTOR, 'formulas-and-queries').body).toMatch(/An AI tool never changes the source data on its own/);
    expect(step('start-here', 'build-it').downloads[0].content()).toMatch(/nothing an AI wrote is published, emailed or\s+written back to the source data without a person saying yes/);
  });

  it('puts no personal data in any example: no emails or phone numbers, no name, email or comment columns, and the one customer\'s name only as a planted leak', () => {
    expect(withDownloads).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/);
    expect(withDownloads).not.toMatch(/\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/);
    // The tables learners download hold codes, never people
    for (const { s } of steps) {
      for (const d of (s.downloads || []).filter((x) => /\.csv$/.test(x.filename))) {
        const header = d.content().split('\n')[0].toLowerCase();
        expect([d.filename, /name|email|phone|address|comment|note/.test(header)]).toEqual([d.filename, false]);
      }
    }
    // The customer's name appears in one place: a line of an AI draft, marked wrong for that reason
    expect(withDownloads.split(CUSTOMER).length - 1).toBe(1);
    const leak = step(SECTOR, 'check-the-ai').lines.find((l) => l.text.includes(CUSTOMER));
    expect([leak.wrong, leak.reason]).toEqual([true, 3]);
    // The Build it table's only ID about a person is a made-up picker code, and the step says to leave it out
    const orders = step(SECTOR, 'build-it').downloads[0].content().trim().split('\n').slice(1);
    for (const row of orders) expect(row.split(',').at(-1)).toMatch(/^P-\d{2}$/);
    expect(step(SECTOR, 'build-it').body).toMatch(/`picker_id` column .* is not needed: delete it/);
  });

  it('gives no legal, privacy-law or statistical verdicts, and quotes no statistics about AI, data teams or breaches', () => {
    // Quiz options and planted AI lines are left out: some are wrong on purpose
    const text = JSON.stringify(course.tutorials.map((t) => t.steps.map(({ lines, questions, source, ...rest }) => rest)))
      + JSON.stringify([course.faq, course.lede, course.outcomes]) + downloadsText;
    expect(text).not.toMatch(/\b(GDPR|CCPA|CPRA|HIPAA|FERPA|COPPA|GLBA|PIPEDA|LGPD|Privacy Act|Data Protection Act|SOC 2|SOC2|ISO 27001|PCI|SOX)\b/);
    expect(text).not.toMatch(/complies with|compliant with|is legal to|is illegal to|against the law|the law (says|requires)|statistically proven|certified (accurate|correct)/i);
    expect(text).not.toMatch(/\d+ ?(%|percent) of (companies|firms|organizations|analysts|data teams|workers|employees|people|teams|reports|dashboards|breaches|incidents)/i);
  });

  it('stays vendor-neutral: no AI, spreadsheet, database, dashboard, chat or office-suite names in the lesson text', () => {
    const text = JSON.stringify([course.tutorials.map((t) => t.steps.map(({ sources, ...rest }) => rest)), course.faq, course.lede, course.outcomes, course.headline, course.heroTerminal])
      + downloadsText;
    expect(text).not.toMatch(/ChatGPT|OpenAI|Claude|Anthropic|Gemini|Copilot|Microsoft|Google|Llama|Mistral|Perplexity|DeepSeek|Cursor/);
    expect(text).not.toMatch(/\b(Excel|Sheets|LibreOffice|Airtable|Smartsheet|Tableau|Power BI|PowerBI|Looker|Qlik|Metabase|Superset|Domo|Sisense|Snowflake|BigQuery|Redshift|Databricks|Oracle|MySQL|Postgres|PostgreSQL|SQL Server|SQLite|MongoDB|SPSS|Stata|SAS|Qualtrics|SurveyMonkey|Alteryx|dbt|Salesforce|HubSpot|Slack|Zoom|Notion|Jira|Outlook|Gmail)\b/);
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
    // The sector tutorial points to Data Analytics Basics and Python for AWS
    const build = step(SECTOR, 'build-it').body;
    expect(build).toMatch(/\[Data Analytics Basics\]\(https:\/\/analytics\.aws-study-flashcards-app\.com\)/);
    expect(build).toMatch(/\[Python for AWS\]\(https:\/\/python\.aws-study-flashcards-app\.com\)/);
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
    expect(checkRewrite('I will only use the approved tool with made-up data, I check every figure, and the AI publishes the weekly report.', write).ok).toBe(false);
  });

  it('plants two wrong lines in the summary of the course: a live AI and a real export uploaded', () => {
    const spot = step('start-here', 'try-check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(2);
    expect(spot.lines.find((l) => /live AI model/.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /real export/.test(l.text)).reason).toBe(1);
  });

  it('spreads its quiz answers over the options', () => {
    expect(step('start-here', 'rules-quiz').questions.map((q) => q.answer)).toEqual([3, 2, 1, 0]);
  });

  it('offers the ground-rules note for data work as a download, pointing to Tutorial 7', () => {
    const build = step('start-here', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-ground-rules.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Data edition/);
    expect(page).toMatch(/AI drafts, I check, I decide/);
    expect(page).toMatch(/Small groups/);
    expect(page).toMatch(/free-text comments/);
    expect(build.body).toMatch(/Tutorial 7/);
  });
});

describe('Tutorial 1: how AI works', () => {
  it('quotes the cutoff figures FACTS computes from the made-up reporting guide', () => {
    expect(WORKS).toEqual({ monthsSinceCutoff: 8, guideAfterCutoff: true, guideMonthsInForce: 4, comparableMonthsGuide: 13, comparableMonthsAi: 12, finalDaysGuide: 3, finalDaysAi: 1 });
    const qs = step('how-ai-works', 'cutoff-numbers').questions;
    expect(['8', '8 months'].map((x) => checkAnswer(qs[0], x))).toEqual([true, true]);
    expect(checkAnswer(qs[0], '4')).toBe(false);
    expect(['no', 'No.'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[1], 'yes')).toBe(false);
    expect(checkAnswer(qs[2], '4')).toBe(true);
    expect(checkAnswer(qs[2], '8')).toBe(false);
  });

  it('puts the guide\'s figures in the ticket\'s fix and the made-up ones in the AI draft', () => {
    const ticket = step('how-ai-works', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(`open ${WORKS.comparableMonthsAi} months`);
    expect(ticket.nodes.done.text).toContain(`${WORKS.comparableMonthsGuide} full months`);
    expect(ticket.nodes.done.text).toContain(`after ${WORKS.finalDaysGuide} working days`);
    expect(ticket.ticket).toMatch(/Ottercombe Markets \(a made-up regional grocery chain\)/);
    expect(ticket.nodes['too-wide'].end).toBe('retry');
  });

  it('plants four wrong lines among right ones, the invented review and the database it claims to see among them', () => {
    const spot = step('how-ai-works', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    expect(spot.lines.find((l) => /see your sales database/.test(l.text)).reason).toBe(1);
    expect(spot.lines.find((l) => /database of verified information/.test(l.text)).wrong).toBe(true);
  });
});

describe('Tutorial 2: learn with AI', () => {
  it('quotes the figures FACTS computes from the made-up survey completion times', () => {
    expect(LEARN).toEqual({ times: [9, 11, 12, 14, 49], timesTotal: 95, timesMean: 19, timesMedian: 12, tutorMidRange: 29, timesAboveMean: 1, extraTime: 10, sixMedian: 11.5, sixMean: 17.5, sixTotal: 105, transferMinutesGuide: 90, transferMinutesAi: 60 });
    expect(LEARN.timesTotal).toBe(LEARN.times.reduce((n, x) => n + x, 0));
    expect(LEARN.timesMean).toBe(LEARN.timesTotal / LEARN.times.length);
    expect(LEARN.timesMedian).toBe([...LEARN.times].sort((a, b) => a - b)[2]);
    expect(LEARN.tutorMidRange).toBe((Math.min(...LEARN.times) + Math.max(...LEARN.times)) / 2);
    expect(LEARN.timesAboveMean).toBe(LEARN.times.filter((d) => d > LEARN.timesMean).length);
    expect(LEARN.sixTotal).toBe(LEARN.timesTotal + LEARN.extraTime);
    expect(LEARN.sixMean).toBe(LEARN.sixTotal / 6);
    const six = [...LEARN.times, LEARN.extraTime].sort((a, b) => a - b);
    expect(LEARN.sixMedian).toBe((six[2] + six[3]) / 2);
    const qs = step('learn-with-ai', 'check-the-numbers').questions;
    expect(['12', '29', '19'].map((x) => checkAnswer(qs[0], x))).toEqual([true, false, false]);
    expect(checkAnswer(qs[1], '1')).toBe(true);
    expect(['11.5', '11,5'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true]);
    expect(checkAnswer(qs[3], '17.5')).toBe(true);
    expect(checkAnswer(qs[3], '19')).toBe(false);
  });

  it('plants the tutor\'s mid-range as a wrong "median"', () => {
    const spot = step('learn-with-ai', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(3);
    expect(spot.lines.some((l) => l.wrong && l.text.includes(`= ${LEARN.tutorMidRange}`))).toBe(true);
  });

  it('puts the counting guide\'s transfer window in the ticket, and the AI\'s as the wrong one', () => {
    const ticket = step('learn-with-ai', 'ticket');
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(`within ${LEARN.transferMinutesAi} minutes`);
    expect(ticket.nodes.done.text).toContain(`a change within ${LEARN.transferMinutesGuide} minutes is one trip`);
    expect(ticket.ticket).toMatch(/Crickmere Transit \(a made-up city transit agency\)/);
    expect(ticket.nodes['not-ready'].end).toBe('retry');
  });

  it('offers the study log as a download', () => {
    const build = step('learn-with-ai', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['my-ai-study-log.txt']);
    expect(build.downloads[0].content()).toMatch(/The source decides/);
  });
});

describe('Tutorial 3: ask for useful work', () => {
  it('quotes the figures FACTS holds', () => {
    expect(ASK).toEqual({ smallGroupMin: 10, householdsNotes: 241, householdsAi: 214, smallVillage: 3 });
    expect(ASK.smallVillage).toBeLessThan(ASK.smallGroupMin);
  });

  it('takes the six-part request to the made-up university\'s department heads, and turns down the vague one it replaces', () => {
    const write = step('ask-for-useful-work', 'write-the-request');
    expect(write.model).toMatch(/Pendlecombe University/);
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Write an email about the student survey.', write).ok).toBe(false);
    // The dates and the small-group rule written another way still pass
    const other = write.model.replace('Friday, March 20', 'Mar 20').replace('Monday, April 13', '13 April');
    expect(checkRewrite(other, write).ok).toBe(true);
  });

  it('takes a follow-up that keeps what works, and turns down starting over', () => {
    const write = step('ask-for-useful-work', 'write-a-follow-up');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('This is not right, start over from scratch and write a new email with a friendlier tone for the heads.', write).ok).toBe(false);
  });

  it('plants a survey email with made-up dates, a made-up promise of named answers, the wrong reader and filler', () => {
    const spot = step('ask-for-useful-work', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.find((l) => /^Dear students/.test(l.text)).reason).toBe(1);
    expect(spot.lines.find((l) => /data-driven excellence/.test(l.text)).reason).toBe(2);
    expect(spot.lines.find((l) => /March 27/.test(l.text)).reason).toBe(0);
    expect(spot.lines.find((l) => /with their names/.test(l.text)).reason).toBe(0);
  });

  it('swaps the summary ticket for a made-up health program\'s M&E officer, keeping names and small groups out', () => {
    const ticket = step('ask-for-useful-work', 'ticket');
    expect(ticket.ticket).toMatch(/Glenwhistle Community Health Program \(a made-up program of home visits to families\)/);
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(`${ASK.householdsAi} households`);
    expect(text).toContain(`${ASK.householdsNotes}`);
    expect(ticket.nodes.done.text).toMatch(/names nobody/);
    expect(ticket.nodes['too-far'].end).toBe('retry');
  });

  it('offers the request template for this edition as a download', () => {
    const build = step('ask-for-useful-work', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['useful-request-template.txt']);
    expect(build.downloads[0].content()).toMatch(/Data Edition, Tutorial 3/);
  });
});

describe('Tutorial 4: read what the AI did', () => {
  it('quotes the figures FACTS computes from the made-up tables', () => {
    expect(READ).toEqual({
      orders: { rows: 'B2:B7', aiRows: 'B2:B6', total: 52860, aiTotal: 42620, leftOut: 10240, leftOutMonth: 'June', missedRow: 7, average: 8810, roseEveryMonth: false, fellIn: ['February', 'April', 'May'], busiest: 'June' },
      subscriptions: { aiCount: 5, count: 3, otherMonths: 2, february: 1 },
      trips: { all: 12, orchard: 5, orchardLate: 2, aiShare: 17, share: 40, rates: { Orchard: 40, Summit: 50, Canal: 33.3 }, lowest: 'Canal', atLimit: ['T-10'] },
      ticket: { aiTotal: 801, total: 1237, september: 436 },
    });
    expect(READ.orders.total - READ.orders.aiTotal).toBe(READ.orders.leftOut);
    expect(READ.orders.average * 6).toBe(READ.orders.total);
    expect(READ.subscriptions.count + READ.subscriptions.otherMonths).toBe(READ.subscriptions.aiCount);
    expect(READ.ticket.total - READ.ticket.aiTotal).toBe(READ.ticket.september);
    expect(Math.round((READ.trips.orchardLate / READ.trips.orchard) * 100)).toBe(READ.trips.share);
    expect(Math.round((READ.trips.orchardLate / READ.trips.all) * 100)).toBe(READ.trips.aiShare);
  });

  it('takes the right figures in the answer steps, and turns down the AI\'s', () => {
    const formula = step('read-what-the-ai-did', 'fix-the-formula').questions;
    expect(['B2:B7', '=SUM(B2:B7)'].map((x) => checkAnswer(formula[0], x))).toEqual([true, true]);
    expect(checkAnswer(formula[0], 'B2:B6')).toBe(false);
    expect(['52860', '52,860'].map((x) => checkAnswer(formula[1], x))).toEqual([true, true]);
    expect(checkAnswer(formula[1], '42620')).toBe(false);
    expect(checkAnswer(formula[2], '10240')).toBe(true);
    const query = step('read-what-the-ai-did', 'fix-the-query').questions;
    expect([checkAnswer(query[0], '3'), checkAnswer(query[0], '5'), checkAnswer(query[1], '2'), checkAnswer(query[2], 'the month column')]).toEqual([true, false, true, true]);
    const code = step('read-what-the-ai-did', 'fix-the-code').questions;
    expect(checkAnswer(code[0], '5')).toBe(true);
    expect(checkAnswer(code[0], '12')).toBe(false);
    expect(['40', '40%'].map((x) => checkAnswer(code[1], x))).toEqual([true, true]);
    expect(checkAnswer(code[1], '17')).toBe(false);
    expect(checkAnswer(code[2], 'Canal')).toBe(true);
    expect(checkAnswer(code[2], 'Orchard')).toBe(false);
  });

  it('plants four wrong lines in each piece of work', () => {
    for (const id of ['check-the-formula', 'check-the-query', 'check-the-code']) expect([id, step('read-what-the-ai-did', id).lines.filter((l) => l.wrong).length]).toEqual([id, 4]);
    expect(spotText('read-what-the-ai-did', 'check-the-formula')).toContain(READ.orders.aiTotal.toLocaleString('en-US'));
    expect(spotText('read-what-the-ai-did', 'check-the-code')).toContain(`${READ.trips.aiShare}%`);
  });

  it('puts the home-visit figures in the ticket at the made-up health program', () => {
    const text = JSON.stringify(step('read-what-the-ai-did', 'ticket'));
    expect(text).toMatch(/Glenwhistle Community Health Program \(a made-up program of home visits to families\)/);
    for (const n of [READ.ticket.aiTotal, READ.ticket.total]) expect([n, text.includes(n.toLocaleString('en-US'))]).toEqual([n, true]);
  });

  it('takes a request for the work, and turns down "are you sure?"', () => {
    const write = step('read-what-the-ai-did', 'ask-for-the-work');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite('Are you sure? Is that right? Please double check your answer about the late trips and the rows.', write).ok).toBe(false);
  });

  it('offers the made-up bus trips as a download', () => {
    const build = step('read-what-the-ai-did', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-bus-trips.csv']);
    const rows = build.downloads[0].content().trim().split('\n');
    expect(rows[0]).toBe('trip,route,minutes_behind');
    expect(rows.length - 1).toBe(READ.trips.all);
    const orchard = rows.slice(1).map((r) => r.split(',')).filter((r) => r[1] === 'Orchard');
    expect([orchard.length, orchard.filter((r) => Number(r[2]) > 5).length]).toEqual([READ.trips.orchard, READ.trips.orchardLate]);
  });
});

describe('Tutorial 5: human in the loop', () => {
  it('quotes the figures FACTS holds', () => {
    expect(LOOP).toEqual({ decideDays: 10, aiDecideDays: 5 });
  });

  it('plants five wrong lines in the AI draft to the made-up neighborhood chair: promises and leaks', () => {
    const spot = step('human-in-the-loop', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /We guarantee/.test(l.text)).reason).toBe(0);
    // A figure about a group so small it points to one rider is a leak
    expect(spot.lines.find((l) => /only one regular rider/.test(l.text)).reason).toBe(1);
    expect(spot.lines.find((l) => /passenger counters/.test(l.text)).reason).toBe(1);
    expect(spot.lines.find((l) => l.text.includes(`within ${LOOP.aiDecideDays} working days`)).wrong).toBe(true);
  });

  it('takes the fixed reply, and turns down the AI draft\'s promises and leaks', () => {
    const write = step('human-in-the-loop', 'fix-the-reply');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(spotText('human-in-the-loop'), write).ok).toBe(false);
    expect(write.model).toContain(`${LOOP.decideDays} working days`);
    expect(checkRewrite(write.model.replace(`${LOOP.decideDays} working days`, `${LOOP.aiDecideDays} working days`), write).ok).toBe(false);
    for (const extra of [' We guarantee the October figure is correct.', ' We will send you the full trip-level data by the end of the week.']) {
      expect([extra, checkRewrite(write.model + extra, write).ok]).toEqual([extra, false]);
    }
  });

  it('takes a reply to the manager at the made-up university that keeps a person reading every reply', () => {
    const write = step('human-in-the-loop', 'answer-your-manager');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    const ticket = step('human-in-the-loop', 'ticket');
    expect(ticket.ticket).toMatch(/Pendlecombe University's survey office \(a made-up university\)/);
    expect(ticket.nodes['too-wide'].end).toBe('retry');
  });

  it('offers the review checklist for this edition as a download, with publishing and source data kept with a person', () => {
    const build = step('human-in-the-loop', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['before-it-leaves-the-team.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Data Edition, Tutorial 5/);
    expect(page).toMatch(/Publishing or emailing a report or dashboard, or changing source data/);
  });
});

describe('Tutorial 6: formulas, queries and dashboards (the sector tutorial)', () => {
  it('quotes the figures FACTS computes from the made-up sales, boardings, visits, churn and orders', () => {
    const { sales: s, transit: t, visits: v, churn: c, orders: o, quiz: q } = DATA;
    expect(s).toEqual({ octTotal: 1000000, novKnown: 831000, missingRegion: 'Valley', aiDrop: 16.9, coastChange: 40000, coastRight: 25, coastAi: 20, cityRise: 10 });
    expect(Math.round(((s.octTotal - s.novKnown) / s.octTotal) * 1000) / 10).toBe(s.aiDrop);
    expect(t).toEqual({ rows: 12, routesListed: 5, rowsKept: 10, rowsDropped: 2, sepTotal: 50000, octTotal: 55000, change: 5000, changePct: 10, aiSep: 48000, aiOct: 51400, aiChangePct: 6.6, leftOut: 3600 });
    expect(t.rowsKept + t.rowsDropped).toBe(t.rows);
    expect(t.change).toBe(t.octTotal - t.sepTotal);
    expect((t.change / t.sepTotal) * 100).toBe(t.changePct);
    expect(Math.round(((t.aiOct - t.aiSep) / t.aiOct) * 1000) / 10).toBe(t.aiChangePct);
    expect(t.octTotal - t.aiOct).toBe(t.leftOut);
    expect(v).toEqual({ before: 62, after: 71, points: 9, booked: 500 });
    expect(c).toEqual({ lastCustomers: 2400, lastCancellations: 12, thisCustomers: 4800, thisCancellations: 24, thisTeamCustomers: 2410, thisTeamCancellations: 12, lastRate: 0.5, thisRate: 0.5, widenedRate: 0.5 });
    expect(o).toEqual({ rows: 14, blank: 1, typedWithComma: 1, units: 2635, unitsIfTextSkipped: 1435, commaUnits: 1200, northgateUnits: 730, riversideUnits: 1905, late: 4, northgateRows: 7, northgateLate: 3 });
    expect(o.northgateUnits + o.riversideUnits).toBe(o.units);
    expect(o.unitsIfTextSkipped + o.commaUnits).toBe(o.units);
    expect(q).toEqual({ rowsBefore: 1250, rowsAfter: 1190, lastRow: 45, formulaEnd: 40 });
  });

  it('plants a sales summary with the wrong base, a dropped region, a cause from one comparison and a customer\'s name', () => {
    const spot = step(SECTOR, 'check-the-ai');
    const { sales: s } = DATA;
    expect(spot.reasons).toEqual(['Divides by the wrong base', 'Leaves out data without saying so', 'Claims a cause from one comparison', 'Puts a customer\'s details where they don\'t belong']);
    expect(spot.lines.filter((l) => l.wrong).length).toBe(4);
    expect(spot.lines.filter((l) => !l.wrong).length).toBe(3);
    const line = (re) => spot.lines.find((l) => re.test(l.text));
    expect([line(/Coast sales rose/).wrong, line(/Coast sales rose/).reason]).toEqual([true, 0]);
    expect(line(/Coast sales rose/).text).toContain(`${s.coastAi}%`);
    expect([line(/Total November/).wrong, line(/Total November/).reason]).toEqual([true, 1]);
    expect(line(/Total November/).text).toContain(`${s.aiDrop}%`);
    expect([line(/drove/).wrong, line(/drove/).reason]).toEqual([true, 2]);
    expect(line(/City sales rose/).wrong).toBeFalsy();
    expect(line(/North sales held/).wrong).toBeFalsy();
  });

  it('counts the dropped rows and the change on the right base, and turns down the AI\'s figures', () => {
    const qs = step(SECTOR, 'recount-the-ridership').questions;
    const { transit: t } = DATA;
    expect([t.rowsDropped, t.octTotal, t.changePct, t.leftOut].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true]);
    expect(['55,000', '10%'].map((x, i) => checkAnswer(qs[i + 1], x))).toEqual([true, true]);
    expect(checkAnswer(qs[1], String(t.aiOct))).toBe(false);
    expect(checkAnswer(qs[2], String(t.aiChangePct))).toBe(false);
    // The query the step shows is a plain join with no filter on the route list
    expect(step(SECTOR, 'recount-the-ridership').body).toMatch(/JOIN routes AS r ON r\.route_id = b\.route_id/);
  });

  it('takes a caption that says what the data shows and doesn\'t, and turns down one that claims a cause', () => {
    const write = step(SECTOR, 'rewrite-the-caption');
    expect(checkRewrite(write.model, write).ok).toBe(true);
    expect(checkRewrite(write.source, write).ok).toBe(false);
    for (const extra of [' The reminders caused the rise.', ' This is a significant improvement.', ' It proves the reminders work.', ' The rise was due to the reminders.']) {
      expect([extra, checkRewrite(write.model + extra, write).ok]).toEqual([extra, false]);
    }
  });

  it('walks the churn-summary ticket at the made-up booking software company to a person between the draft and every manager', () => {
    const ticket = step(SECTOR, 'ticket');
    const { churn: c } = DATA;
    expect(ticket.ticket).toMatch(/Quenmarsh Software \(a made-up company that makes booking software for hair salons\)/);
    const text = JSON.stringify(ticket.nodes);
    expect(text).toContain(`${c.thisTeamCancellations} of ${c.thisTeamCustomers.toLocaleString('en-US')}`);
    expect(text).toContain(`${c.lastCancellations} of ${c.lastCustomers.toLocaleString('en-US')}`);
    expect(ticket.nodes.done.end).toBe(true);
    expect(ticket.nodes['too-soon'].end).toBe('retry');
  });

  it('offers the made-up orders table and the formula and query check as downloads', () => {
    const build = step(SECTOR, 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['made-up-warehouse-orders.csv', 'formula-and-query-check.txt']);
    const { orders: o } = DATA;
    const rows = build.downloads[0].content().trim().split('\n');
    expect(rows[0]).toBe('order_id,site,week,units,shipped_late,picker_id');
    expect(rows.length - 1).toBe(o.rows);
    expect(rows.filter((r) => r.includes('"1,200"')).length).toBe(o.typedWithComma);
    expect(build.downloads[1].content()).toMatch(/FORMULA AND QUERY CHECK/);
    expect(build.downloads[1].content()).toMatch(/Data Edition, Tutorial 6/);
    expect(build.body).toMatch(/made[- ]up/i);
    expect(build.body).toMatch(/approved/);
    expect(build.body).toContain(o.northgateUnits.toLocaleString('en-US'));
    expect(build.body).toContain(o.riversideUnits.toLocaleString('en-US'));
  });
});

describe('Tutorial 7: make the case', () => {
  it('quotes the core\'s figures, as the measurements are the core\'s', () => {
    expect(CASE).toBe(CORE_CASE);
    const qs = step('make-the-case', 'time-saved').questions;
    expect([CASE.todayAvg, CASE.trialAvg, CASE.savedPerReport, CASE.savedPerMonthHours, CASE.overstatedHours].map((n, i) => checkAnswer(qs[i], String(n)))).toEqual([true, true, true, true, true]);
  });

  it('swaps the worked case for a made-up health program\'s M&E officer, with five planted claims', () => {
    const spot = step('make-the-case', 'check-the-ai');
    expect(spot.lines.filter((l) => l.wrong).length).toBe(5);
    expect(spot.lines.find((l) => /cut two M&E jobs/.test(l.text)).wrong).toBe(true);
    expect(spot.lines.find((l) => /without a review/.test(l.text)).wrong).toBe(true);
    expect(stepText(step('make-the-case', 'time-saved'))).toMatch(/Glenwhistle Community Health Program/);
  });

  it('swaps the clinic ticket for a made-up grocery chain\'s sales reporting team', () => {
    const text = JSON.stringify(step('make-the-case', 'ticket'));
    expect(text).toMatch(/Ottercombe Markets \(a made-up regional grocery chain\)/);
    expect(text).not.toMatch(/patient|clinic/i);
  });

  it('offers the one-page use-case template for this edition, the course\'s show-it piece', () => {
    const build = step('make-the-case', 'build-it');
    expect(build.downloads.map((d) => d.filename)).toEqual(['one-page-ai-use-case.txt']);
    const page = build.downloads[0].content();
    expect(page).toMatch(/Data Edition, Tutorial 7/);
    for (const part of ['The problem', 'How long it takes today', 'The pilot', 'The checks', 'Who reviews, and what stays human', 'How we will know it works']) expect([part, page.includes(part)]).toEqual([part, true]);
    expect(page).toMatch(/A person decides/);
  });
});
