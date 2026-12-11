// Tutorial 2 of AI Security: Finance Edition: the core lesson
// (../../ai-security/tutorials/02-what-goes-where.js) with its examples swapped for finance ones
// through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a step
// here by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - names-are-not-enough: the same read step, with its "nameless" note moved to a made-up
//   accounting firm (a staff accountant at one office who started in one month).
// - count-who-fits: the same four counts on the firm's own made-up staff list (FACTS).
// - check-the-ai: an FP&A team lead's "anonymized" note about an analyst's month-end workload,
//   with the same four planted mistakes (a place and a work pattern that add up to one person,
//   a health detail, a diary entry with a second person, a claim that it is now anonymous).
// - ticket: the staff survey of a made-up savings bank's operations center (the same moves and
//   the same small-group rule, MIN_GROUP).
// - build-it: the same steps, with a made-up insurer's claim note to redact and a what-goes-where
//   sheet with the edition's header, a row for account, card, policy and bank numbers, and the
//   pointer to the team AI rules sheet moved to Tutorial 6. The "Learn more" note is the core's.
// - only-what-is-needed: the core's text, with its one patient example ("an answer to this
//   patient's own question") made a policyholder's own claim.
// Kept from the core: the read steps where-it-goes and settings, the quiz
// and the ask-for-less rewrite (already a credit union member's payment-plan letter: a finance
// example as it stands), and the flashcards.
//
// Outside facts: none new. The kept and swapped read steps carry the core's own sources, for the
// same facts. Nothing here is legal, compliance or financial advice. The practice AI answer was
// written in advance for this lesson; no live AI runs on the site. Every figure the swapped steps
// quote is computed below (FACTS).
import core, { FACTS as CORE_FACTS } from '../../ai-security/tutorials/02-what-goes-where';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organization, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`02-what-goes-where edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
const learnMoreOf = (step) => step.body.slice(step.body.indexOf('**Learn more.**'));

// ---------- the made-up staff list of the answer step: Harrowmere & Doyle (an accounting firm) ----------
const FIRM = 'Harrowmere & Doyle';
const ROSTER = [
  ['Main office', 'Staff accountant', 'January'], ['Main office', 'Staff accountant', 'April'], ['Main office', 'Staff accountant', 'July'],
  ['Main office', 'Senior accountant', 'April'], ['Main office', 'Payroll specialist', 'February'], ['Main office', 'Audit manager', 'September'],
  ['Main office', 'Bookkeeper', 'April'], ['Main office', 'Bookkeeper', 'November'],
  ['Calderbrook', 'Staff accountant', 'April'], ['Calderbrook', 'Staff accountant', 'June'], ['Calderbrook', 'Staff accountant', 'October'],
  ['Calderbrook', 'Staff accountant', 'January'], ['Calderbrook', 'Senior accountant', 'April'], ['Calderbrook', 'Office manager', 'March'],
  ['Westmarsh', 'Staff accountant', 'April'], ['Westmarsh', 'Staff accountant', 'August'], ['Westmarsh', 'Payroll specialist', 'April'],
  ['Ravelstone', 'Staff accountant', 'May'], ['Ravelstone', 'Senior accountant', 'December'], ['Ravelstone', 'Bookkeeper', 'April'],
].map(([office, role, started]) => ({ office, role, started }));

const fits = (test) => ROSTER.filter(test).length;
const ROLE = 'Staff accountant';
const OFFICE = 'Calderbrook';
const MONTH = 'April';

// The made-up survey rule in the ticket: no result for a group smaller than this (the core's rule)
const MIN_GROUP = CORE_FACTS.minGroup;

// Every figure the swapped steps quote. The kept ask-for-less step quotes the core's payment-plan
// months, so they are passed on unchanged.
export const FACTS = {
  rosterSize: ROSTER.length,
  sameRole: fits((r) => r.role === ROLE),
  sameRoleAndOffice: fits((r) => r.role === ROLE && r.office === OFFICE),
  allThree: fits((r) => r.role === ROLE && r.office === OFFICE && r.started === MONTH),
  startedInMonth: fits((r) => r.started === MONTH),
  pauseMonths: CORE_FACTS.pauseMonths,
  spreadMonths: CORE_FACTS.spreadMonths,
  minGroup: MIN_GROUP,
};

const ROSTER_TABLE = `| Office | Role | Started in |
|---|---|---|
${ROSTER.map((r) => `| ${r.office} | ${r.role} | ${r.started} |`).join('\n')}`;

// The practice note for the Build it step: made up, with planted identifiers to take out
const PRACTICE_NOTE = `PRACTICE NOTE (MADE UP FOR AI SECURITY: FINANCE EDITION, TUTORIAL 2)
Everything below is invented: the organization, the people and every detail.
Use it to practice redacting by hand. Do not add anything real to it.

Kestrelholm Insurance - claim note
File: 2026-11-velasquez-moor-renata-water-damage.docx
Written by: Gideon Ashworth, claims handler, Tuesday, November 18

Renata Velasquez-Moor (date of birth April 22, 1986, 18 Gannet Close,
Kestrelholm, cell 555-0163, policy number KI-H-552190, claim number
CL-77413) called about water damage to her kitchen. She is the only
Cantonese-speaking parent on the Ashby Lane Elementary parents' committee,
and she works nights at the parcel depot on Tolliver Road.

The leak started in September while she was away. She says the damp has
made her asthma worse. Her brother, Tomas, lives with her and paid for
the first repair himself.

She asked what we need before the claim can be settled. We need two
repair estimates and photos of the damage. Next call: Thursday,
November 27, 2 p.m.

--
Gideon Ashworth | Claims handler | Direct line 555-0129

THE TASK: "Help me draft a polite letter to a policyholder explaining what
we need before we can settle a water-damage claim: two repair estimates
and photos of the damage."
`;

// The show-it piece of this tutorial, used again in Tutorial 6's team AI rules sheet: the core's
// sheet, with the edition's header and a row for the numbers finance work handles every day
const WHAT_GOES_WHERE = swapText(coreStep('build-it').downloads[0].content(), [
  [
    '(AI Security, Tutorial 2. Fill this in from your employer\'s rules, not from this course.\nKeep it with your checklist from Start here: you will use both in Tutorial 5.)',
    '(AI Security: Finance Edition, Tutorial 2. Fill this in from your employer\'s\nrules, not from this course. Keep it with your checklist from Start here:\nyou will use both in Tutorial 6.)',
  ],
  [
    '   Personal details of the people we serve\n     (clients, members, patients, donors) .... ____________________________',
    '   Personal details of the people we serve\n     (customers, members, clients,\n     policyholders) .......................... ____________________________\n   Account, card, policy and bank numbers .... ____________________________',
  ],
]);

export const WHAT_GOES_WHERE_DOWNLOADS = [
  { filename: 'what-goes-where.txt', label: 'what-goes-where.txt', content: () => WHAT_GOES_WHERE },
  { filename: 'practice-note-made-up.txt', label: 'practice-note-made-up.txt', content: () => PRACTICE_NOTE },
];

const namesStep = coreStep('names-are-not-enough');
const buildStep = coreStep('build-it');

const countWhoFits = {
  id: 'count-who-fits',
  kind: 'answer',
  title: 'Count it: who does a "nameless" note fit?',
  minutes: 6,
  body: `A partner at ${FIRM}, a made-up accounting firm, wants to paste this note into an AI tool, to help word a reply: *"A staff accountant at our ${OFFICE} office who started in ${MONTH} has raised a complaint about her manager's month-end deadlines."* There is no name in it. Here is the whole staff list, ${FACTS.rosterSize} people.

${MADE_UP}

${ROSTER_TABLE}`,
  questions: [
    {
      q: `If the note said only "a staff member who started in ${MONTH}", how many people could it be about?`,
      answer: FACTS.startedInMonth,
      unit: 'people',
      hint: `Count every row that says ${MONTH}, whatever the office or role.`,
      explain: `${FACTS.startedInMonth}. On its own, the month fits many people. That is what makes it an indirect identifier: harmless alone, telling in company.`,
    },
    {
      q: 'How many staff accountants are there, at any office?',
      answer: FACTS.sameRole,
      unit: 'people',
      explain: `${FACTS.sameRole}. The job title alone still fits many people.`,
    },
    {
      q: `How many staff accountants work at the ${OFFICE} office?`,
      answer: FACTS.sameRoleAndOffice,
      unit: 'people',
      explain: `${FACTS.sameRoleAndOffice}. Two indirect identifiers together, and the crowd is already small.`,
    },
    {
      q: `How many staff accountants at ${OFFICE} started in ${MONTH}?`,
      answer: FACTS.allThree,
      unit: 'people',
      explain: `${FACTS.allThree}. Three details that are harmless one by one point to one person together. Everyone at ${OFFICE} would know who complained. A safe version for the AI tool: "A staff member has raised a complaint about their manager's deadlines. Help me word a reply that thanks them and explains the next steps."`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: the "anonymized" note',
  minutes: 8,
  body: MADE_UP,
  task: 'Ingrid leads the FP&A team (financial planning and analysis: the team that builds budgets and forecasts and explains the gaps between them) at Pendlebrook Hotels, a made-up hotel group. Its rules allow staff notes in the approved AI tool, and she asked it to **anonymize** a note about an analyst\'s concern, so she can share it with the wider finance management group. Here is the tool\'s version, **written in advance for this lesson**. It looks careful, and **four lines are wrong**. Mark them and choose why each one is wrong.',
  reasons: ['Still points to one person', 'Shares a health detail the group doesn\'t need', 'Claims more than it can know'],
  lines: [
    { text: 'Summary for the finance management group (names removed):' },
    { text: 'An analyst has raised a concern about how month-end work is shared out across the FP&A team.' },
    { text: 'As the only part-time analyst at the Ternmouth office, she has been handed most of the month-end variance reports since the spring.', wrong: true, reason: 0, explain: 'No name, but "the only part-time analyst at the Ternmouth office" is one person. A work pattern, a place and a role are indirect identifiers, and here they add up to a name. "An analyst" is enough for the management group.' },
    { text: 'She has also been working shorter days since she came back from medical leave in August.', wrong: true, reason: 1, explain: 'Health information is among the most sensitive kinds, and the management group doesn\'t need it to look at how month-end work is shared out. It also helps identify her. Leave it out.' },
    { text: 'The concern is that the month-end workload is uneven, and a review of how the reports are assigned has been requested.' },
    { text: 'Raised in her one-on-one on October 14; a follow-up is booked with her and her manager, M. Abernethy, on extension 4416.', wrong: true, reason: 0, explain: 'The date of a one-on-one, the manager\'s name and an extension number together point straight to her. They are also details about a second person. The group needs the concern, not the diary entry.' },
    { text: 'This text is now fully anonymous and safe to share with anyone or paste into any AI tool.', wrong: true, reason: 2, explain: 'The tool can\'t know who will read the text, what they already know, or what your employer allows in other tools. Whether a text identifies someone depends on the reader: here, every finance manager who knows the team would know who it is.' },
    { text: 'Suggested next step: look at how the month-end reports are shared across the whole FP&A team.' },
  ],
  success: 'An AI tool can take out names. It can\'t know what the readers already know. That check, "could someone who knows this team tell who it is?", is a person\'s job.',
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: themes from the staff survey',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**From Saoirse,** the HR coordinator for the operations center of Cragsmere Savings Bank (a made-up bank), where the payments and customer-service teams work: "The staff survey is in. Can you help me get themes out of the comments with our approved AI tool? I was going to upload the whole export." The bank's rules allow staff information in the approved tool for HR work, **only what the task needs**, and its survey rule says no result is shown for a group of fewer than ${MIN_GROUP} people.`,
  start: 'export',
  nodes: {
    export: {
      text: 'The export has one row per person: name, site, shift, team, three ratings and a comments box. What goes into the tool?',
      choices: [
        { label: 'All of it: the tool is approved, and more context gives better themes', explain: 'Approved doesn\'t mean everything goes in. The themes come from the comments; names, sites and shifts aren\'t needed for that, and the rules say only what the task needs.' },
        { label: 'All of it, with a request to ignore the name column', explain: 'The names would already be in the tool. Asking it to ignore them doesn\'t take them back out.' },
        { label: 'Only the comments, copied into a new file', to: 'read', explain: 'The task is themes from the comments, so the comments are all it needs. A new file also leaves the hidden columns and the file\'s details behind.' },
      ],
    },
    read: {
      text: 'Before pasting, Saoirse reads the comments. Most are general. A few are not: "As the only overnight payments operator at the Fenwick Lane site, I get blamed for every late payment file", and one names a supervisor. What now?',
      choices: [
        { label: 'Paste them as they are: the comments are what the survey is for', explain: '"The only overnight payments operator at the Fenwick Lane site" is one person, and a named supervisor is a second. The tool doesn\'t need either to find a theme.' },
        { label: 'Delete every comment that mentions a person', explain: 'That throws away feedback people trusted the survey with. Most of it can be kept, generalized.' },
        { label: 'Generalize those few by hand, for example [role], [site], [supervisor], then read the whole file once more', to: 'report', explain: 'The point of each comment stays, and the details that identify people go. A second read catches what the first one missed.' },
      ],
    },
    report: {
      text: 'The approved tool finds five themes, and Saoirse checks them against the comments. The head of operations asks for the results "broken down by site and shift" for all supervisors. The overnight shift at Fenwick Lane has two people. What goes in the report?',
      choices: [
        { label: 'The breakdown as asked, with the overnight shift\'s two comments quoted under it', to: 'exposed' },
        { label: `The themes, with every group under ${MIN_GROUP} people merged into "other sites and shifts", read by Saoirse before it goes out`, to: 'done', explain: 'It follows the survey rule, and nobody can work out who said what.' },
      ],
    },
    exposed: {
      text: 'The Fenwick Lane supervisor reads two comments from a shift of two people and knows who wrote which. Next year, nobody on that shift answers honestly. A small group is a person. Start the ticket again and merge the small groups.',
      end: 'retry',
    },
    done: {
      text: 'The supervisors get the themes, and nobody can tell who said what. **What made it work:** only the comments went in, the telling details were generalized by hand before pasting, a person checked the result, and the small groups were merged before anything was shared.',
      end: true,
    },
  },
};

const buildBody = `${swapText(buildStep.body.slice(0, buildStep.body.indexOf('**Learn more.**')), [
  ['names, the date of birth, the address, phone numbers, the client number;', 'names, the date of birth, the address, phone numbers, the policy and claim numbers;'],
  ['such as [landlord] or [amount]', 'such as [policyholder] or [amount]'],
  ['Tutorial 5 turns them into your team\'s one-page AI rules sheet.', 'Tutorial 6 turns them into your team\'s one-page AI rules sheet.'],
])}${learnMoreOf(buildStep)}`;

export default editionOf(core, {
  replace: {
    'names-are-not-enough': {
      ...namesStep,
      body: swapText(namesStep.body, [[
        'Take an ordinary note: *"A library assistant at our Eastmoor branch who started in March has raised a complaint about her manager."* No name. But how many library assistants work at Eastmoor, and how many of them started in March? Often just one. Everyone who works there knows who it is, and now so does her manager.',
        `Take an ordinary note: *"A staff accountant at our ${OFFICE} office who started in ${MONTH} has raised a complaint about her manager's month-end deadlines."* No name. But how many staff accountants work at ${OFFICE}, and how many of them started in ${MONTH}? Often just one. Everyone in that office knows who it is, and now so does her manager.`,
      ]]),
    },
    // The core's general example of a task that needs the private part names a patient; a finance desk's is a claim
    'only-what-is-needed': {
      ...coreStep('only-what-is-needed'),
      body: swapText(coreStep('only-what-is-needed').body, [[
        'an answer to this patient\'s own question',
        'an answer to this policyholder\'s own claim',
      ]]),
    },
    'count-who-fits': countWhoFits,
    'check-the-ai': checkTheAi,
    ticket,
    'build-it': { ...buildStep, body: buildBody, downloads: WHAT_GOES_WHERE_DOWNLOADS },
  },
});
