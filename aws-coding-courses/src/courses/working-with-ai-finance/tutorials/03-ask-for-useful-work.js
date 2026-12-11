// Tutorial 3 of Working with AI: Finance Edition: the core lesson
// (../../working-with-ai/tutorials/03-ask-for-useful-work.js) with its examples swapped for finance
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped: the vague request and its generic answer (check-the-ai) and both write steps built on
// it (write-the-request, write-a-follow-up) follow a made-up freight company's payroll team moving
// the timesheet deadline instead of the core's pantry; one quiz explanation follows the
// timesheets, and so does the iterate step's one-line example; the ticket is a made-up insurer's claims back office summarizing a meeting for its
// leadership team instead of a clinic's board summary; build-it points to Tutorial 7 and its
// template names this edition. The six-parts example (a sales team's expense form) is already
// finance work and stays, with the other read steps and the flashcards.
//
// No new outside facts: no swapped step cites a source. Every organization, person and detail here
// is made up and labelled so; the AI answers were written in advance for this lesson. No figures
// are computed here, so there are no FACTS.
import core from '../../working-with-ai/tutorials/03-ask-for-useful-work';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`03-ask-for-useful-work finance edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The made-up freight company's change, used by the check-the-AI step and both write steps
const COMPANY = 'Wendlecote Freight';
const OLD_DEADLINE = '12:00 noon';
const NEW_DEADLINE = '10:00 a.m.';
const APPROVE_BY = '2:00 p.m.';
const FROM_DATE = 'Monday, March 9';
const VAGUE = 'Write an email about the new timesheet deadline.';
const INSURER = 'Morrowgate Insurance';
const MANAGER = 'Lysander';

const iterate = {
  ...coreStep('iterate'),
  body: swapText(coreStep('iterate').body, [
    ['"The volunteers read this on their phones."', '"Many of the drivers read this on their phones."'],
  ]),
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 1 ? q : {
    ...q,
    explain: swapText(q.explain, [
      ['"Volunteers who have worked Saturdays for years" gets a different email from "new volunteers".', '"Staff who have filled in timesheets the same way for years" gets a different email from "new hires".'],
    ]),
  })),
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a vague request, a generic answer',
  minutes: 7,
  body: `**What you know, and the AI tool doesn't:** ${COMPANY} is a regional trucking company, and its payroll team pays the drivers and warehouse staff by the hour. A **timesheet** is the record of the hours someone worked. From **${FROM_DATE}**, timesheets are due by **${NEW_DEADLINE} on Monday** instead of ${OLD_DEADLINE}, and managers approve them by **${APPROVE_BY}**. Payday does not change. The email is for **the hourly employees**.

${MADE_UP}`,
  task: `The company's payroll lead typed only this into an AI tool: *"${VAGUE}"* Here is the answer they got, **written in advance for this lesson**. Compare it with what you know. **Four lines are wrong.** Mark them and choose why each one is wrong.`,
  reasons: ['Makes up a detail it was never given', 'Written for the wrong reader', 'Filler: says nothing the reader can act on'],
  lines: [
    { text: 'Dear valued clients,', wrong: true, reason: 1, explain: 'The email is for the company\'s own hourly employees, not its customers. The request never said who would read it, so the tool guessed the most typical reader of a company email.' },
    { text: 'We\'re writing to let you know about a change to our timesheet process.' },
    { text: 'Starting Monday, April 6, timesheets will be due by 5:00 p.m. on Friday.', wrong: true, reason: 0, explain: `The request gave no date and no time, so the tool made them up, and they are wrong: the change starts ${FROM_DATE}, and timesheets are due by ${NEW_DEADLINE} on Monday. A made-up date in the right format is easy to miss.` },
    { text: 'This change reflects our ongoing commitment to excellence and efficiency.', wrong: true, reason: 2, explain: 'This sentence could be in any email from any company. It tells the employees nothing, and it takes the place of what they need: when their timesheet is due.' },
    { text: 'Please note that late timesheets will not be paid until the following month.', wrong: true, reason: 0, explain: 'Nobody said anything about late timesheets, and payday does not change. The tool added a typical-sounding rule about people\'s pay. Sent out as it is, it would worry everyone, and rules about pay are set by the people responsible for payroll, not by a draft.' },
    { text: 'If you have any questions, just reply to this email.' },
    { text: 'Thank you for your hard work.' },
  ],
  success: 'None of these mistakes is the tool being careless: it filled every gap the request left, with whatever was most typical. The fix is not a cleverer tool but a fuller request. Next, write the one that leaves no gaps.',
};

const writeTheRequest = {
  id: 'write-the-request',
  kind: 'rewrite',
  title: 'Write it: the request that leaves no gaps',
  minutes: 8,
  body: `Rewrite the payroll lead's request so the AI tool has everything it needs, and nothing to guess.

${MADE_UP}`,
  target: 'en',
  source: VAGUE,
  task: `The facts:
- the email is for **the hourly employees** of ${COMPANY};
- from **${FROM_DATE}**, timesheets are due by **${NEW_DEADLINE} on Monday** instead of ${OLD_DEADLINE};
- managers approve them by **${APPROVE_BY}**; payday does not change.

Write a request that has the **task**, the **audience**, these **facts**, a **format** (for example a length and a subject line) and a **limit** (add nothing you weren't given; ask if something is missing).`,
  minWords: 30,
  mustUse: [
    { any: ['write*', 'draft*', 'compose*', 'prepare*', 'creat*', 'put together'], label: 'the task (draft an email)' },
    { any: ['employee*', 'staff', 'hourly', 'colleague*', 'worker*', 'driver*'], label: 'who reads it (the hourly employees)' },
    { any: ['10:00*', '10.00', '10 am', '10am', '10 a.m*', 'ten o\'clock', 'ten am'], label: 'the new deadline' },
    { any: ['march 9*', '9 march', '9th march', '9th of march', 'march ninth', 'monday the 9th'], label: 'the date the change starts' },
    { any: ['2:00*', '2.00', '2 pm', '2pm', '2 p.m*', 'two o\'clock', 'two pm', '14:00'], label: 'when managers approve' },
    { any: ['short*', 'brief*', 'words', 'sentences', 'paragraph*', 'bullet*', 'subject', 'concise', 'list', 'one page', 'length', 'friendly', 'warm*', 'plain*', 'casual', 'tone'], label: 'the format (length, layout or tone)' },
    { any: ['don\'t add', 'do not add', 'don\'t invent', 'do not invent', 'don\'t make up', 'do not make up', 'don\'t guess', 'do not guess', 'don\'t include', 'do not include', 'without adding', 'no extra', 'stick to', 'nothing else', 'only these', 'only the facts', 'only this', 'use only', 'only use', 'no other', 'nothing more', 'ask me', 'check with me', 'if anything is missing', 'if something is missing', 'if unsure', 'if you\'re not sure', 'if you are not sure'], label: 'a limit (add nothing you weren\'t given)' },
  ],
  model: `Draft a short email to the hourly employees of ${COMPANY}. From ${FROM_DATE}, timesheets are due by ${NEW_DEADLINE} on Monday instead of ${OLD_DEADLINE}, and managers approve them by ${APPROVE_BY}. Payday does not change. Keep it friendly, under 120 words, with a clear subject line. Use only these facts and don't add any others; if something is missing, ask me.`,
};

const coreFollowUp = coreStep('write-a-follow-up');
const writeAFollowUp = {
  ...coreFollowUp,
  body: swapText(coreFollowUp.body, [
    ['(*"We hereby wish to inform all volunteers..."*), and the date and the arrival time are buried in the third paragraph. The volunteers read these emails on their phones.', `(*"We hereby wish to inform all employees..."*), and the date and the ${NEW_DEADLINE} deadline are buried in the third paragraph. Many drivers and warehouse staff read these emails on their phones.`],
  ]),
  task: swapText(coreFollowUp.task, [
    ['where the date and arrival time go', 'where the date and the deadline go'],
  ]),
  model: swapText(coreFollowUp.model, [
    ['since volunteers read it on their phones. Put the date and the 9:30 arrival time as two bullet points at the top.', `since many staff read it on their phones. Put the date and the ${NEW_DEADLINE} deadline as two bullet points at the top.`],
  ]),
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the leadership summary',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **claim** is a customer's request to be paid under their insurance policy; the **back office** is the team that processes claims behind the scenes.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, claims operations manager at ${INSURER} (a made-up insurer)\n\n"Can you use the AI tool to turn last week's team meeting notes into a one-page summary for the leadership team? They meet Thursday. Our AI rules say: approved tool only, and no policyholder names or details in it."`,
  start: 'first-ask',
  nodes: {
    'first-ask': {
      text: 'You have the meeting notes: four pages about the claims backlog, a new phone line and staff training. They also mention two policyholders (customers) by name, in a complaint. What do you put in the tool first?',
      choices: [
        { label: 'The notes as they are, with "Summarize this."', explain: 'Two problems. The notes name policyholders, which the company\'s AI rules forbid. And "Summarize this" has no audience, length or focus, so you would get a generic summary.' },
        { label: 'The notes with the policyholder names and details taken out, and a full request: a one-page summary for the leadership team, the three topics, plain words, only facts from the notes', to: 'draft', explain: 'Follow the company\'s rules first, then give the tool the task, audience, format and limits.' },
        { label: 'Nothing: ask the tool to write a typical leadership summary for a claims team', explain: 'Without the notes, the tool can only invent a plausible summary. The facts have to come from your notes.' },
      ],
    },
    draft: {
      text: 'The draft reads well and covers the three topics. But it is two pages long, and it ends with a recommendation to hire two more claims handlers, which nobody said at the meeting. What next?',
      choices: [
        { label: 'Start a new chat and send the same request again', explain: 'A new chat throws away what already works, and could bring back a different mistake. A follow-up is faster.' },
        { label: 'Follow up: keep the three topics, cut it to one page, and remove anything that isn\'t in the notes', to: 'check', explain: 'Say what to keep and what to change, including the limit it broke.' },
        { label: 'Ask it to make the summary more convincing for the leadership team', to: 'too-far' },
      ],
    },
    'too-far': {
      text: 'The new version is more convincing because it now has figures: "claims are closing twice as fast" and "complaints fell by half". Neither figure is in the notes. "More convincing" invited the tool to add claims of its own. Start the ticket again and ask for something you can check.',
      end: 'retry',
    },
    check: {
      text: 'The one-page version looks right. You read it against the notes, line by line. It says a simple claim now takes 12 days to settle; the notes say 21 days. What do you do?',
      choices: [
        { label: 'Ask the tool which figure is right', explain: 'The notes are the source, not the tool. It can only guess again.' },
        { label: `Correct it to 21 days from the notes, then send the summary to ${MANAGER} to review before the leadership team sees it`, to: 'done', explain: 'Fix the claim from the source, and let the person who asked review it.' },
      ],
    },
    done: {
      text: `${MANAGER} reviews the summary and sends it to the leadership team on Wednesday. It fits on one page, uses only facts from the notes, and has no policyholder details. **What made it work:** a full request from the start, a follow-up instead of a restart, a line-by-line check against the source, and a person who decided before anything went out.`,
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
      ['(Working with AI to Level Up Your Career, Tutorial 3)', '(Working with AI: Finance Edition, Tutorial 3)'],
      ['e.g. "volunteers who have worked Saturdays for years"', 'e.g. "staff who have filled in timesheets the same way for years"'],
    ]),
  })),
};

export default editionOf(core, {
  replace: {
    iterate,
    quiz,
    'check-the-ai': checkTheAi,
    'write-the-request': writeTheRequest,
    'write-a-follow-up': writeAFollowUp,
    ticket,
    'build-it': buildIt,
  },
});
