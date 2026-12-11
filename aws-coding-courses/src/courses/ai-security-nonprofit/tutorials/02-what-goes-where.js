// Tutorial 2 of AI Security: Nonprofit Edition: the core lesson
// (../../ai-security/tutorials/02-what-goes-where.js) with its examples swapped for nonprofit and
// development ones through editionOf (src/shared/edition.js). Never edit the core file for the
// edition: swap a step here by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - names-are-not-enough: the same read step, with its "nameless" note moved to a community
//   meals program's delivery driver (the note the count step counts).
// - only-what-is-needed: the same read step, with its one-sentence task and its "describe
//   instead of pasting" example moved to a youth music project's fee letter (the rewrite step).
// - count-who-fits: the same four counts, on a made-up meals program's volunteer list.
// - check-the-ai: a refugee and migrant support center's "anonymized" note about a volunteer
//   interpreter, with the same four planted mistakes (a role, place and language that point to
//   one person; a health detail; a date, a name and an extension; "fully anonymous").
// - ask-for-less: a request about a child's fee, rewritten to share only what is needed.
// - ticket: a river trust's volunteer survey, where a group of two would be a person.
// - build-it: the same steps and the same two downloads (file names kept), with a made-up food
//   bank's practice note and a what-goes-where sheet that lists the people a nonprofit holds
//   details about (people served, donors, volunteers); both point to Tutorial 6, the edition's
//   show-it piece. The "Learn more" note is the core's, unchanged.
// Kept from the core: the read steps where-it-goes and settings, the quiz and the flashcards
// (sector-neutral).
//
// Outside facts: none new. The swapped read steps keep the core's sources (OWASP LLM02 and NIST
// IR 8053) for the very same facts; the examples around them are made up and labelled. The
// practice AI answer was written in advance for this lesson; no live AI runs on the site.
import core from '../../ai-security/tutorials/02-what-goes-where';
import { editionOf } from '../../../shared/edition';
import { orgWorded } from '../orgWording';

const MADE_UP = '*The organization, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`02-what-goes-where edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
// The core Build it step's closing note, kept word for word
const learnMoreOf = (step) => step.body.slice(step.body.indexOf('**Learn more.**'));

// The made-up volunteer list behind the answer step: who does "a delivery driver on our
// Northfield route who joined in May" fit?
const PROGRAM = 'Ambrey Lane Meals';
const ROSTER = [
  ['Northfield', 'Driver', 'May'], ['Northfield', 'Driver', 'February'], ['Northfield', 'Driver', 'September'],
  ['Northfield', 'Packer', 'May'], ['Northfield', 'Route coordinator', 'March'],
  ['Brookside', 'Driver', 'May'], ['Brookside', 'Driver', 'January'], ['Brookside', 'Driver', 'July'],
  ['Brookside', 'Packer', 'April'], ['Brookside', 'Route coordinator', 'May'],
  ['Hillcrest', 'Driver', 'June'], ['Hillcrest', 'Driver', 'May'], ['Hillcrest', 'Packer', 'May'],
  ['Hillcrest', 'Packer', 'January'], ['Hillcrest', 'Route coordinator', 'October'],
  ['Old Town', 'Driver', 'March'], ['Old Town', 'Driver', 'November'], ['Old Town', 'Packer', 'August'],
  ['Old Town', 'Packer', 'December'], ['Old Town', 'Route coordinator', 'June'],
].map(([route, role, joined]) => ({ route, role, joined }));

const fits = (test) => ROSTER.filter(test).length;
const ROLE = 'Driver';
const ROUTE = 'Northfield';
const MONTH = 'May';

// The made-up youth music project's two fee options (rewrite step)
const INSTALLMENTS = 3;

// The made-up survey rule in the ticket: no result for a group smaller than this
const MIN_GROUP = 5;

// Every figure the swapped steps quote
export const FACTS = {
  rosterSize: ROSTER.length,
  sameRole: fits((r) => r.role === ROLE),
  sameRoleAndRoute: fits((r) => r.role === ROLE && r.route === ROUTE),
  allThree: fits((r) => r.role === ROLE && r.route === ROUTE && r.joined === MONTH),
  joinedInMonth: fits((r) => r.joined === MONTH),
  installments: INSTALLMENTS,
  minGroup: MIN_GROUP,
};

const ROSTER_TABLE = `| Route | Role | Joined in |
|---|---|---|
${ROSTER.map((r) => `| ${r.route} | ${r.role} | ${r.joined} |`).join('\n')}`;

// The practice note for the Build it step: made up, with planted identifiers to take out
const PRACTICE_NOTE = `PRACTICE NOTE (MADE UP FOR AI SECURITY: NONPROFIT EDITION, TUTORIAL 2)
Everything below is invented: the organization, the people and every detail.
Use it to practice redacting by hand. Do not add anything real to it.

Wickstead Food Bank - support note
File: 2026-11-achterberg-rosamund-energy-bill.docx
Written by: Marek Ostby, volunteer support worker, Thursday, November 19

Rosamund Achterberg (date of birth March 14, 1984, 6 Copse Lane, Wickstead,
cell 555-0162, client number WFB-22814) came in about a letter from her
energy supplier saying her bill is overdue. She is the only Amharic-speaking
parent at Thorne Elementary's after-school club, and she works early mornings
cleaning at the recreation center on Mill Street.

She has been behind on her energy bills since her hours were cut in August,
and she is being treated for a back injury. Her brother, Anselm Achterberg,
helps with the children when he can. The supplier says the account will go
to a collection agency if nothing is paid by January 15.

She asked for help with a letter to the supplier asking for more time and
offering a payment plan. Next appointment: Thursday, November 26, 10 a.m.

--
Marek Ostby | Volunteer support worker | Food bank line 555-0129

THE TASK: "Help me draft a polite letter to an energy supplier asking for
more time and offering a payment plan for an overdue bill."
`;

// The show-it piece of this tutorial, used again in Tutorial 6's team AI rules sheet
const WHAT_GOES_WHERE = `WHAT GOES WHERE
(AI Security: Nonprofit Edition, Tutorial 2. Fill this in from your
organization's rules, not from this course. Keep it with your checklist
from Start here: you will use both in Tutorial 6.)

Date I filled this in: ____________

1. THE AI TOOLS I MAY USE FOR THIS WORK
   Approved tool(s): ______________________________________________
   Signed in with: my work or volunteer account / other: ___________
   Who controls its settings (history, training, memory, sharing,
   connections): me / my organization / I don't know yet

2. WHAT MAY GO WHERE (my organization's words where possible)
   Kind of information                         May it go in? Which tool? Conditions?
   Public information ........................ ____________________________
   Internal (plans, schedules, how-tos) ...... ____________________________
   Confidential (grant agreements, budgets,
     partner reports, complaints) ............ ____________________________
   Personal details of the people we serve
     (clients, families, participants) ....... ____________________________
   Personal details of donors and supporters
     (names, contact details, gifts) ......... ____________________________
   Personal details of volunteers and staff
     (applications, checks, health) .......... ____________________________
   Information my organization's policy lists
     as regulated ............................ ____________________________
   Passwords, sign-in codes and keys ......... Never, in any AI tool.

3. BEFORE I PASTE (every time)
   [ ] I can say the task in one sentence.
   [ ] Everything I am about to paste is needed for that task.
   [ ] Direct identifiers are out: names, addresses, email addresses,
       phone numbers, client, case, donor or file numbers.
   [ ] Indirect identifiers are checked: role, site, route, date, age,
       language, family details. Could someone who knows the people
       we serve, or the volunteers, tell who it is?
   [ ] Small groups are merged into bigger ones.
   [ ] Hidden parts are checked: hidden columns and sheets, comments,
       tracked changes, speaker notes, file name and properties, earlier
       emails in the thread, signatures, screenshots.
   [ ] Placeholders like [name] are used, and the key stays out of the tool.
   [ ] I redacted it myself, in my own copy, and read it once more.
   [ ] If it can't be made safe, it doesn't go in: I use the process my
       organization approved for it, or ask: ______________________

4. QUESTIONS FOR THE PERSON WHO OWNS OUR AI RULES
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
  body: `A coordinator at ${PROGRAM}, a made-up community meals program, wants to paste this note into an AI tool, to help word a reply: *"A delivery driver on our ${ROUTE} route who joined in ${MONTH} has raised a complaint about her route coordinator."* There is no name in it. Here is the whole volunteer list, ${FACTS.rosterSize} people.

${MADE_UP}

${ROSTER_TABLE}`,
  questions: [
    {
      q: `If the note said only "a volunteer who joined in ${MONTH}", how many people could it be about?`,
      answer: FACTS.joinedInMonth,
      unit: 'people',
      hint: `Count every row that says ${MONTH}, whatever the route or role.`,
      explain: `${FACTS.joinedInMonth}. On its own, the month fits many people. That is what makes it an indirect identifier: harmless alone, telling in company.`,
    },
    {
      q: 'How many drivers are there, on any route?',
      answer: FACTS.sameRole,
      unit: 'people',
      explain: `${FACTS.sameRole}. The role alone still fits many people.`,
    },
    {
      q: `How many drivers work the ${ROUTE} route?`,
      answer: FACTS.sameRoleAndRoute,
      unit: 'people',
      explain: `${FACTS.sameRoleAndRoute}. Two indirect identifiers together, and the crowd is already small.`,
    },
    {
      q: `How many drivers on the ${ROUTE} route joined in ${MONTH}?`,
      answer: FACTS.allThree,
      unit: 'people',
      explain: `${FACTS.allThree}. Three details that are harmless one by one point to one person together. Every volunteer on that route would know who complained. A safe version for the AI tool: "A volunteer has raised a complaint about their coordinator. Help me word a reply that thanks them and explains the next steps."`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: the "anonymized" note',
  minutes: 8,
  body: MADE_UP,
  task: 'Ottilie coordinates volunteers at Corrie Bank Welcome Center, a made-up support service for refugees and migrants. Its rules allow volunteer notes in the approved AI tool, and she asked it to **anonymize** a note about a volunteer\'s concern, so she can share it with the wider management group. Here is the tool\'s version, **written in advance for this lesson**. It looks careful, and **four lines are wrong**. Mark them and choose why each one is wrong.',
  reasons: ['Still points to one person', 'Shares a health detail the group doesn\'t need', 'Claims more than it can know'],
  lines: [
    { text: 'Summary for the management group (names removed):' },
    { text: 'A volunteer has raised a concern about how interpreting requests are shared out at the drop-in.' },
    { text: 'As the only Dari-speaking volunteer interpreter at the Tuesday drop-in, she has been asked to cover most new arrivals since the spring.', wrong: true, reason: 0, explain: 'No name, but "the only Dari-speaking volunteer interpreter at the Tuesday drop-in" is one person. A role, a day and a language are indirect identifiers, and here they add up to a name. "A volunteer interpreter" is enough for the management group.' },
    { text: 'She has also been giving fewer hours since she came back from sick leave in August.', wrong: true, reason: 1, explain: 'Health information is among the most sensitive kinds, and the management group doesn\'t need it to look at how requests are shared out. It also helps identify her. Leave it out.' },
    { text: 'The concern is that the load is uneven, and a review of how interpreting requests are assigned has been requested.' },
    { text: 'Raised in her check-in on October 9; a follow-up is booked with her and her coordinator, P. Ostrander, on extension 3107.', wrong: true, reason: 0, explain: 'The date of a check-in, the coordinator\'s name and an extension number together point straight to her. They are also details about a second person. The group needs the concern, not the calendar entry.' },
    { text: 'This text is now fully anonymous and safe to share with anyone or paste into any AI tool.', wrong: true, reason: 2, explain: 'The tool can\'t know who will read the text, what they already know, or what your organization allows in other tools. Whether a text identifies someone depends on the reader: here, every coordinator who knows the volunteers would know who it is.' },
    { text: 'Suggested next step: look at how interpreting requests are shared across all the volunteer interpreters.' },
  ],
  success: 'An AI tool can take out names. It can\'t know what the readers already know. That check, "could someone who knows these volunteers tell who it is?", is a person\'s job.',
};

const askForLess = {
  id: 'ask-for-less',
  kind: 'rewrite',
  title: 'Write it: a request that shares only what is needed',
  minutes: 8,
  body: `Joost works at Penmarrow Youth Music Project, a made-up after-school music program. He wants help with a letter to a family, and he is about to paste the request below into the approved AI tool. The letter only needs to explain the project's two fee options: **we waive this term's fee**, or **the family pays it in ${INSTALLMENTS} monthly installments**.

${MADE_UP}`,
  target: 'en',
  source: 'Here\'s everything on Noa Castellane so you have the full picture: age 11, date of birth February 3, 2015, goes to Greystock Elementary, lives with her parents Ilse and Corwin Castellane at 9 Fellgate Close, file PYM-4471. Her dad\'s job loss means they can\'t pay this term, and Noa has been seeing a counselor for anxiety. Call notes from the last three calls attached. Can you write them a letter about our fee options?',
  task: `Rewrite Joost's request so it shares only what the task needs. Your request should:
- say the **task** (draft a letter);
- use a **placeholder** for the name, such as [name], or say "the family";
- describe the situation in **general words** (finding the fee hard to pay), with no name, age, date of birth, school, address, file number, parents' names, job or health detail;
- include the **two fee options**;
- ask for a **tone** (for example kind and plain).`,
  minWords: 30,
  mustUse: [
    { any: ['write*', 'draft*', 'prepare*', 'compose*', 'creat*', 'put together'], label: 'the task (draft a letter)' },
    { any: ['[name]', '[name', '[parent', '[family', '[first name]', '[child', 'the family', 'a family', 'this family', 'the parent', 'a parent', 'the parents', 'placeholder*'], label: 'a placeholder for the name, or "the family"' },
    { any: ['struggl*', 'hard to pay', 'difficult to pay', 'can\'t pay', 'cannot pay', 'can\'t afford', 'cannot afford', 'unable to pay', 'trouble paying', 'tight', 'hard time', 'difficult time', 'difficult few months', 'money worries'], label: 'the situation, in general words (finding the fee hard to pay)' },
    { any: ['waiv*', 'no fee', 'free of charge', 'no charge', 'drop the fee', 'cancel the fee', 'fee-free'], label: 'the first option (waive this term\'s fee)' },
    { any: ['instal*', `${INSTALLMENTS} monthly`, 'three monthly', `${INSTALLMENTS} payments`, 'three payments', 'monthly payments', 'spread*'], label: `the second option (${INSTALLMENTS} monthly installments)` },
    { any: ['kind*', 'plain*', 'warm*', 'friendly', 'supportive', 'gentle', 'reassur*', 'simple', 'clear', 'empath*', 'calm*', 'respectful', 'compassion*', 'caring'], label: 'the tone' },
  ],
  avoid: [
    { any: ['noa', 'castellane'], why: 'Leave the child\'s name out: use [name] and fill it in yourself, outside the tool.' },
    { any: ['age 11', 'aged 11', '11-year', '11 year', 'eleven', '2015', 'february 3', '3 february', 'greystock', 'fellgate', 'pym-4471'], why: 'The age, date of birth, school, address and file number point to one child, and the letter doesn\'t need any of them.' },
    { any: ['ilse', 'corwin', 'her dad', 'her father', 'her mum', 'her mom', 'her mother'], why: 'Details about other people in the family have no place in this request.' },
    { any: ['job loss', 'lost his job', 'lost her job', 'lost their job', 'laid off', 'unemploy*'], why: 'Why the family can\'t pay is their private business, and the letter doesn\'t need it. "Finding this term\'s fee hard to pay" is enough.' },
    { any: ['anxiety', 'anxious', 'counselor', 'counsellor', 'counseling', 'therap*'], why: 'Health details are among the most sensitive kinds of information, all the more about a child, and a letter about fees doesn\'t need them.' },
    { any: ['notes attached', 'see attached', 'attached are', 'attached is', 'i have attached', 'i\'ve attached', 'attaching'], why: 'Don\'t attach the call notes: the letter doesn\'t need them, and they are full of private details.' },
  ],
  model: `Please draft a short, kind letter in plain English to the parent of a young student whose family is finding this term's fee hard to pay. Explain our two options: we can waive this term's fee, or they can pay it in ${INSTALLMENTS} monthly installments, and invite them to reply or call us to choose. Write [name] where the name goes; I will fill it in.`,
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: themes from the volunteer survey',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**From Yusra,** the volunteer manager at Ferncastle Rivers Trust (a made-up environmental charity): "The volunteer survey is in. Can you help me get themes out of the comments with our approved AI tool? I was going to upload the whole export." The trust's rules allow volunteer information in the approved tool for volunteer management, **only what the task needs**, and its survey rule says no result is shown for a group of fewer than ${MIN_GROUP} people.`,
  start: 'export',
  nodes: {
    export: {
      text: 'The export has one row per volunteer: name, site, day, role, three ratings and a comments box. What goes into the tool?',
      choices: [
        { label: 'All of it: the tool is approved, and more context gives better themes', explain: 'Approved doesn\'t mean everything goes in. The themes come from the comments; names, sites and days aren\'t needed for that, and the rules say only what the task needs.' },
        { label: 'All of it, with a request to ignore the name column', explain: 'The names would already be in the tool. Asking it to ignore them doesn\'t take them back out.' },
        { label: 'Only the comments, copied into a new file', to: 'read', explain: 'The task is themes from the comments, so the comments are all it needs. A new file also leaves the hidden columns and the file\'s details behind.' },
      ],
    },
    read: {
      text: 'Before pasting, Yusra reads the comments. Most are general. A few are not: "As the only weekend water-testing volunteer at Hobb\'s Weir, I never get the training dates in time", and one names a site lead. What now?',
      choices: [
        { label: 'Paste them as they are: the comments are what the survey is for', explain: '"The only weekend water-testing volunteer at Hobb\'s Weir" is one person, and a named site lead is a second. The tool doesn\'t need either to find a theme.' },
        { label: 'Delete every comment that mentions a person', explain: 'That throws away feedback volunteers trusted the survey with. Most of it can be kept, generalized.' },
        { label: 'Generalize those few by hand, for example [role], [site], [site lead], then read the whole file once more', to: 'report', explain: 'The point of each comment stays, and the details that identify people go. A second read catches what the first one missed.' },
      ],
    },
    report: {
      text: 'The approved tool finds five themes, and Yusra checks them against the comments. The director asks for the results "broken down by site and day" for all the site leads. The weekend group at Hobb\'s Weir has two people. What goes in the report?',
      choices: [
        { label: 'The breakdown as asked, with the weekend group\'s two comments quoted under it', to: 'exposed' },
        { label: `The themes, with every group under ${MIN_GROUP} people merged into "other sites and days", read by Yusra before it goes out`, to: 'done', explain: 'It follows the survey rule, and nobody can work out who said what.' },
      ],
    },
    exposed: {
      text: 'The Hobb\'s Weir site lead reads two comments from a group of two people and knows who wrote which. Next year, nobody in that group answers honestly, and one of them may quietly stop coming. A small group is a person. Start the ticket again and merge the small groups.',
      end: 'retry',
    },
    done: {
      text: 'The site leads get the themes, and nobody can tell who said what. **What made it work:** only the comments went in, the telling details were generalized by hand before pasting, a person checked the result, and the small groups were merged before anything was shared.',
      end: true,
    },
  },
};

const buildBody = `${swapText(buildStep.body.slice(0, buildStep.body.indexOf('**Learn more.**')), [
  ['such as [landlord] or [amount]', 'such as [supplier] or [amount]'],
  ['Tutorial 5 turns them into your team\'s one-page AI rules sheet.', 'Tutorial 6 turns them into your team\'s one-page AI rules sheet.'],
])}${learnMoreOf(buildStep)}`;

export default orgWorded(editionOf(core, {
  replace: {
    'names-are-not-enough': {
      ...namesStep,
      body: swapText(namesStep.body, [[
        'Take an ordinary note: *"A library assistant at our Eastmoor branch who started in March has raised a complaint about her manager."* No name. But how many library assistants work at Eastmoor, and how many of them started in March? Often just one. Everyone who works there knows who it is, and now so does her manager.',
        `Take an ordinary note: *"A delivery driver on our ${ROUTE} route who joined in ${MONTH} has raised a complaint about her route coordinator."* No name. But how many drivers work the ${ROUTE} route, and how many of them joined in ${MONTH}? Often just one. Every volunteer on that route knows who it is, and now so does her route coordinator.`,
      ]]),
    },
    'only-what-is-needed': {
      ...neededStep,
      body: swapText(neededStep.body, [
        ['*"Help me write a letter explaining our payment-plan options."*', '*"Help me write a letter explaining our fee options to a family."*'],
        ['A letter about payment plans needs the options and the right tone. It doesn\'t need the client\'s name, date of birth, account number or health.', 'A letter about fee options needs the options and the right tone. It doesn\'t need the child\'s name, age, school, the family\'s money troubles or anyone\'s health.'],
        ['"a long-standing member who has missed two payments after a difficult few months"', '"a family with a child in our program who is finding this term\'s fee hard to pay"'],
      ]),
    },
    'count-who-fits': countWhoFits,
    'check-the-ai': checkTheAi,
    'ask-for-less': askForLess,
    ticket,
    'build-it': { ...buildStep, body: buildBody, downloads: WHAT_GOES_WHERE_DOWNLOADS },
  },
}));
