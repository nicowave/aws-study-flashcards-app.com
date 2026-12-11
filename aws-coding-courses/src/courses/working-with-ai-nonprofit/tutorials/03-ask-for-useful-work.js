// Tutorial 3 of Working with AI: Nonprofit and Development Edition: the core lesson
// (../../working-with-ai/tutorials/03-ask-for-useful-work.js) with its examples swapped for
// nonprofit and development ones through editionOf (src/shared/edition.js). Never edit the core
// file for the edition: swap a step here by its core id instead.
//
// Swapped: the vague request and its generic answer (check-the-ai) and both write steps built on
// it (write-the-request, write-a-follow-up) follow a made-up tree-planting trust's new planting-day
// times instead of the core's pantry; the six-parts example is an outreach team's travel-claim
// form instead of a sales team's expense form; one quiz explanation follows the planting days; the
// ticket is a made-up community health outreach charity's trustee summary (back office only: rotas,
// a phone line and training, nothing clinical); build-it points to Tutorial 7 and its template
// names this edition. The other read steps and the flashcards are sector-neutral and stay.
//
// No new outside facts: the swapped read step keeps the core's sources for the very same advice.
// Every organization, person and detail here is made up and labelled so; the AI answers were
// written in advance for this lesson. No figures are computed here, so there are no FACTS.
import core from '../../working-with-ai/tutorials/03-ask-for-useful-work';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`03-ask-for-useful-work edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The made-up tree-planting trust's change, used by the check-the-AI step and both write steps
const TRUST = 'Kestrelford Tree Trust';
const OLD_START = '9:00';
const NEW_START = '8:00';
const ARRIVE = '7:45';
const FROM_DATE = 'Sunday, May 10';
const VAGUE = 'Write an email about the new planting day times.';
const OUTREACH = 'Wickmere Street Community Health Outreach';
const MANAGER = 'Ysolde';

const sixParts = {
  ...coreStep('six-parts'),
  body: swapText(coreStep('six-parts').body, [
    ['Here is the difference, at a made-up company:', 'Here is the difference, at a made-up community organization:'],
    ['> *Vague:* "Write something about the new expense form."', '> *Vague:* "Write something about the new travel claim form."'],
    ['"**Draft** a short message to the sales team (**audience**: they file expenses monthly and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the intranet under Finance; receipts are now uploaded as photos.', '"**Draft** a short message to the outreach team (**audience**: they claim their travel costs monthly and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the shared drive under Finance; receipts are now uploaded as photos.'],
  ]),
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 1 ? q : {
    ...q,
    explain: swapText(q.explain, [
      ['"Volunteers who have worked Saturdays for years" gets a different email from "new volunteers".', '"Volunteers who have joined planting days for years" gets a different email from "first-time volunteers".'],
    ]),
  })),
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a vague request, a generic answer',
  minutes: 7,
  body: `**What you know, and the AI tool doesn't:** the ${TRUST} is a small environmental charity whose volunteers plant trees along a river. From **${FROM_DATE}**, its planting days start at **${NEW_START}** instead of ${OLD_START}, so volunteers should arrive at **${ARRIVE}** to collect their tools. Nothing else changes, and planting days stay free. The email is for **the volunteers**.

${MADE_UP}`,
  task: `The trust's volunteer coordinator typed only this into an AI tool: *"${VAGUE}"* Here is the answer it got, **written in advance for this lesson**. Compare it with what you know. **Four lines are wrong.** Mark them and choose why each one is wrong.`,
  reasons: ['Makes up a detail it was never given', 'Written for the wrong reader', 'Filler: says nothing the reader can act on'],
  lines: [
    { text: 'Dear supporters and donors,', wrong: true, reason: 1, explain: 'The email is for the trust\'s volunteers, not its donors. The request never said who would read it, so the tool guessed the most typical reader of an email from a charity: the people who give it money.' },
    { text: 'We\'re writing to let you know that our planting day times are changing.' },
    { text: 'Starting Saturday, June 6, we\'ll meet from 10:00 a.m. to 4:00 p.m.', wrong: true, reason: 0, explain: `The request gave no date and no times, so the tool made them up, and they are wrong: the change starts ${FROM_DATE}, and planting starts at ${NEW_START}. A made-up date in the right format is easy to miss.` },
    { text: 'This change reflects our deep commitment to a greener future for all.', wrong: true, reason: 2, explain: 'This sentence could be in any email from any charity. It tells the volunteers nothing, and it takes the place of what they need: when to arrive.' },
    { text: 'Please note that places must now be booked and paid for in advance.', wrong: true, reason: 0, explain: 'Nobody said anything about booking or paying: planting days stay free. The tool added a typical-sounding rule, and sent out as it is, it would turn volunteers away.' },
    { text: 'If you have any questions, just reply to this email.' },
    { text: 'Thank you for being part of our community.' },
  ],
  success: 'None of these mistakes is the tool being careless: it filled every gap the request left, with whatever was most typical. The fix is not a cleverer tool but a fuller request. Next, write the one that leaves no gaps.',
};

const writeTheRequest = {
  id: 'write-the-request',
  kind: 'rewrite',
  title: 'Write it: the request that leaves no gaps',
  minutes: 8,
  body: `Rewrite the coordinator's request so the AI tool has everything it needs, and nothing to guess.

${MADE_UP}`,
  target: 'en',
  source: VAGUE,
  task: `The facts:
- the email is for **the volunteers** of the ${TRUST};
- from **${FROM_DATE}**, planting days start at **${NEW_START}** instead of ${OLD_START};
- volunteers should arrive at **${ARRIVE}** to collect their tools; nothing else changes.

Write a request that has the **task**, the **audience**, these **facts**, a **format** (for example a length and a subject line) and a **limit** (add nothing you weren't given; ask if something is missing).`,
  minWords: 30,
  mustUse: [
    { any: ['write*', 'draft*', 'compose*', 'prepare*', 'creat*', 'put together'], label: 'the task (draft an email)' },
    { any: ['volunteer*'], label: 'who reads it (the volunteers)' },
    { any: ['8:00*', '8.00', '8 am', '8am', '8 a.m*', '8 o\'clock', 'eight o\'clock', 'eight am'], label: 'the new start time' },
    { any: ['may 10*', '10 may', '10th may', '10th of may', 'may tenth', 'sunday the 10th'], label: 'the date the change starts' },
    { any: ['7:45*', '7.45', 'quarter to eight', 'seven forty-five', 'seven forty five'], label: 'when volunteers arrive' },
    { any: ['short*', 'brief*', 'words', 'sentences', 'paragraph*', 'bullet*', 'subject', 'concise', 'list', 'one page', 'length', 'friendly', 'warm*', 'plain*', 'casual', 'tone'], label: 'the format (length, layout or tone)' },
    { any: ['don\'t add', 'do not add', 'don\'t invent', 'do not invent', 'don\'t make up', 'do not make up', 'don\'t guess', 'do not guess', 'don\'t include', 'do not include', 'without adding', 'no extra', 'stick to', 'nothing else', 'only these', 'only the facts', 'only this', 'use only', 'only use', 'no other', 'nothing more', 'ask me', 'check with me', 'if anything is missing', 'if something is missing', 'if unsure', 'if you\'re not sure', 'if you are not sure'], label: 'a limit (add nothing you weren\'t given)' },
  ],
  model: `Draft a short email to the volunteers of the ${TRUST}. From ${FROM_DATE}, planting days start at ${NEW_START} instead of ${OLD_START}, so volunteers should arrive at ${ARRIVE} to collect their tools. Nothing else changes. Keep it friendly, under 120 words, with a clear subject line. Use only these facts and don't add any others; if something is missing, ask me.`,
};

const writeAFollowUp = {
  ...coreStep('write-a-follow-up'),
  body: swapText(coreStep('write-a-follow-up').body, [
    ['the date and the arrival time are buried in the third paragraph.', `the date and the ${ARRIVE} arrival time are buried in the third paragraph.`],
  ]),
  model: swapText(coreStep('write-a-follow-up').model, [
    ['Put the date and the 9:30 arrival time as two bullet points at the top.', `Put the date and the ${ARRIVE} arrival time as two bullet points at the top.`],
  ]),
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the trustee summary',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, operations coordinator at ${OUTREACH} (a made-up charity)\n\n"Can you use the AI tool to turn last week's team meeting notes into a one-page summary for the trustees (the charity's board)? They meet Thursday. Our AI rules say: approved tool only, and no client names or details in it."`,
  start: 'first-ask',
  nodes: {
    'first-ask': {
      text: 'You have the meeting notes: four pages about the home-visit rota, a new phone line and volunteer training. They also mention two clients by name, in a complaint. What do you put in the tool first?',
      choices: [
        { label: 'The notes as they are, with "Summarize this."', explain: 'Two problems. The notes name clients, which the charity\'s AI rules forbid. And "Summarize this" has no audience, length or focus, so you would get a generic summary.' },
        { label: 'The notes with the client names and details taken out, and a full request: a one-page summary for the trustees, the three topics, plain words, only facts from the notes', to: 'draft', explain: 'Follow the charity\'s rules first, then give the tool the task, audience, format and limits.' },
        { label: 'Nothing: ask the tool to write a typical trustee summary for a charity', explain: 'Without the notes, the tool can only invent a plausible summary. The facts have to come from your notes.' },
      ],
    },
    draft: {
      text: 'The draft reads well and covers the three topics. But it is two pages long, and it ends with a recommendation to recruit two more outreach workers, which nobody said at the meeting. What next?',
      choices: [
        { label: 'Start a new chat and send the same request again', explain: 'A new chat throws away what already works, and could bring back a different mistake. A follow-up is faster.' },
        { label: 'Follow up: keep the three topics, cut it to one page, and remove anything that isn\'t in the notes', to: 'check', explain: 'Say what to keep and what to change, including the limit it broke.' },
        { label: 'Ask it to make the summary more convincing for the trustees', to: 'too-far' },
      ],
    },
    'too-far': {
      text: 'The new version is more convincing because it now has figures: "referrals have doubled" and "volunteer hours fell by half". Neither figure is in the notes. "More convincing" invited the tool to add claims. Start the ticket again and ask for something you can check.',
      end: 'retry',
    },
    check: {
      text: 'The one-page version looks right. You read it against the notes, line by line. It says the waiting list for home visits fell to 12 families; the notes say 21 families. What do you do?',
      choices: [
        { label: 'Ask the tool which figure is right', explain: 'The notes are the source, not the tool. It can only guess again.' },
        { label: `Correct it to 21 families from the notes, then send the summary to ${MANAGER} to review before the trustees see it`, to: 'done', explain: 'Fix the claim from the source, and let the person who asked review it.' },
      ],
    },
    done: {
      text: `${MANAGER} reviews the summary and sends it to the trustees on Wednesday. It fits on one page, uses only facts from the notes, and has no client details. **What made it work:** a full request from the start, a follow-up instead of a restart, a line-by-line check against the source, and a person who decided before anything went out.`,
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
      ['(Working with AI to Level Up Your Career, Tutorial 3)', '(Working with AI: Nonprofit and Development Edition, Tutorial 3)'],
      ['e.g. "volunteers who have worked Saturdays for years"', 'e.g. "volunteers who have joined planting days for years"'],
    ]),
  })),
};

export default editionOf(core, {
  replace: {
    'six-parts': sixParts,
    quiz,
    'check-the-ai': checkTheAi,
    'write-the-request': writeTheRequest,
    'write-a-follow-up': writeAFollowUp,
    ticket,
    'build-it': buildIt,
  },
});
