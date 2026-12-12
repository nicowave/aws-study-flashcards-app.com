// Tutorial 3 of Working with AI: Data Edition: the core lesson
// (../../working-with-ai/tutorials/03-ask-for-useful-work.js) with its examples swapped for
// data-work ones through editionOf (src/shared/edition.js). Never edit the core file for the
// edition: swap a step here by its core id instead.
//
// Swapped: the six-parts example is a reporting team's new data request form instead of a sales
// team's expense form; the vague request and its generic answer (check-the-ai) and both write steps
// built on it (write-the-request, write-a-follow-up) follow a made-up university's survey office
// telling department heads when a student survey closes and when results come, instead of the
// core's pantry; one quiz explanation and the iterate step's one-line example follow the
// department heads too; the ticket is a made-up community health program's monitoring and
// evaluation officer summarizing quarterly monitoring notes for a funder's review instead of a
// clinic's board summary; build-it points to Tutorial 7 and its template names this edition. The
// other read steps and the flashcards are sector-neutral and stay.
//
// No new outside facts: the swapped read step keeps the core's sources for the very same advice.
// Every organization, person and figure here is made up and labelled so; the AI answers were
// written in advance for this lesson. Every figure the swapped steps quote is in FACTS. The
// small-group rule is the made-up survey office's and program's own rule, not a description of a
// real one, and the lesson gives no statistical or privacy-law advice.
import core from '../../working-with-ai/tutorials/03-ask-for-useful-work';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`03-ask-for-useful-work data edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The made-up survey office's notice, used by the check-the-AI step and both write steps.
// March 20, 2026 is a Friday; April 13, 2026 is a Monday.
const UNIVERSITY = 'Pendlecombe University';
const CLOSES = 'Friday, March 20';
const RESULTS = 'Monday, April 13';
const VAGUE = 'Write an email about the student survey.';
// The ticket's made-up program and its officer
const PROGRAM = 'Glenwhistle Community Health Program';
const OFFICER = 'Evadne';

export const FACTS = {
  smallGroupMin: 10, // results are shown only for groups of at least this many people (made up)
  householdsNotes: 241, // households visited, in the monitoring notes (made up)
  householdsAi: 214, // the AI summary's figure, two digits swapped
  smallVillage: 3, // participants from one village in the notes: too few to report alone
};
const F = FACTS;

const sixParts = {
  ...coreStep('six-parts'),
  body: swapText(coreStep('six-parts').body, [
    ['Here is the difference, at a made-up company:', 'Here is the difference, on a made-up company\'s reporting team:'],
    ['> *Vague:* "Write something about the new expense form."', '> *Vague:* "Write something about the new data request form."'],
    ['"**Draft** a short message to the sales team (**audience**: they file expenses monthly and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the intranet under Finance; receipts are now uploaded as photos.', '"**Draft** a short message to the regional managers (**audience**: they ask the reporting team for figures every month and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the intranet under Reporting; each request now names the question the figures will answer.'],
  ]),
};

const iterate = {
  ...coreStep('iterate'),
  body: swapText(coreStep('iterate').body, [
    ['"The volunteers read this on their phones."', '"Many department heads read this on their phones between meetings."'],
  ]),
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 1 ? q : {
    ...q,
    explain: swapText(q.explain, [
      ['"Volunteers who have worked Saturdays for years" gets a different email from "new volunteers".', '"Department heads who have read this survey\'s results for years" gets a different email from "a head who joined this term".'],
    ]),
  })),
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a vague request, a generic answer',
  minutes: 7,
  body: `**What you know, and the AI tool doesn't:** ${UNIVERSITY}'s survey office runs a student survey every spring. This year it closes on **${CLOSES}**, and each department head gets their department's results on **${RESULTS}**. Results are only shown for groups of **${F.smallGroupMin} or more students**, so nobody's answers can be picked out. A **small group** is a group of people so few that a figure about them could point to one person. The email is for **the department heads**.

${MADE_UP}`,
  task: `An analyst in the survey office typed only this into an AI tool: *"${VAGUE}"* Here is the answer they got, **written in advance for this lesson**. Compare it with what you know. **Four lines are wrong.** Mark them and choose why each one is wrong.`,
  reasons: ['Makes up a detail it was never given', 'Written for the wrong reader', 'Filler: says nothing the reader can act on'],
  lines: [
    { text: 'Dear students,', wrong: true, reason: 1, explain: 'The email is for the department heads, not the students who answered the survey. The request never said who would read it, so the tool guessed the most typical reader of a survey email.' },
    { text: 'We\'re writing to let you know about this year\'s student survey.' },
    { text: 'The survey closes on Friday, March 27, and results will be ready on April 1.', wrong: true, reason: 0, explain: `The request gave no dates, so the tool made them up, and they are wrong: the survey closes on ${CLOSES}, and results go out on ${RESULTS}. A made-up date in the right format is easy to miss.` },
    { text: 'These insights reflect our ongoing commitment to data-driven excellence.', wrong: true, reason: 2, explain: 'This sentence could be in any email from any organization. It tells the department heads nothing, and it takes the place of what they need: when the survey closes and when their results arrive.' },
    { text: 'To help you follow up, each department will also receive every student\'s individual answers, with their names.', wrong: true, reason: 0, explain: `Nobody said that, and it is the opposite of the rule: results are only shown for groups of ${F.smallGroupMin} or more students. The tool added a typical-sounding offer. Sent out as it is, it would promise something the survey office has ruled out, and who may see individual answers is decided by the survey office and the data's owner, not by a draft.` },
    { text: 'If you have any questions, just reply to this email.' },
    { text: 'Thank you for your support.' },
  ],
  success: 'None of these mistakes is the tool being careless: it filled every gap the request left, with whatever was most typical. The fix is not a cleverer tool but a fuller request. Next, write the one that leaves no gaps.',
};

const writeTheRequest = {
  id: 'write-the-request',
  kind: 'rewrite',
  title: 'Write it: the request that leaves no gaps',
  minutes: 8,
  body: `Rewrite the analyst's request so the AI tool has everything it needs, and nothing to guess.

${MADE_UP}`,
  target: 'en',
  source: VAGUE,
  task: `The facts:
- the email is for **the department heads** at ${UNIVERSITY};
- the student survey closes on **${CLOSES}**;
- each head gets their department's results on **${RESULTS}**;
- results are only shown for groups of **${F.smallGroupMin} or more students**.

Write a request that has the **task**, the **audience**, these **facts**, a **format** (for example a length and a subject line) and a **limit** (add nothing you weren't given; ask if something is missing).`,
  minWords: 30,
  mustUse: [
    { any: ['write*', 'draft*', 'compose*', 'prepare*', 'creat*', 'put together'], label: 'the task (draft an email)' },
    { any: ['head*', 'department*', 'chair*', 'dean*'], label: 'who reads it (the department heads)' },
    { any: ['march 20*', 'mar 20*', 'mar. 20*', '20 march', '20 mar', '20th march', '20th of march', 'march twentieth', 'friday the 20th', '3/20', '20/3'], label: 'when the survey closes' },
    { any: ['april 13*', 'apr 13*', 'apr. 13*', '13 april', '13 apr', '13th april', '13th of april', 'april thirteenth', 'monday the 13th', '4/13', '13/4'], label: 'when results arrive' },
    { any: ['10 or more', 'ten or more', 'at least 10', 'at least ten', 'fewer than 10', 'fewer than ten', 'less than 10', 'less than ten', 'under 10', 'under ten', 'groups of 10', 'groups of ten', 'smaller than 10', 'smaller than ten', 'below 10', 'below ten', '10 students or more', 'ten students or more', '10 people or more', 'ten people or more', '10+', 'small group*', 'minimum of 10', 'minimum of ten'], label: 'the small-group rule' },
    { any: ['short*', 'brief*', 'words', 'sentences', 'paragraph*', 'bullet*', 'subject', 'concise', 'list', 'one page', 'length', 'friendly', 'warm*', 'plain*', 'casual', 'tone'], label: 'the format (length, layout or tone)' },
    { any: ['don\'t add', 'do not add', 'don\'t invent', 'do not invent', 'don\'t make up', 'do not make up', 'don\'t guess', 'do not guess', 'don\'t include', 'do not include', 'without adding', 'no extra', 'stick to', 'nothing else', 'only these', 'only the facts', 'only this', 'use only', 'only use', 'no other', 'nothing more', 'ask me', 'check with me', 'if anything is missing', 'if something is missing', 'if unsure', 'if you\'re not sure', 'if you are not sure'], label: 'a limit (add nothing you weren\'t given)' },
  ],
  model: `Draft a short email to the department heads at ${UNIVERSITY}. The student survey closes on ${CLOSES}, and each head gets their department's results on ${RESULTS}. Results are only shown for groups of ${F.smallGroupMin} or more students. Keep it friendly, under 120 words, with a clear subject line. Use only these facts and don't add any others; if something is missing, ask me.`,
};

const coreFollowUp = coreStep('write-a-follow-up');
const writeAFollowUp = {
  ...coreFollowUp,
  body: swapText(coreFollowUp.body, [
    ['The new draft has the right date, times and reader', 'The new draft has the right dates, rule and reader'],
    ['(*"We hereby wish to inform all volunteers..."*), and the date and the arrival time are buried in the third paragraph. The volunteers read these emails on their phones.', '(*"We hereby wish to inform all department heads..."*), and the two dates are buried in the third paragraph. Many department heads read these emails on their phones between meetings.'],
  ]),
  task: swapText(coreFollowUp.task, [
    ['where the date and arrival time go', 'where the two dates go'],
  ]),
  mustUse: coreFollowUp.mustUse.map((m) => (m.label === 'where the date and time go' ? { ...m, label: 'where the dates go' } : m)),
  model: swapText(coreFollowUp.model, [
    ['since volunteers read it on their phones. Put the date and the 9:30 arrival time as two bullet points at the top.', `since many heads read it on their phones. Put the closing date, ${CLOSES}, and the results date, ${RESULTS}, as two bullet points at the top.`],
  ]),
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the quarterly monitoring summary',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

**Monitoring and evaluation (M&E)** is keeping track of what a program does and checking whether it works. A **funder** is the organization that pays for the program, and it reviews a summary every quarter (every three months).

${MADE_UP}`,
  ticket: `**From:** ${OFFICER}, M&E officer at ${PROGRAM} (a made-up program of home visits to families)\n\n"Can you use the AI tool to turn this quarter's monitoring notes into a one-page summary for the funder's review? It meets Thursday. Our AI rules say: approved tool only, no participants' names, and no figure about a group of fewer than ${F.smallGroupMin} people."`,
  start: 'first-ask',
  nodes: {
    'first-ask': {
      text: `You have the monitoring notes: four pages about home visits, a waiting list for referrals and a new visit form. They also name two participants, in a complaint, and give a figure for one village with only ${F.smallVillage} participants. What do you put in the tool first?`,
      choices: [
        { label: 'The notes as they are, with "Summarize this."', explain: `Two problems. The notes name participants, and a figure for ${F.smallVillage} people could point to them; the program's AI rules forbid both. And "Summarize this" has no audience, length or focus, so you would get a generic summary.` },
        { label: 'The notes with the names taken out and that village counted with its district, and a full request: a one-page summary for the funder, the three topics, plain words, only facts from the notes', to: 'draft', explain: 'Follow the program\'s rules first, then give the tool the task, audience, format and limits.' },
        { label: 'Nothing: ask the tool to write a typical quarterly summary for a health program', explain: 'Without the notes, the tool can only invent a plausible summary. The facts have to come from your notes.' },
      ],
    },
    draft: {
      text: 'The draft reads well and covers the three topics. But it is two pages long, and it ends with a recommendation to expand the program to two new villages, which nobody said in the notes. What next?',
      choices: [
        { label: 'Start a new chat and send the same request again', explain: 'A new chat throws away what already works, and could bring back a different mistake. A follow-up is faster.' },
        { label: 'Follow up: keep the three topics, cut it to one page, and remove anything that isn\'t in the notes', to: 'check', explain: 'Say what to keep and what to change, including the limit it broke.' },
        { label: 'Ask it to make the summary more convincing for the funder', to: 'too-far' },
      ],
    },
    'too-far': {
      text: 'The new version is more convincing because it now has figures: "visits rose by half" and "most families are healthier". Neither is in the notes. "More convincing" invited the tool to add claims of its own, and a funder would read them as results. Start the ticket again and ask for something you can check.',
      end: 'retry',
    },
    check: {
      text: `The one-page version looks right. You read it against the notes, line by line. It says ${F.householdsAi} households were visited this quarter; the notes say ${F.householdsNotes}. What do you do?`,
      choices: [
        { label: 'Ask the tool which figure is right', explain: 'The notes are the source, not the tool. It can only guess again.' },
        { label: `Correct it to ${F.householdsNotes} from the notes, then send the summary to ${OFFICER} to review before the funder sees it`, to: 'done', explain: 'Fix the claim from the source, and let the person who asked review it.' },
      ],
    },
    done: {
      text: `${OFFICER} reviews the summary and sends it to the funder on Wednesday. It fits on one page, uses only figures from the notes, names nobody and reports no group under ${F.smallGroupMin} people. What the program does next stays with the people who run it and the funder. **What made it work:** a full request from the start, a follow-up instead of a restart, a line-by-line check against the source, and a person who decided before anything went out.`,
      end: true,
    },
  },
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['It is good evidence for the use case you build in Tutorial 6', 'It is good evidence for the use case you build in Tutorial 7'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 3)', '(Working with AI: Data Edition, Tutorial 3)'],
      ['e.g. "volunteers who have worked Saturdays for years"', 'e.g. "department heads who have read this survey\'s results for years"'],
    ]),
  })),
};

export default editionOf(core, {
  replace: {
    'six-parts': sixParts,
    iterate,
    quiz,
    'check-the-ai': checkTheAi,
    'write-the-request': writeTheRequest,
    'write-a-follow-up': writeAFollowUp,
    ticket,
    'build-it': buildIt,
  },
});
