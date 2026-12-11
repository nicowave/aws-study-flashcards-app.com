// Tutorial 2 of AI Security: Healthcare Back Office Edition: the core lesson
// (../../ai-security/tutorials/02-what-goes-where.js) with its examples swapped for healthcare
// back-office ones through editionOf (src/shared/edition.js). Never edit the core file for the
// edition: swap a step here by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - names-are-not-enough: the same read step, with its "nameless" note moved to a made-up health
//   system's billing office (a medical coder at one office who started in one month).
// - only-what-is-needed: the core's text, with its member, client and patient examples made a
//   patient's bill and a health plan member's claim.
// - count-who-fits: the same four counts on the billing office's own made-up staff list (FACTS).
// - check-the-ai: a health plan's prior-authorization intake lead's "anonymized" note about a
//   coordinator's workload, with the same four planted mistakes (a place and a language that add
//   up to one person, a health detail, a diary entry with a second person, a claim that it is now
//   anonymous).
// - ask-for-less: the same rewrite, a clinic billing office's letter about two payment-plan
//   options for a patient's balance, with its own made-up figures (FACTS) and its own checks.
// - ticket: the staff survey of a made-up health system's patient call center (the same moves and
//   the core's small-group rule, MIN_GROUP).
// - build-it: the same steps, with a made-up medical group's patient account note to redact and a
//   what-goes-where sheet with the edition's header, a line for the tool approved for patient
//   information, a row for patient information, and the pointer to the team AI rules sheet moved
//   to Tutorial 6. The "Learn more" note is the core's.
// Kept from the core: the read steps where-it-goes and settings, the quiz and the flashcards
// (sector-neutral as they stand).
//
// Outside facts: none new. The kept and swapped read steps carry the core's own sources, for the
// same facts. Nothing here is medical, legal or compliance advice, and no law is named. The
// practice AI answer was written in advance for this lesson; no live AI runs on the site. Every
// figure the swapped steps quote is computed below (FACTS).
import core, { FACTS as CORE_FACTS } from '../../ai-security/tutorials/02-what-goes-where';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organization, people, patients and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`02-what-goes-where edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
const learnMoreOf = (step) => step.body.slice(step.body.indexOf('**Learn more.**'));

// ---------- the made-up staff list of the answer step: Corrowdale Health's billing office ----------
const BILLING = 'Corrowdale Health';
const ROSTER = [
  ['Main campus', 'Medical coder', 'January'], ['Main campus', 'Medical coder', 'May'], ['Main campus', 'Medical coder', 'July'],
  ['Main campus', 'Billing supervisor', 'May'], ['Main campus', 'Charge entry clerk', 'February'], ['Main campus', 'Patient account representative', 'September'],
  ['Main campus', 'Billing specialist', 'May'], ['Main campus', 'Billing specialist', 'November'],
  ['Oldmarsh', 'Medical coder', 'May'], ['Oldmarsh', 'Medical coder', 'June'], ['Oldmarsh', 'Medical coder', 'October'],
  ['Oldmarsh', 'Medical coder', 'January'], ['Oldmarsh', 'Billing supervisor', 'May'], ['Oldmarsh', 'Office manager', 'March'],
  ['Sedgefold', 'Medical coder', 'May'], ['Sedgefold', 'Medical coder', 'August'], ['Sedgefold', 'Charge entry clerk', 'May'],
  ['Tarrow Hill', 'Medical coder', 'April'], ['Tarrow Hill', 'Billing supervisor', 'December'], ['Tarrow Hill', 'Billing specialist', 'May'],
].map(([office, role, started]) => ({ office, role, started }));

const fits = (test) => ROSTER.filter(test).length;
const ROLE = 'Medical coder';
const OFFICE = 'Oldmarsh';
const MONTH = 'May';

// The made-up clinic's two payment-plan options (rewrite step)
const PAUSE_MONTHS = 2;
const SPREAD_MONTHS = 10;

// The made-up survey rule in the ticket: no result for a group smaller than this (the core's rule)
const MIN_GROUP = CORE_FACTS.minGroup;

// Every figure the swapped steps quote
export const FACTS = {
  rosterSize: ROSTER.length,
  sameRole: fits((r) => r.role === ROLE),
  sameRoleAndOffice: fits((r) => r.role === ROLE && r.office === OFFICE),
  allThree: fits((r) => r.role === ROLE && r.office === OFFICE && r.started === MONTH),
  startedInMonth: fits((r) => r.started === MONTH),
  pauseMonths: PAUSE_MONTHS,
  spreadMonths: SPREAD_MONTHS,
  minGroup: MIN_GROUP,
};

const ROSTER_TABLE = `| Office | Role | Started in |
|---|---|---|
${ROSTER.map((r) => `| ${r.office} | ${r.role} | ${r.started} |`).join('\n')}`;

// The practice note for the Build it step: made up, with planted identifiers to take out
const PRACTICE_NOTE = `PRACTICE NOTE (MADE UP FOR AI SECURITY: HEALTHCARE BACK OFFICE EDITION, TUTORIAL 2)
Everything below is invented: the organization, the people and every detail.
Use it to practice redacting by hand. Do not add anything real to it.

Larkhollow Medical Group - patient account note
File: 2026-11-penvarrow-wilhelmine-balance.docx
Written by: Barnaby Coultas, patient account representative, Tuesday, November 18

Wilhelmine Penvarrow (date of birth March 3, 1984, 6 Tansy Court,
Larkhollow, cell 555-0172, account number LMG-208814, medical record
number LM-77105) called about the balance left on her bill after her
health plan paid its part. She is the only Portuguese-speaking parent on
the Birchcombe Middle School parents' council, and she works early
mornings at the bakery on Quarry Street.

She has been coming to our clinic for migraines since September, and the
visits added up. Her partner, Lucan, paid part of the balance last week.

She asked how to set up a payment plan for the rest. Next call: Thursday,
November 27, 2 p.m.

--
Barnaby Coultas | Patient account representative | Direct line 555-0136

THE TASK: "Help me draft a polite letter to a patient explaining how to set
up a payment plan for the balance on their bill."
`;

// The show-it piece of this tutorial, used again in Tutorial 6's team AI rules sheet: the core's
// sheet, with the edition's header, the tool approved for patient information and a row for it
const WHAT_GOES_WHERE = swapText(coreStep('build-it').downloads[0].content(), [
  [
    '(AI Security, Tutorial 2. Fill this in from your employer\'s rules, not from this course.\nKeep it with your checklist from Start here: you will use both in Tutorial 5.)',
    '(AI Security: Healthcare Back Office Edition, Tutorial 2. Fill this in from\nyour employer\'s rules, not from this course. Keep it with your checklist from\nStart here: you will use both in Tutorial 6.)',
  ],
  [
    '   Signed in with: my work account / other: ______________________',
    '   Approved for patient information (if any): ____________________\n   Signed in with: my work account / other: ______________________',
  ],
  [
    '   Personal details of the people we serve\n     (clients, members, patients, donors) .... ____________________________',
    '   Personal details of the people we serve\n     (patients, their families, health plan\n     members) ................................ ____________________________\n   Patient information (visit notes,\n     diagnoses, claims, records requests) .... ____________________________',
  ],
]);

export const WHAT_GOES_WHERE_DOWNLOADS = [
  { filename: 'what-goes-where.txt', label: 'what-goes-where.txt', content: () => WHAT_GOES_WHERE },
  { filename: 'practice-note-made-up.txt', label: 'practice-note-made-up.txt', content: () => PRACTICE_NOTE },
];

const namesStep = coreStep('names-are-not-enough');
const neededStep = coreStep('only-what-is-needed');
const buildStep = coreStep('build-it');

const countWhoFits = {
  id: 'count-who-fits',
  kind: 'answer',
  title: 'Count it: who does a "nameless" note fit?',
  minutes: 6,
  body: `A billing manager at ${BILLING}, a made-up health system, wants to paste this note into an AI tool, to help word a reply: *"A medical coder at our ${OFFICE} office who started in ${MONTH} has raised a complaint about her supervisor."* (A **medical coder** turns what happened at a visit into the standard codes a claim uses.) There is no name in it. Here is the billing office's whole staff list, ${FACTS.rosterSize} people.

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
      q: 'How many medical coders are there, at any office?',
      answer: FACTS.sameRole,
      unit: 'people',
      explain: `${FACTS.sameRole}. The job title alone still fits many people.`,
    },
    {
      q: `How many medical coders work at the ${OFFICE} office?`,
      answer: FACTS.sameRoleAndOffice,
      unit: 'people',
      explain: `${FACTS.sameRoleAndOffice}. Two indirect identifiers together, and the crowd is already small.`,
    },
    {
      q: `How many medical coders at ${OFFICE} started in ${MONTH}?`,
      answer: FACTS.allThree,
      unit: 'people',
      explain: `${FACTS.allThree}. Three details that are harmless one by one point to one person together. Everyone at ${OFFICE} would know who complained. A safe version for the AI tool: "A staff member has raised a complaint about their supervisor. Help me word a reply that thanks them and explains the next steps."`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: the "anonymized" note',
  minutes: 8,
  body: MADE_UP,
  task: 'Ludovica leads the prior-authorization intake team at Brindlecombe Health Plan, a made-up health plan. (Prior authorization is the plan\'s approval needed before some treatments; her team logs the requests and checks that the documents are there, and the plan\'s own reviewers decide.) The plan\'s rules allow staff notes in the approved AI tool, and she asked it to **anonymize** a note about a coordinator\'s concern, so she can share it with the wider operations management group. Here is the tool\'s version, **written in advance for this lesson**. It looks careful, and **four lines are wrong**. Mark them and choose why each one is wrong.',
  reasons: ['Still points to one person', 'Shares a health detail the group doesn\'t need', 'Claims more than it can know'],
  lines: [
    { text: 'Summary for the operations management group (names removed):' },
    { text: 'An intake coordinator has raised a concern about how incoming requests are shared out across the intake team.' },
    { text: 'As the only Vietnamese-speaking intake coordinator at the Larkmoor Road office, she has been handed every call from Vietnamese-speaking doctors\' offices on top of her own queue since the spring.', wrong: true, reason: 0, explain: 'No name, but "the only Vietnamese-speaking intake coordinator at the Larkmoor Road office" is one person. A language, a place and a role are indirect identifiers, and here they add up to a name. "An intake coordinator" is enough for the management group.' },
    { text: 'She has also been working shorter days since she came back from medical leave in August.', wrong: true, reason: 1, explain: 'Health information about a colleague is among the most sensitive kinds, and the management group doesn\'t need it to look at how requests are shared out. It also helps identify her. Leave it out.' },
    { text: 'The concern is that the workload is uneven, and a review of how requests are assigned has been requested.' },
    { text: 'Raised in her one-on-one on October 14; a follow-up is booked with her and her manager, P. Ostrowe, on extension 5532.', wrong: true, reason: 0, explain: 'The date of a one-on-one, the manager\'s name and an extension number together point straight to her. They are also details about a second person. The group needs the concern, not the diary entry.' },
    { text: 'This text is now fully anonymous and safe to share with anyone or paste into any AI tool.', wrong: true, reason: 2, explain: 'The tool can\'t know who will read the text, what they already know, or what your employer allows in other tools. Whether a text identifies someone depends on the reader: here, every manager who knows the intake team would know who it is.' },
    { text: 'Suggested next step: look at how requests, including calls that need another language, are shared across the whole intake team.' },
  ],
  success: 'An AI tool can take out names. It can\'t know what the readers already know. That check, "could someone who knows this team tell who it is?", is a person\'s job.',
};

const PATIENT = { first: 'Corisande', last: 'Thwaite' };

const askForLess = {
  id: 'ask-for-less',
  kind: 'rewrite',
  title: 'Write it: a request that shares only what is needed',
  minutes: 8,
  body: `Matthias works in the billing office at Quillon Family Clinic, a made-up clinic. He wants help with a letter, and he is about to paste the request below into the approved AI tool. The letter only needs to explain the clinic's two payment-plan options for a balance a patient owes: **put payments on hold for up to ${PAUSE_MONTHS} months**, or **spread the balance over ${SPREAD_MONTHS} monthly payments**.

${MADE_UP}`,
  target: 'en',
  source: `Here's everything on our patient ${PATIENT.first} ${PATIENT.last} so you have the full picture: date of birth August 14, 1972, 9 Plover Rise, account number 70315582, medical record number Q-448210, her husband Ezra is the guarantor on the account. She has missed her last two payments on the balance from her knee surgery, and her diabetes has made this a hard year, so she's worried. Call notes from her last three calls attached. Can you write her a letter about our payment-plan options?`,
  task: `Rewrite Matthias's request so it shares only what the task needs. Your request should:
- say the **task** (draft a letter);
- use a **placeholder** for the name, such as [name], or say "the patient";
- describe the situation in **general words** (missed payments on a balance), with no name, date of birth, address, account or record number, second person or health detail;
- include the **two payment-plan options**;
- ask for a **tone** (for example kind and plain).`,
  minWords: 30,
  mustUse: [
    { any: ['write*', 'draft*', 'prepare*', 'compose*', 'creat*', 'put together'], label: 'the task (draft a letter)' },
    { any: ['[name]', '[name', '[patient', '[first name]', 'the patient', 'a patient', 'this patient', 'our patient', 'placeholder*'], label: 'a placeholder for the name, or "the patient"' },
    { any: ['miss*', 'behind', 'late', 'overdue', 'unpaid', 'outstanding'], label: 'the situation, in general words (missed payments on a balance)' },
    { any: ['on hold', 'paus*', 'payment holiday', 'break from payments', 'defer*', 'suspend*', 'freez*'], label: `the first option (on hold for up to ${PAUSE_MONTHS} months)` },
    { any: ['spread*', `${SPREAD_MONTHS} months`, `${SPREAD_MONTHS} monthly`, 'ten months', 'ten monthly'], label: `the second option (spread over ${SPREAD_MONTHS} monthly payments)` },
    { any: ['kind*', 'plain*', 'warm*', 'friendly', 'supportive', 'gentle', 'reassur*', 'simple', 'clear', 'empath*', 'calm*', 'respectful', 'compassion*', 'caring'], label: 'the tone' },
  ],
  avoid: [
    { any: [PATIENT.first.toLowerCase(), PATIENT.last.toLowerCase()], why: 'Leave the patient\'s name out: use [name] and fill it in yourself, outside the tool.' },
    { any: ['1972', 'august 14', '14 august', 'plover', '70315582', 'q-448210', '448210', 'medical record number', 'record number'], why: 'The date of birth, address, account number and medical record number are direct identifiers, and the letter doesn\'t need any of them.' },
    { any: ['ezra', 'husband', 'guarantor'], why: 'Details about a second person (the guarantor, the person who agreed to pay the bill) have no place in this request.' },
    { any: ['knee', 'surgery', 'diabet*', 'operation'], why: 'Health details are among the most sensitive kinds of information, and a letter about payment options doesn\'t need them. "A difficult year" is enough.' },
    { any: ['notes attached', 'see attached', 'attached are', 'attached is', 'i have attached', 'i\'ve attached', 'attaching'], why: 'Don\'t attach the call notes: the letter doesn\'t need them, and they are full of private details.' },
  ],
  model: `Please draft a short, kind letter in plain English to a patient of our clinic. The patient has missed the last two payments on a balance after a difficult year and is worried. Explain our two payment-plan options: putting payments on hold for up to ${PAUSE_MONTHS} months, or spreading the balance over ${SPREAD_MONTHS} monthly payments, and invite them to call us to choose. Write [name] where the name goes; I will fill it in.`,
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: themes from the staff survey',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**From Oluwaseun,** the HR coordinator for the patient call center of Halverick Health System (a made-up health system), where the scheduling and billing-questions teams answer patients' calls: "The staff survey is in. Can you help me get themes out of the comments with our approved AI tool? I was going to upload the whole export." The health system's rules allow staff information in the approved tool for HR work, **only what the task needs**, and its survey rule says no result is shown for a group of fewer than ${MIN_GROUP} people.`,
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
      text: 'Before pasting, Oluwaseun reads the comments. Most are general. A few are not: "As the only overnight scheduler at the Corbel Lane site, I get blamed for every booking mistake from the night before", one names a supervisor, and one mentions a patient\'s name from a hard call. What now?',
      choices: [
        { label: 'Paste them as they are: the comments are what the survey is for', explain: '"The only overnight scheduler at the Corbel Lane site" is one person, a named supervisor is a second, and a patient\'s name has no place in a staff survey at all. The tool doesn\'t need any of them to find a theme.' },
        { label: 'Delete every comment that mentions a person', explain: 'That throws away feedback people trusted the survey with. Most of it can be kept, generalized.' },
        { label: 'Generalize those few by hand, for example [role], [site], [supervisor], [patient], then read the whole file once more', to: 'report', explain: 'The point of each comment stays, and the details that identify people go. A second read catches what the first one missed.' },
      ],
    },
    report: {
      text: 'The approved tool finds five themes, and Oluwaseun checks them against the comments. The call center director asks for the results "broken down by site and shift" for all supervisors. The overnight shift at Corbel Lane has two people. What goes in the report?',
      choices: [
        { label: 'The breakdown as asked, with the overnight shift\'s two comments quoted under it', to: 'exposed' },
        { label: `The themes, with every group under ${MIN_GROUP} people merged into "other sites and shifts", read by Oluwaseun before it goes out`, to: 'done', explain: 'It follows the survey rule, and nobody can work out who said what.' },
      ],
    },
    exposed: {
      text: 'The Corbel Lane supervisor reads two comments from a shift of two people and knows who wrote which. Next year, nobody on that shift answers honestly. A small group is a person. Start the ticket again and merge the small groups.',
      end: 'retry',
    },
    done: {
      text: 'The supervisors get the themes, and nobody can tell who said what. **What made it work:** only the comments went in, the telling details were generalized by hand before pasting, a person checked the result, and the small groups were merged before anything was shared.',
      end: true,
    },
  },
};

const buildBody = `${swapText(buildStep.body.slice(0, buildStep.body.indexOf('**Learn more.**')), [
  ['names, the date of birth, the address, phone numbers, the client number;', 'names, the date of birth, the address, phone numbers, the account and medical record numbers;'],
  ['such as [landlord] or [amount]', 'such as [patient] or [amount]'],
  ['Tutorial 5 turns them into your team\'s one-page AI rules sheet.', 'Tutorial 6 turns them into your team\'s one-page AI rules sheet.'],
])}${learnMoreOf(buildStep)}`;

export default editionOf(core, {
  replace: {
    'names-are-not-enough': {
      ...namesStep,
      body: swapText(namesStep.body, [[
        'Take an ordinary note: *"A library assistant at our Eastmoor branch who started in March has raised a complaint about her manager."* No name. But how many library assistants work at Eastmoor, and how many of them started in March? Often just one. Everyone who works there knows who it is, and now so does her manager.',
        `Take an ordinary note: *"A medical coder at our ${OFFICE} office who started in ${MONTH} has raised a complaint about her supervisor."* No name. But how many medical coders work at ${OFFICE}, and how many of them started in ${MONTH}? Often just one. Everyone in that office knows who it is, and now so does her supervisor.`,
      ]]),
    },
    // The core's examples of what a task doesn't need, and of a task that needs the private part,
    // are a credit union member's and an advice client's: here, a patient's bill and a member's claim
    'only-what-is-needed': {
      ...neededStep,
      body: swapText(neededStep.body, [
        ['It doesn\'t need the client\'s name, date of birth, account number or health.', 'It doesn\'t need the patient\'s name, date of birth, account number or diagnosis.'],
        ['"a long-standing member who has missed two payments after a difficult few months"', '"a long-standing patient who has missed two payments on a bill after a difficult few months"'],
        ['a reply about this client\'s own case, an answer to this patient\'s own question', 'a reply about this patient\'s own bill, an answer to this member\'s own claim'],
      ]),
    },
    'count-who-fits': countWhoFits,
    'check-the-ai': checkTheAi,
    'ask-for-less': askForLess,
    ticket,
    'build-it': { ...buildStep, body: buildBody, downloads: WHAT_GOES_WHERE_DOWNLOADS },
  },
});
