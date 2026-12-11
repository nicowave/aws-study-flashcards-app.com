// Tutorial 3 of Working with AI: Corporate Edition: the core lesson
// (../../working-with-ai/tutorials/03-ask-for-useful-work.js) with its examples swapped for company
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped: the vague request and its generic answer (check-the-ai) and both write steps built on
// it (write-the-request, write-a-follow-up) follow a made-up insurer's executive assistants and a
// new time for the weekly leadership meeting instead of the core's pantry; one quiz explanation
// and the iterate step's one-line example follow the assistants; the ticket is a made-up
// consulting firm's marketing team summarizing a campaign review for its leadership team instead
// of a clinic's board summary; build-it points to Tutorial 7 and its template names this edition.
// The six-parts example follows a made-up manufacturer's operations team and a new purchase request
// form instead of a sales team's expense form. The other read steps and the flashcards stay.
//
// No new outside facts: no swapped step cites a source. Every organization, person and detail here
// is made up and labelled so; the AI answers were written in advance for this lesson. The figures
// the ticket quotes are in FACTS.
import core from '../../working-with-ai/tutorials/03-ask-for-useful-work';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The companies, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`03-ask-for-useful-work corporate edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The six-parts example: a made-up manufacturer's operations team and its purchase request form
const coreSixParts = coreStep('six-parts');
const sixParts = {
  ...coreSixParts,
  body: swapText(coreSixParts.body, [
    ['Here is the difference, at a made-up company:', 'Here is the difference, at a made-up manufacturer:'],
    ['> *Vague:* "Write something about the new expense form."', '> *Vague:* "Write something about the new purchase request form."'],
    ['"**Draft** a short message to the sales team (**audience**: they file expenses monthly and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the intranet under Finance; receipts are now uploaded as photos.',
      '"**Draft** a short message to the plant\'s operations team (**audience**: they raise purchase requests every week and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the intranet under Procurement; supplier quotes are now attached as files.'],
  ]),
};

// The made-up insurer's change, used by the check-the-AI step and both write steps
const COMPANY = 'Sedgecombe Mutual';
const OLD_START = '10:00 a.m.';
const NEW_START = '8:30 a.m.';
const PAPERS_BY = '3:00 p.m.';
const FROM_DATE = 'Monday, March 16';
const VAGUE = 'Write an email about the new leadership meeting time.';
// The ticket's made-up consulting firm
const FIRM = 'Brisgold Consulting';
const MANAGER = 'Seraphine';

export const FACTS = {
  // The campaign review notes in the ticket, and the AI draft's wrong figure (new client inquiries)
  enquiriesNotes: 21,
  enquiriesAi: 12,
};

const iterate = {
  ...coreStep('iterate'),
  body: swapText(coreStep('iterate').body, [
    ['"The volunteers read this on their phones."', '"The assistants read this on their phones between meetings."'],
  ]),
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 1 ? q : {
    ...q,
    explain: swapText(q.explain, [
      ['"Volunteers who have worked Saturdays for years" gets a different email from "new volunteers".', '"Assistants who have run this meeting for years" gets a different email from "an assistant who started last week".'],
    ]),
  })),
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a vague request, a generic answer',
  minutes: 7,
  body: `**What you know, and the AI tool doesn't:** ${COMPANY} is an insurance company. Its **executive assistants** (the staff who run the calendars, papers and meetings of the senior leaders) organize the weekly leadership meeting. From **${FROM_DATE}**, the meeting starts at **${NEW_START}** instead of ${OLD_START}, and the meeting papers go out by **${PAPERS_BY} on the Friday before**. Nothing else changes. The email is for **the executive assistants**.

${MADE_UP}`,
  task: `A colleague who organizes the leadership meeting typed only this into an AI tool: *"${VAGUE}"* Here is the answer it got, **written in advance for this lesson**. Compare it with what you know. **Four lines are wrong.** Mark them and choose why each one is wrong.`,
  reasons: ['Makes up a detail it was never given', 'Written for the wrong reader', 'Filler: says nothing the reader can act on'],
  lines: [
    { text: 'Dear valued policyholders,', wrong: true, reason: 1, explain: 'The email is for the company\'s own executive assistants, not its customers. The request never said who would read it, so the tool guessed the most typical reader of an insurer\'s email.' },
    { text: 'We\'re writing to let you know about a change to the weekly leadership meeting.' },
    { text: 'Starting Tuesday, April 7, the meeting will run from 2:00 p.m. to 4:00 p.m.', wrong: true, reason: 0, explain: `The request gave no date and no time, so the tool made them up, and they are wrong: the change starts ${FROM_DATE}, and the meeting starts at ${NEW_START}. A made-up date in the right format is easy to miss.` },
    { text: 'This change reflects our ongoing commitment to excellence and collaboration.', wrong: true, reason: 2, explain: 'This sentence could be in any email from any company. It tells the assistants nothing, and it takes the place of what they need: when the papers are due.' },
    { text: 'Please note that all attendees are now expected to join in person.', wrong: true, reason: 0, explain: 'Nobody said anything about attending in person. The tool added a typical-sounding rule. Sent out as it is, it would change people\'s week, and rules like that are set by the leadership team, not by a draft.' },
    { text: 'If you have any questions, just reply to this email.' },
    { text: 'Thank you for all you do to keep things running.' },
  ],
  success: 'None of these mistakes is the tool being careless: it filled every gap the request left, with whatever was most typical. The fix is not a cleverer tool but a fuller request. Next, write the one that leaves no gaps.',
};

const writeTheRequest = {
  id: 'write-the-request',
  kind: 'rewrite',
  title: 'Write it: the request that leaves no gaps',
  minutes: 8,
  body: `Rewrite the request so the AI tool has everything it needs, and nothing to guess.

${MADE_UP}`,
  target: 'en',
  source: VAGUE,
  task: `The facts:
- the email is for **the executive assistants** of ${COMPANY};
- from **${FROM_DATE}**, the weekly leadership meeting starts at **${NEW_START}** instead of ${OLD_START};
- the meeting papers go out by **${PAPERS_BY} on the Friday before**; nothing else changes.

Write a request that has the **task**, the **audience**, these **facts**, a **format** (for example a length and a subject line) and a **limit** (add nothing you weren't given; ask if something is missing).`,
  minWords: 30,
  mustUse: [
    { any: ['write*', 'draft*', 'compose*', 'prepare*', 'creat*', 'put together'], label: 'the task (draft an email)' },
    { any: ['assistant*', 'ea', 'eas', 'colleague*'], label: 'who reads it (the executive assistants)' },
    { any: ['8:30*', '8.30', '830', 'half past eight', 'eight thirty'], label: 'the new start time' },
    { any: ['march 16*', 'mar 16*', 'mar. 16*', '3/16', '16 march', '16 mar', '16th march', '16th of march', 'march sixteenth', 'monday the 16th'], label: 'the date the change starts' },
    { any: ['3:00*', '3.00', '3 pm', '3pm', '3 p.m*', 'three o\'clock', 'three pm', '15:00'], label: 'when the papers go out' },
    { any: ['short*', 'brief*', 'words', 'sentences', 'paragraph*', 'bullet*', 'subject', 'concise', 'list', 'one page', 'length', 'friendly', 'warm*', 'plain*', 'casual', 'tone'], label: 'the format (length, layout or tone)' },
    { any: ['don\'t add', 'do not add', 'don\'t invent', 'do not invent', 'don\'t make up', 'do not make up', 'don\'t guess', 'do not guess', 'don\'t include', 'do not include', 'without adding', 'no extra', 'stick to', 'nothing else', 'only these', 'only the facts', 'only this', 'use only', 'only use', 'no other', 'nothing more', 'ask me', 'check with me', 'if anything is missing', 'if something is missing', 'if unsure', 'if you\'re not sure', 'if you are not sure'], label: 'a limit (add nothing you weren\'t given)' },
  ],
  model: `Draft a short email to the executive assistants of ${COMPANY}. From ${FROM_DATE}, the weekly leadership meeting starts at ${NEW_START} instead of ${OLD_START}, and the meeting papers go out by ${PAPERS_BY} on the Friday before. Nothing else changes. Keep it friendly, under 120 words, with a clear subject line. Use only these facts and don't add any others; if something is missing, ask me.`,
};

const coreFollowUp = coreStep('write-a-follow-up');
const writeAFollowUp = {
  ...coreFollowUp,
  body: swapText(coreFollowUp.body, [
    ['(*"We hereby wish to inform all volunteers..."*), and the date and the arrival time are buried in the third paragraph. The volunteers read these emails on their phones.', `(*"We hereby wish to inform all executive assistants..."*), and the date and the ${NEW_START} start are buried in the third paragraph. The assistants read these emails on their phones, between meetings.`],
  ]),
  task: swapText(coreFollowUp.task, [
    ['where the date and arrival time go', 'where the date and the new start time go'],
  ]),
  model: swapText(coreFollowUp.model, [
    ['since volunteers read it on their phones. Put the date and the 9:30 arrival time as two bullet points at the top.', `since the assistants read it on their phones. Put the date and the ${NEW_START} start as two bullet points at the top.`],
  ]),
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the leadership summary',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **campaign** is a planned set of marketing activities (emails, events, advertising) with one goal. A **client inquiry** is a first message from a possible new client asking about the firm's services.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, marketing director at ${FIRM} (a made-up consulting firm)\n\n"Can you use the AI tool to turn last week's campaign review notes into a one-page summary for the leadership team? They meet Thursday. Our AI rules say: approved tool only, and no client names or client details in it."`,
  start: 'first-ask',
  nodes: {
    'first-ask': {
      text: 'You have the review notes: four pages about the spring campaign, the new website and a webinar series. They also name two clients, in a story about a proposal. What do you put in the tool first?',
      choices: [
        { label: 'The notes as they are, with "Summarize this."', explain: 'Two problems. The notes name clients, which the company\'s AI rules forbid. And "Summarize this" has no audience, length or focus, so you would get a generic summary.' },
        { label: 'The notes with the client names and details taken out, and a full request: a one-page summary for the leadership team, the three topics, plain words, only facts from the notes', to: 'draft', explain: 'Follow the company\'s rules first, then give the tool the task, audience, format and limits.' },
        { label: 'Nothing: ask the tool to write a typical campaign summary for a consulting firm', explain: 'Without the notes, the tool can only invent a plausible summary. The facts have to come from your notes.' },
      ],
    },
    draft: {
      text: 'The draft reads well and covers the three topics. But it is two pages long, and it ends with a recommendation to hire an outside agency, which nobody said at the review. What next?',
      choices: [
        { label: 'Start a new chat and send the same request again', explain: 'A new chat throws away what already works, and could bring back a different mistake. A follow-up is faster.' },
        { label: 'Follow up: keep the three topics, cut it to one page, and remove anything that isn\'t in the notes', to: 'check', explain: 'Say what to keep and what to change, including the limit it broke.' },
        { label: 'Ask it to make the summary more convincing for the leadership team', to: 'too-far' },
      ],
    },
    'too-far': {
      text: 'The new version is more convincing because it now has figures: "website visits doubled" and "the webinars paid for themselves twice over". Neither figure is in the notes. "More convincing" invited the tool to add claims of its own. Start the ticket again and ask for something you can check.',
      end: 'retry',
    },
    check: {
      text: `The one-page version looks right. You read it against the notes, line by line. It says the campaign brought in ${FACTS.enquiriesAi} new client inquiries; the notes say ${FACTS.enquiriesNotes}. What do you do?`,
      choices: [
        { label: 'Ask the tool which figure is right', explain: 'The notes are the source, not the tool. It can only guess again.' },
        { label: `Correct it to ${FACTS.enquiriesNotes} from the notes, then send the summary to ${MANAGER} to review before the leadership team sees it`, to: 'done', explain: 'Fix the claim from the source, and let the person who asked review it.' },
      ],
    },
    done: {
      text: `${MANAGER} reviews the summary and sends it to the leadership team on Wednesday. It fits on one page, uses only facts from the notes, and has no client details. **What made it work:** a full request from the start, a follow-up instead of a restart, a line-by-line check against the source, and a person who decided before anything went out.`,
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
      ['(Working with AI to Level Up Your Career, Tutorial 3)', '(Working with AI: Corporate Edition, Tutorial 3)'],
      ['e.g. "volunteers who have worked Saturdays for years"', 'e.g. "assistants who have run this meeting for years"'],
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
