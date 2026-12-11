// Tutorial 3 of Working with AI: Tech Edition: the core lesson
// (../../working-with-ai/tutorials/03-ask-for-useful-work.js) with its examples swapped for tech
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped: the six-parts example is a support team's new bug report form instead of a sales team's
// expense form; the vague request and its generic answer (check-the-ai) and both write steps built
// on it (write-the-request, write-a-follow-up) follow a made-up software company's customer success
// team announcing planned maintenance to its customers' account admins instead of the core's
// pantry; one quiz explanation and the iterate step's one-line example follow the admins too; the
// ticket is a made-up software company's QA team summarizing its test notes for a release review
// instead of a clinic's board summary; build-it points to Tutorial 7 and its template names this
// edition. The other read steps and the flashcards are sector-neutral and stay.
//
// No new outside facts: the swapped read step keeps the core's sources for the very same advice.
// Every organization, person and detail here is made up and labelled so; the AI answers were
// written in advance for this lesson. No figures are computed here, so there are no FACTS.
import core from '../../working-with-ai/tutorials/03-ask-for-useful-work';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`03-ask-for-useful-work tech edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The made-up software company's maintenance notice, used by the check-the-AI step and both
// write steps. June 14, 2026 is a Sunday.
const COMPANY = 'Harrowdene Systems';
const DATE = 'Sunday, June 14';
const FROM_TIME = '2:00 a.m.';
const TO_TIME = '4:00 a.m.';
const VAGUE = 'Write an email about the planned maintenance.';
const QA_ORG = 'Orrinwick Software';
const MANAGER = 'Thaddeus';

const sixParts = {
  ...coreStep('six-parts'),
  body: swapText(coreStep('six-parts').body, [
    ['Here is the difference, at a made-up company:', 'Here is the difference, at a made-up software company:'],
    ['> *Vague:* "Write something about the new expense form."', '> *Vague:* "Write something about the new bug report form."'],
    ['"**Draft** a short message to the sales team (**audience**: they file expenses monthly and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the intranet under Finance; receipts are now uploaded as photos.', '"**Draft** a short message to the support team (**audience**: they report bugs, faults in the software, to the engineers every week and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the team wiki under Engineering; customer details must now be blurred out of screenshots.'],
  ]),
};

const iterate = {
  ...coreStep('iterate'),
  body: swapText(coreStep('iterate').body, [
    ['"The volunteers read this on their phones."', '"Many of the account admins read this on their phones."'],
  ]),
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 1 ? q : {
    ...q,
    explain: swapText(q.explain, [
      ['"Volunteers who have worked Saturdays for years" gets a different email from "new volunteers".', '"Admins who have used the product for years" gets a different email from "admins who signed up last week".'],
    ]),
  })),
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a vague request, a generic answer',
  minutes: 7,
  body: `**What you know, and the AI tool doesn't:** ${COMPANY} sells an online scheduling app to other businesses. **Planned maintenance** is work on the app's systems that is booked in advance; while it runs, the app is switched off. It is on **${DATE}, from ${FROM_TIME} to ${TO_TIME} Eastern time**. Customers' data is not affected, and they don't need to do anything. The email is for **the account admins**: the person at each customer business who manages the app for their colleagues.

${MADE_UP}`,
  task: `A customer success manager typed only this into an AI tool: *"${VAGUE}"* Here is the answer they got, **written in advance for this lesson**. Compare it with what you know. **Four lines are wrong.** Mark them and choose why each one is wrong.`,
  reasons: ['Makes up a detail it was never given', 'Written for the wrong reader', 'Filler: says nothing the reader can act on'],
  lines: [
    { text: 'Hi team,', wrong: true, reason: 1, explain: 'The email is for the account admins at customer businesses, not the company\'s own staff. The request never said who would read it, so the tool guessed the most typical reader of a work email.' },
    { text: 'We\'re writing to let you know about some planned maintenance on the app.' },
    { text: 'It will take place on Saturday, June 20, from 10:00 p.m. to midnight.', wrong: true, reason: 0, explain: `The request gave no date and no time, so the tool made them up, and they are wrong: the maintenance is on ${DATE}, from ${FROM_TIME} to ${TO_TIME} Eastern time. A made-up date in the right format is easy to miss.` },
    { text: 'This update reflects our ongoing commitment to innovation and reliability.', wrong: true, reason: 2, explain: 'This sentence could be in any email from any company. It tells the admins nothing, and it takes the place of what they need: when the app will be off and whether they must do anything.' },
    { text: 'For security reasons, all users must reset their passwords after the maintenance.', wrong: true, reason: 0, explain: 'Nobody said anything about passwords, and customers don\'t need to do anything. The tool added a typical-sounding security rule. Sent out as it is, it would alarm every customer and flood the support team, and security rules are set by the security team, not by a draft.' },
    { text: 'If you have any questions, just reply to this email.' },
    { text: 'Thank you for your patience.' },
  ],
  success: 'None of these mistakes is the tool being careless: it filled every gap the request left, with whatever was most typical. The fix is not a cleverer tool but a fuller request. Next, write the one that leaves no gaps.',
};

const writeTheRequest = {
  id: 'write-the-request',
  kind: 'rewrite',
  title: 'Write it: the request that leaves no gaps',
  minutes: 8,
  body: `Rewrite the customer success manager's request so the AI tool has everything it needs, and nothing to guess.

${MADE_UP}`,
  target: 'en',
  source: VAGUE,
  task: `The facts:
- the email is for **the account admins** at ${COMPANY}'s customers;
- planned maintenance is on **${DATE}**, from **${FROM_TIME} to ${TO_TIME} Eastern time**, and the app is off during it;
- customers' data is not affected, and they don't need to do anything.

Write a request that has the **task**, the **audience**, these **facts**, a **format** (for example a length and a subject line) and a **limit** (add nothing you weren't given; ask if something is missing).`,
  minWords: 30,
  mustUse: [
    { any: ['write*', 'draft*', 'compose*', 'prepare*', 'creat*', 'put together'], label: 'the task (draft an email)' },
    { any: ['admin*', 'administrator*', 'customer*', 'client*', 'account owner*'], label: 'who reads it (the account admins)' },
    { any: ['june 14*', '14 june', '14th june', '14th of june', 'june fourteenth', 'sunday the 14th'], label: 'the date' },
    { any: ['2:00*', '2.00', '2 am', '2am', '2 a.m*', 'two am', 'two a.m*', '02:00'], label: 'when the maintenance starts' },
    { any: ['4:00*', '4.00', '4 am', '4am', '4 a.m*', 'four am', 'four a.m*', '04:00'], label: 'when it ends' },
    { any: ['short*', 'brief*', 'words', 'sentences', 'paragraph*', 'bullet*', 'subject', 'concise', 'list', 'one page', 'length', 'friendly', 'warm*', 'plain*', 'casual', 'tone'], label: 'the format (length, layout or tone)' },
    { any: ['don\'t add', 'do not add', 'don\'t invent', 'do not invent', 'don\'t make up', 'do not make up', 'don\'t guess', 'do not guess', 'don\'t include', 'do not include', 'without adding', 'no extra', 'stick to', 'nothing else', 'only these', 'only the facts', 'only this', 'use only', 'only use', 'no other', 'nothing more', 'ask me', 'check with me', 'if anything is missing', 'if something is missing', 'if unsure', 'if you\'re not sure', 'if you are not sure'], label: 'a limit (add nothing you weren\'t given)' },
  ],
  model: `Draft a short email to the account admins at ${COMPANY}'s customers. Planned maintenance is on ${DATE}, from ${FROM_TIME} to ${TO_TIME} Eastern time, and the app is off during it. Their data is not affected, and they don't need to do anything. Keep it friendly, under 120 words, with a clear subject line. Use only these facts and don't add any others; if something is missing, ask me.`,
};

const coreFollowUp = coreStep('write-a-follow-up');
const writeAFollowUp = {
  ...coreFollowUp,
  body: swapText(coreFollowUp.body, [
    ['(*"We hereby wish to inform all volunteers..."*), and the date and the arrival time are buried in the third paragraph. The volunteers read these emails on their phones.', '(*"We hereby wish to inform all valued administrators..."*), and the date and the maintenance window are buried in the third paragraph. Many admins read these emails on their phones.'],
  ]),
  task: swapText(coreFollowUp.task, [
    ['where the date and arrival time go', 'where the date and the maintenance window go'],
  ]),
  model: swapText(coreFollowUp.model, [
    ['since volunteers read it on their phones. Put the date and the 9:30 arrival time as two bullet points at the top.', `since many admins read it on their phones. Put the date and the ${FROM_TIME} to ${TO_TIME} window as two bullet points at the top.`],
  ]),
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the release review summary',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **release review** is the meeting where leaders decide whether a new version of the software is ready to go out. A **log** is the record a program writes as it runs. An **API key** is a secret code that lets one program use another's services, so it works like a password.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, QA lead at ${QA_ORG} (a made-up software company)\n\n"Can you use the AI tool to turn last week's test notes into a one-page summary for the release review? It meets Thursday. Our AI rules say: approved tool only, no customer details, and no keys, passwords or tokens in it."`,
  start: 'first-ask',
  nodes: {
    'first-ask': {
      text: 'You have the test notes: four pages about open bugs, a slow sign-in page and test coverage. They also include two customers\' email addresses from a bug report, and a pasted log with an API key in it. What do you put in the tool first?',
      choices: [
        { label: 'The notes as they are, with "Summarize this."', explain: 'Two problems. The notes hold customer details and a key, which the company\'s AI rules forbid. And "Summarize this" has no audience, length or focus, so you would get a generic summary.' },
        { label: 'The notes with the customer details, the log and the key taken out, and a full request: a one-page summary for the release review, the three topics, plain words, only facts from the notes', to: 'draft', explain: 'Follow the company\'s rules first, then give the tool the task, audience, format and limits.' },
        { label: 'Nothing: ask the tool to write a typical release review summary for a QA team', explain: 'Without the notes, the tool can only invent a plausible summary. The facts have to come from your notes.' },
      ],
    },
    draft: {
      text: 'The draft reads well and covers the three topics. But it is two pages long, and it ends with a recommendation to delay the release by two weeks, which nobody said in the notes. What next?',
      choices: [
        { label: 'Start a new chat and send the same request again', explain: 'A new chat throws away what already works, and could bring back a different mistake. A follow-up is faster.' },
        { label: 'Follow up: keep the three topics, cut it to one page, and remove anything that isn\'t in the notes', to: 'check', explain: 'Say what to keep and what to change, including the limit it broke.' },
        { label: 'Ask it to make the summary more convincing for the release review', to: 'too-far' },
      ],
    },
    'too-far': {
      text: 'The new version is more convincing because it now has figures: "crash reports fell by half" and "the tests run twice as fast". Neither figure is in the notes. "More convincing" invited the tool to add claims of its own. Start the ticket again and ask for something you can check.',
      end: 'retry',
    },
    check: {
      text: 'The one-page version looks right. You read it against the notes, line by line. It says 12 bugs are still open; the notes say 21. What do you do?',
      choices: [
        { label: 'Ask the tool which figure is right', explain: 'The notes are the source, not the tool. It can only guess again.' },
        { label: `Correct it to 21 from the notes, then send the summary to ${MANAGER} to review before the release review sees it`, to: 'done', explain: 'Fix the claim from the source, and let the person who asked review it.' },
      ],
    },
    done: {
      text: `${MANAGER} reviews the summary and sends it to the release review on Wednesday. It fits on one page, uses only facts from the notes, and has no customer details, logs or keys. Whether the release goes ahead stays with the people in the meeting. **What made it work:** a full request from the start, a follow-up instead of a restart, a line-by-line check against the source, and a person who decided before anything went out.`,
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
      ['(Working with AI to Level Up Your Career, Tutorial 3)', '(Working with AI: Tech Edition, Tutorial 3)'],
      ['e.g. "volunteers who have worked Saturdays for years"', 'e.g. "admins who have used the product for years"'],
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
