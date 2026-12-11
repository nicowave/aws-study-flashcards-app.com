// Tutorial 2 of AI Security: Government and Public Sector Edition: the core lesson
// (../../ai-security/tutorials/02-what-goes-where.js) with its examples swapped for public-sector
// ones through editionOf (src/shared/edition.js), and "employer" read as "agency" (agencyWorded,
// ../agencyWording.js). Never edit the core file for the edition: swap a step here by its core id
// instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - names-are-not-enough: the same read step, with its "nameless" note moved to a permit
//   technician at a made-up city's permits office (the note the count step counts).
// - only-what-is-needed: the same read step, with its one-sentence task and its "describe
//   instead of pasting" example moved to a city water office's payment-plan letter (the rewrite
//   step), and its "can't be made safe" examples moved to a resident's own case and application.
// - count-who-fits: the same four counts, on the made-up permits office's staff list.
// - check-the-ai: a made-up county human resources office's "anonymized" note about an
//   eligibility worker, with the same four planted mistakes (a role, place and language that
//   point to one person; a health detail; a date, a name and an extension; "fully anonymous").
// - ask-for-less: a request about a resident's overdue water bill, rewritten to share only what
//   is needed.
// - ticket: a made-up county licensing office's staff survey, where a group of two would be a
//   person.
// - build-it: the same steps and the same two downloads (file names kept), with a made-up city
//   housing help desk's practice note and a what-goes-where sheet that lists the handling labels
//   and the people an office holds details about (residents and applicants, staff, vendors), plus
//   a line for what the records officer said; both point to Tutorial 6, the edition's show-it
//   piece. The "Learn more" note is the core's, unchanged.
// Kept from the core: the read steps where-it-goes and settings, the quiz and the flashcards
// (sector-neutral).
//
// Outside facts: none new. The swapped read steps keep the core's sources (OWASP LLM02 and NIST
// IR 8053) for the very same facts; the examples around them are made up and labelled. Nothing
// here is legal or records advice. The practice AI answer was written in advance for this lesson;
// no live AI runs on the site.
import core from '../../ai-security/tutorials/02-what-goes-where';
import { editionOf } from '../../../shared/edition';
import { agencyWorded } from '../agencyWording';

const MADE_UP = '*The office, place, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`02-what-goes-where edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
// The core Build it step's closing note, kept word for word
const learnMoreOf = (step) => step.body.slice(step.body.indexOf('**Learn more.**'));

// The made-up staff list behind the answer step: who does "a permit technician at our Harbor
// annex who started in March" fit?
const OFFICE = 'the made-up city of Glenvarrow\'s permits office';
const ROSTER = [
  ['City Hall', 'Permit technician', 'March'], ['City Hall', 'Permit technician', 'July'], ['City Hall', 'Permit technician', 'October'],
  ['City Hall', 'Inspector', 'March'], ['City Hall', 'Counter supervisor', 'January'],
  ['North annex', 'Permit technician', 'March'], ['North annex', 'Permit technician', 'February'], ['North annex', 'Inspector', 'June'],
  ['North annex', 'Inspector', 'March'], ['North annex', 'Counter supervisor', 'September'],
  ['Harbor annex', 'Permit technician', 'March'], ['Harbor annex', 'Permit technician', 'May'], ['Harbor annex', 'Permit technician', 'November'],
  ['Harbor annex', 'Inspector', 'April'], ['Harbor annex', 'Counter supervisor', 'March'],
  ['Mill Road annex', 'Permit technician', 'August'], ['Mill Road annex', 'Permit technician', 'January'], ['Mill Road annex', 'Inspector', 'March'],
  ['Mill Road annex', 'Inspector', 'December'], ['Mill Road annex', 'Counter supervisor', 'June'],
].map(([site, role, started]) => ({ site, role, started }));

const fits = (test) => ROSTER.filter(test).length;
const ROLE = 'Permit technician';
const SITE = 'Harbor annex';
const MONTH = 'March';

// The made-up water office's payment plan (rewrite step)
const INSTALLMENTS = 4;
const EXTENSION_DAYS = 30;

// The made-up survey rule in the ticket: no result for a group smaller than this
const MIN_GROUP = 5;

// Every figure the swapped steps quote
export const FACTS = {
  rosterSize: ROSTER.length,
  sameRole: fits((r) => r.role === ROLE),
  sameRoleAndSite: fits((r) => r.role === ROLE && r.site === SITE),
  allThree: fits((r) => r.role === ROLE && r.site === SITE && r.started === MONTH),
  startedInMonth: fits((r) => r.started === MONTH),
  installments: INSTALLMENTS,
  extensionDays: EXTENSION_DAYS,
  minGroup: MIN_GROUP,
};

const ROSTER_TABLE = `| Office | Role | Started in |
|---|---|---|
${ROSTER.map((r) => `| ${r.site} | ${r.role} | ${r.started} |`).join('\n')}`;

// The practice note for the Build it step: made up, with planted identifiers to take out
const PRACTICE_NOTE = `PRACTICE NOTE (MADE UP FOR AI SECURITY: GOVERNMENT EDITION, TUTORIAL 2)
Everything below is invented: the office, the place, the people and every
detail. Use it to practice redacting by hand. Do not add anything real to it.

City of Saltmarrow (a made-up city) - Housing Help Desk - resident note
File: 2026-11-brannock-leontyne-rent-letter.docx
Written by: Dagny Corbin, housing help desk officer, Wednesday, November 18

Leontyne Brannock (date of birth April 2, 1986, 14 Quarry Lane, Saltmarrow,
cell 555-0173, case number SHD-41206) came in about her landlord's notice
to leave. She is the only Tigrinya-speaking parent at Wendlecombe
Elementary's after-school club, and she works nights at the bus depot on
Ferry Street.

She has been behind on rent since her hours were cut in September, and
she is recovering from surgery. Her landlord says she must leave by
January 31.

She asked for help with a letter to her landlord asking for more time and
offering a payment plan. Next appointment: Tuesday, November 24, 2 p.m.

--
Dagny Corbin | Housing help desk officer | Direct line 555-0131

THE TASK: "Help me draft a polite letter to a landlord asking for more time
and offering a payment plan for rent arrears."
`;

// The show-it piece of this tutorial, used again in Tutorial 6's team AI rules sheet
const WHAT_GOES_WHERE = `WHAT GOES WHERE
(AI Security: Government and Public Sector Edition, Tutorial 2. Fill this in
from your agency's rules, your security officer and your records officer, not
from this course. Keep it with your checklist from Start here: you will use
both in Tutorial 6.)

Date I filled this in: ____________

1. THE AI TOOLS I MAY USE FOR THIS WORK
   Approved tool(s): ______________________________________________
   Signed in with: my work account / other: _______________________
   Who controls its settings (history, training, memory, sharing,
   connections): me / my agency / I don't know yet

2. WHAT MAY GO WHERE (my office's handling labels and words)
   Kind of information                         May it go in? Which tool? Conditions?
   Public information (already published) .... ____________________________
   Internal (plans, schedules, how-tos) ...... ____________________________
   Each handling label my office uses:
     ______________________________ ........... ____________________________
     ______________________________ ........... ____________________________
     ______________________________ ........... ____________________________
   Residents' and applicants' personal details
     (names, addresses, ID and case numbers) . ____________________________
   Case files, tax and benefit details ....... ____________________________
   Staff details (applications, discipline,
     health) ................................. ____________________________
   Vendor bids and contract details .......... ____________________________
   Anything marked at a higher level than the
     tool is approved for .................... Never, in that tool.
   Passwords, sign-in codes and keys ......... Never, in any AI tool.

3. RECORDS
   What my records officer said about AI chats and drafts:
   ________________________________________________________________

4. BEFORE I PASTE (every time)
   [ ] I can say the task in one sentence.
   [ ] Everything I am about to paste is needed for that task.
   [ ] The handling label allows it in this tool.
   [ ] Direct identifiers are out: names, addresses, email addresses,
       phone numbers, case, account, permit or file numbers.
   [ ] Indirect identifiers are checked: role, office, shift, date, age,
       language, family details. Could someone who knows the residents,
       or the staff, tell who it is?
   [ ] Small groups are merged into bigger ones.
   [ ] Hidden parts are checked: hidden columns and sheets, comments,
       tracked changes, speaker notes, file name and properties, earlier
       emails in the thread, signatures, screenshots.
   [ ] Placeholders like [name] are used, and the key stays out of the tool.
   [ ] I redacted it myself, in my own copy, and read it once more.
   [ ] I wrote it as if it may be read later: it may become a record.
   [ ] If it can't be made safe, it doesn't go in: I use the process my
       agency approved for it, or ask: ______________________

5. QUESTIONS FOR THE PEOPLE WHO OWN OUR AI RULES
   1. ______________________________________________
   2. ______________________________________________
`;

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
  body: `A manager at ${OFFICE} wants to paste this note into an AI tool, to help word a reply: *"A permit technician at our ${SITE} who started in ${MONTH} has raised a complaint about her supervisor."* There is no name in it. Here is the whole staff list, ${FACTS.rosterSize} people.

${MADE_UP}

${ROSTER_TABLE}`,
  questions: [
    {
      q: `If the note said only "someone who started in ${MONTH}", how many people could it be about?`,
      answer: FACTS.startedInMonth,
      unit: 'people',
      hint: `Count every row that says ${MONTH}, whatever the office or role.`,
      explain: `${FACTS.startedInMonth}. On its own, the month fits many people. That is what makes it an indirect identifier: harmless alone, telling in company.`,
    },
    {
      q: 'How many permit technicians are there, in any office?',
      answer: FACTS.sameRole,
      unit: 'people',
      explain: `${FACTS.sameRole}. The role alone still fits many people.`,
    },
    {
      q: `How many permit technicians work at the ${SITE}?`,
      answer: FACTS.sameRoleAndSite,
      unit: 'people',
      explain: `${FACTS.sameRoleAndSite}. Two indirect identifiers together, and the crowd is already small.`,
    },
    {
      q: `How many permit technicians at the ${SITE} started in ${MONTH}?`,
      answer: FACTS.allThree,
      unit: 'people',
      explain: `${FACTS.allThree}. Three details that are harmless one by one point to one person together. Everyone at that annex would know who complained. A safe version for the AI tool: "A staff member has raised a complaint about their supervisor. Help me word a reply that thanks them and explains the next steps."`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: the "anonymized" note',
  minutes: 8,
  body: MADE_UP,
  task: 'Tamsin works in human resources at Quellford County, a made-up county. Its rules allow staff notes in the approved AI tool, and she asked it to **anonymize** a note about a staff member\'s concern, so she can share it with the wider management group. Here is the tool\'s version, **written in advance for this lesson**. It looks careful, and **four lines are wrong**. Mark them and choose why each one is wrong.',
  reasons: ['Still points to one person', 'Shares a health detail the group doesn\'t need', 'Claims more than it can know'],
  lines: [
    { text: 'Summary for the management group (names removed):' },
    { text: 'A staff member has raised a concern about how new benefit applications are shared out at one service center.' },
    { text: 'As the only Haitian Creole-speaking eligibility worker at the Eastside service center, she has been given most new applicants who need that language since the spring.', wrong: true, reason: 0, explain: 'No name, but "the only Haitian Creole-speaking eligibility worker at the Eastside service center" is one person. A role, a place and a language are indirect identifiers, and here they add up to a name. "An eligibility worker" is enough for the management group.' },
    { text: 'She has also been working shorter days since she came back from medical leave in August.', wrong: true, reason: 1, explain: 'Health information is among the most sensitive kinds, and the management group doesn\'t need it to look at how applications are shared out. It also helps identify her. Leave it out.' },
    { text: 'The concern is that the caseload is uneven, and a review of how applications are assigned has been requested.' },
    { text: 'Raised in her one-to-one on October 9; a follow-up is booked with her and her supervisor, D. Marchetti, on extension 4418.', wrong: true, reason: 0, explain: 'The date of a meeting, the supervisor\'s name and an extension number together point straight to her. They are also details about a second person. The group needs the concern, not the calendar entry.' },
    { text: 'This text is now fully anonymous and safe to share with anyone or paste into any AI tool.', wrong: true, reason: 2, explain: 'The tool can\'t know who will read the text, what they already know, or what your agency allows in other tools. Whether a text identifies someone depends on the reader: here, every manager who knows the service centers would know who it is.' },
    { text: 'Suggested next step: look at how applications that need another language are shared across all the service centers.' },
  ],
  success: 'An AI tool can take out names. It can\'t know what the readers already know. That check, "could someone who knows these staff tell who it is?", is a person\'s job.',
};

const askForLess = {
  id: 'ask-for-less',
  kind: 'rewrite',
  title: 'Write it: a request that shares only what is needed',
  minutes: 8,
  body: `Ewart works in billing at the water office of Kestrowe, a made-up city. He wants help with a letter to a household, and he is about to paste the request below into the approved AI tool. The letter only needs to explain the office's two options for an overdue bill: **a payment plan of ${INSTALLMENTS} monthly installments**, or **a one-time ${EXTENSION_DAYS}-day extension**.

${MADE_UP}`,
  target: 'en',
  source: 'Here\'s everything on Petronella Arkwright so you have the full picture: date of birth June 11, 1958, 3 Linden Court, account number KW-77310, $412.60 overdue, on disability benefits since last year, and her son was in the hospital in October so she missed two payments. Call notes from the last three calls attached. Can you write her a letter about our payment options?',
  task: `Rewrite Ewart's request so it shares only what the task needs. Your request should:
- say the **task** (draft a letter);
- use a **placeholder** for the name, such as [name], or say "the household";
- describe the situation in **general words** (behind on the water bill), with no name, date of birth, address, account number, benefits, family or health detail;
- include the **two options**;
- ask for a **tone** (for example kind and plain).`,
  minWords: 30,
  mustUse: [
    { any: ['write*', 'draft*', 'prepare*', 'compose*', 'creat*', 'put together'], label: 'the task (draft a letter)' },
    { any: ['[name]', '[name', '[resident', '[customer', '[household', '[first name]', '[account', 'the household', 'a household', 'this household', 'the resident', 'a resident', 'the customer', 'a customer', 'placeholder*'], label: 'a placeholder for the name, or "the household"' },
    { any: ['behind', 'overdue', 'missed', 'late', 'unpaid', 'outstanding', 'struggl*', 'hard to pay', 'difficult to pay', 'can\'t pay', 'cannot pay', 'trouble paying', 'arrears'], label: 'the situation, in general words (behind on the water bill)' },
    { any: ['instal*', `${INSTALLMENTS} monthly`, 'four monthly', `${INSTALLMENTS} payments`, 'four payments', 'monthly payments', 'payment plan', 'spread*'], label: `the first option (${INSTALLMENTS} monthly installments)` },
    { any: ['extension', 'extend*', `${EXTENSION_DAYS} days`, `${EXTENSION_DAYS}-day`, 'thirty days', 'thirty-day', 'more time'], label: `the second option (a ${EXTENSION_DAYS}-day extension)` },
    { any: ['kind*', 'plain*', 'warm*', 'friendly', 'supportive', 'gentle', 'reassur*', 'simple', 'clear', 'empath*', 'calm*', 'respectful', 'compassion*', 'caring', 'polite'], label: 'the tone' },
  ],
  avoid: [
    { any: ['petronella', 'arkwright'], why: 'Leave the resident\'s name out: use [name] and fill it in yourself, outside the tool.' },
    { any: ['1958', 'june 11', '11 june', 'linden', 'kw-77310', '412'], why: 'The date of birth, address, account number and exact amount point to one person, and the letter doesn\'t need them: the bill shows the amount.' },
    { any: ['disability', 'benefit*'], why: 'Whether someone receives benefits is private, and a letter about a water bill doesn\'t need it.' },
    { any: ['her son', 'his son', 'their son', 'hospital', 'ill', 'sick'], why: 'Details about another person in the household, and anyone\'s health, have no place in this request.' },
    { any: ['notes attached', 'see attached', 'attached are', 'attached is', 'i have attached', 'i\'ve attached', 'attaching', 'call notes'], why: 'Don\'t attach the call notes: the letter doesn\'t need them, and they are full of private details.' },
  ],
  model: `Please draft a short, kind letter in plain English to a household that is behind on its water bill. Explain our two options: a payment plan of ${INSTALLMENTS} monthly installments, or a one-time ${EXTENSION_DAYS}-day extension, and invite them to reply or call us to choose. Write [name] where the name goes; I will fill it in.`,
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: themes from the staff survey',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**From Lisbeth,** the operations manager at the Dunmarsh County Licensing Office (a made-up county office): "The staff survey is in. Can you help me get themes out of the comments with our approved AI tool? I was going to upload the whole export." The office's rules allow staff information in the approved tool for this kind of work, **only what the task needs**, and its survey rule says no result is shown for a group of fewer than ${MIN_GROUP} people.`,
  start: 'export',
  nodes: {
    export: {
      text: 'The export has one row per person: name, branch, shift, job title, three ratings and a comments box. What goes into the tool?',
      choices: [
        { label: 'All of it: the tool is approved, and more context gives better themes', explain: 'Approved doesn\'t mean everything goes in. The themes come from the comments; names, branches and shifts aren\'t needed for that, and the rules say only what the task needs.' },
        { label: 'All of it, with a request to ignore the name column', explain: 'The names would already be in the tool. Asking it to ignore them doesn\'t take them back out.' },
        { label: 'Only the comments, copied into a new file', to: 'read', explain: 'The task is themes from the comments, so the comments are all it needs. A new file also leaves the hidden columns and the file\'s details behind.' },
      ],
    },
    read: {
      text: 'Before pasting, Lisbeth reads the comments. Most are general. A few are not: "As the only Saturday counter clerk at the Pellbridge branch, I never hear about system changes in time", and one names a branch supervisor. What now?',
      choices: [
        { label: 'Paste them as they are: the comments are what the survey is for', explain: '"The only Saturday counter clerk at the Pellbridge branch" is one person, and a named supervisor is a second. The tool doesn\'t need either to find a theme.' },
        { label: 'Delete every comment that mentions a person', explain: 'That throws away feedback staff trusted the survey with. Most of it can be kept, generalized.' },
        { label: 'Generalize those few by hand, for example [role], [branch], [supervisor], then read the whole file once more', to: 'report', explain: 'The point of each comment stays, and the details that identify people go. A second read catches what the first one missed.' },
      ],
    },
    report: {
      text: 'The approved tool finds five themes, and Lisbeth checks them against the comments. The director asks for the results "broken down by branch and shift" for all the branch supervisors. The Saturday shift at Pellbridge has two people. What goes in the report?',
      choices: [
        { label: 'The breakdown as asked, with the Saturday shift\'s two comments quoted under it', to: 'exposed' },
        { label: `The themes, with every group under ${MIN_GROUP} people merged into "other branches and shifts", read by Lisbeth before it goes out`, to: 'done', explain: 'It follows the survey rule, and nobody can work out who said what.' },
      ],
    },
    exposed: {
      text: 'The Pellbridge supervisor reads two comments from a group of two people and knows who wrote which. Next year, nobody on that shift answers honestly. A small group is a person. Start the ticket again and merge the small groups.',
      end: 'retry',
    },
    done: {
      text: 'The branch supervisors get the themes, and nobody can tell who said what. **What made it work:** only the comments went in, the telling details were generalized by hand before pasting, a person checked the result, and the small groups were merged before anything was shared.',
      end: true,
    },
  },
};

const buildBody = `${swapText(buildStep.body.slice(0, buildStep.body.indexOf('**Learn more.**')), [
  ['phone numbers, the client number;', 'phone numbers, the case number;'],
  ['Tutorial 5 turns them into your team\'s one-page AI rules sheet.', 'Tutorial 6 turns them into your team\'s one-page AI rules sheet.'],
])}${learnMoreOf(buildStep)}`;

export default agencyWorded(editionOf(core, {
  replace: {
    'names-are-not-enough': {
      ...namesStep,
      body: swapText(namesStep.body, [[
        'Take an ordinary note: *"A library assistant at our Eastmoor branch who started in March has raised a complaint about her manager."* No name. But how many library assistants work at Eastmoor, and how many of them started in March? Often just one. Everyone who works there knows who it is, and now so does her manager.',
        `Take an ordinary note: *"A permit technician at our ${SITE} who started in ${MONTH} has raised a complaint about her supervisor."* No name. But how many permit technicians work at the ${SITE}, and how many of them started in ${MONTH}? Often just one. Everyone who works there knows who it is, and now so does her supervisor.`,
      ]]),
    },
    'only-what-is-needed': {
      ...neededStep,
      body: swapText(neededStep.body, [
        ['*"Help me write a letter explaining our payment-plan options."*', '*"Help me write a letter explaining our options for an overdue water bill."*'],
        ['A letter about payment plans needs the options and the right tone. It doesn\'t need the client\'s name, date of birth, account number or health.', 'A letter about an overdue bill needs the options and the right tone. It doesn\'t need the resident\'s name, date of birth, account number, benefits or health.'],
        ['"a long-standing member who has missed two payments after a difficult few months"', '"a household that has missed two water bill payments after a difficult few months"'],
        ['a reply about this client\'s own case, an answer to this patient\'s own question', 'a reply about this resident\'s own case, an answer about this applicant\'s own application'],
      ]),
    },
    'count-who-fits': countWhoFits,
    'check-the-ai': checkTheAi,
    'ask-for-less': askForLess,
    ticket,
    'build-it': { ...buildStep, body: buildBody, downloads: WHAT_GOES_WHERE_DOWNLOADS },
  },
}));
