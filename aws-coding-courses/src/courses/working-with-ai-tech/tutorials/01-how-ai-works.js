// Tutorial 1 (free) of Working with AI: Tech Edition: the core lesson
// (../../working-with-ai/tutorials/01-how-ai-works.js) with its examples swapped for tech ones
// through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a step
// here by its core id instead.
//
// Swapped: the company travel policy becomes a made-up software company's support escalation
// policy (how fast an urgent ticket gets a first reply, and when it goes to the on-call engineer),
// in every step that tells it (cutoff-and-context, the quiz, the cutoff calculation, the ticket,
// where the made-up rule the AI adds is a promise of fix dates); the AI's self-description
// (check-the-ai) names the support team's escalation policy and an invented software support
// institute; build-it keeps customer details, logs and keys out and points to Tutorial 7, where
// this edition builds the use case. The core's other read steps and its flashcards are
// sector-neutral and stay as they are.
//
// No new outside facts: the swapped read step keeps the core's sources for the very same facts.
// Every organization, person and figure here is made up and labelled so; the AI answers were
// written in advance for this lesson. Every figure the swapped steps quote is in FACTS. Nothing
// here describes a real company's support targets.
import core from '../../working-with-ai/tutorials/01-how-ai-works';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The company, people, policy and figures in this example are made up for practice.*';
const ORG = 'Corvellan Software';
const MANAGER = 'Lucasta';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap small pieces of a core step's text; a piece that isn't there any more throws, so a core
// edit shows up in the edition's tests instead of leaving the old example in place.
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`01-how-ai-works tech edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The cutoff calculation, as in the core: full calendar months after the cutoff month, before
// today's month. The tool, the dates and the policy are made up.
const fullMonthsAfter = (cutoffMonth, todayIso) => {
  const [cy, cm] = cutoffMonth.split('-').map(Number);
  const [ty, tm] = todayIso.split('-').map(Number);
  return Math.max(0, (ty - cy) * 12 + (tm - cm) - 1);
};
const CUTOFF = '2025-12'; // reliable through December 31, 2025 (made up)
const TODAY = '2026-08-20'; // the lesson's "today" (made up)
const POLICY_FROM = '2026-05-01'; // the made-up escalation policy update

export const FACTS = {
  monthsSinceCutoff: fullMonthsAfter(CUTOFF, TODAY), // January to July: 7
  policyAfterCutoff: POLICY_FROM > `${CUTOFF}-31`,
  policyMonthsInForce: fullMonthsAfter('2026-04', TODAY), // May, June and July: 3
  // The made-up support escalation policy and the AI draft's figures
  firstReplyMinutesPolicy: 30,
  firstReplyMinutesAi: 60,
  escalateHoursPolicy: 2,
  escalateHoursAi: 4,
};
const F = FACTS;

const cutoffAndContext = {
  ...coreStep('cutoff-and-context'),
  body: swapText(coreStep('cutoff-and-context').body, [
    ['Ask about "our travel policy" without giving it the policy, and you get a plausible-sounding policy, not yours.', 'Ask about "our escalation policy" without giving it the policy, and you get a plausible-sounding policy, not yours.'],
  ]),
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 2 ? q : {
    q: 'You ask the tool about "our new escalation rules for urgent tickets" without giving it the policy. It answers with confident figures. Where did they come from?',
    options: [
      'Your team\'s wiki, which the tool always reads',
      'Patterns in its training data: it produced a plausible policy, not yours',
      'The tool\'s memory of every ticket anyone at your company has handled',
      'Your company\'s ticket system, which the tool checks before answering',
    ],
    answer: 1,
    explain: 'If the policy is not in the context, the tool can only produce something that fits the pattern of an escalation policy. The figures may be close to yours, or not at all.',
  })),
};

const cutoffNumbers = {
  id: 'cutoff-numbers',
  kind: 'answer',
  title: 'Work it out: what the tool can\'t know yet',
  minutes: 5,
  body: `Your support team's AI tool, according to its maker's help page, has knowledge that is reliable through **December 31, 2025**. Today is **August 20, 2026**. On **May 1, 2026**, your company's support escalation policy changed.

${MADE_UP}`,
  questions: [
    {
      q: 'How many **full calendar months** have passed between the end of the cutoff month and today?',
      answer: F.monthsSinceCutoff,
      unit: 'months',
      hint: 'Count the whole months after December and before August.',
      explain: `${F.monthsSinceCutoff}: January to July. August is not over yet.`,
    },
    {
      q: 'Could the May 1, 2026 policy change be in the tool\'s training data? Answer **yes** or **no**.',
      answer: F.policyAfterCutoff ? 'no' : 'yes',
      explain: 'No. The change came after the cutoff, and a company\'s internal support policy would not be in public training data anyway. To get answers about it, give the tool the policy text, and check what it says.',
    },
    {
      q: 'For how many **full months** has the new policy been in force, without the tool knowing it?',
      answer: F.policyMonthsInForce,
      unit: 'months',
      hint: 'From May 1 to August 20: count May, June and July.',
      explain: `${F.policyMonthsInForce}: May, June and July. Long enough for an old target to be used on many urgent tickets if nobody checks.`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: it explains itself',
  minutes: 8,
  task: `A support team lead asked their AI tool: *"How do you work, and can I trust your answers?"* Here is its reply, **written in advance for this lesson**. It sounds sure of itself throughout, and **four lines are wrong**. Mark them and choose why each one is wrong.`,
  reasons: ['Gets a fact about how AI works wrong', 'Claims to see or know something it can\'t', 'Makes up a source or a figure'],
  lines: [
    { text: 'I\'m built on a large language model: I write answers by predicting likely next words from patterns in the text I was trained on.' },
    { text: 'When you ask me a fact, I look it up in a database of verified information, so my answers are always accurate.', wrong: true, reason: 0, explain: 'There is no database of verified answers behind the reply. Each answer is a prediction built from patterns, which is exactly why it can be wrong.' },
    { text: 'My training data stops at a date, so I may not know about recent changes unless you give me the details.' },
    { text: 'I can already see your support team\'s escalation policy and your open tickets, so you can rely on my figures about them.', wrong: true, reason: 1, explain: 'The tool can only see what is in its context: this conversation and what you gave it. Nobody gave it the policy or the tickets here, so any targets it quotes are guesses that fit a pattern.' },
    { text: 'If you ask me the same question twice, you will always get exactly the same answer.', wrong: true, reason: 0, explain: 'Answers vary on purpose, and even settings meant to make them repeatable don\'t guarantee identical answers. Different answers to the same question are a sign to check.' },
    { text: 'A 2025 study by the Pellbrook Institute for Software Support rated me the most accurate assistant for support teams.', wrong: true, reason: 2, explain: 'There is no such study: the institute and its rating were made up for this lesson, the way AI tools sometimes make up sources. A named study only counts once you have opened it and it says what is claimed.' },
    { text: 'So treat what I write as a first draft, and check any fact that matters against its source before you use it.' },
  ],
  success: 'Notice how the wrong lines sat between correct ones, in the same calm voice. That is what makes made-up answers easy to miss, and why the habit is to check claims, not tone. Even a tool\'s description of itself is a claim to check.',
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the summary that\'s due today',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

An **urgent ticket** is a customer's problem report marked as the most serious kind, for example when the product is down for them. The **on-call engineer** is the engineer whose turn it is to handle urgent problems, day or night.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, support team lead at ${ORG} (a made-up software company)\n\n"Three new support agents start on Monday. Can you send them a short summary of our escalation rules for urgent tickets by the end of today? Use the AI tool if it helps."`,
  start: 'draft',
  nodes: {
    draft: {
      text: `You ask the team's AI tool for a summary. Its draft reads well and sounds sure: *"Urgent tickets get a first reply within ${F.firstReplyMinutesAi} minutes, and go to the on-call engineer if they aren't solved within ${F.escalateHoursAi} hours."* What do you do first?`,
      choices: [
        { label: `Send it: it reads well and ${MANAGER} is waiting`, explain: 'It reads well, but you don\'t know where the figures came from. You never gave the tool the policy, so they may be made up. Check before anything goes out.' },
        { label: 'Ask the tool "Are you sure?"', explain: 'The tool will often say yes, just as calmly. Asking it again is not the same as checking the source.' },
        { label: 'Find the policy the figures should come from', to: 'policy', explain: 'The figures are the claims that matter. Their source is the support team\'s own policy.' },
      ],
    },
    policy: {
      text: `On the team wiki (the shared pages where the team keeps its how-tos) you find the Support Escalation policy, updated May 1, 2026: urgent tickets get a first reply within **${F.firstReplyMinutesPolicy} minutes**, and go to the on-call engineer if they aren't solved within **${F.escalateHoursPolicy} hours**. Both of the AI's figures are wrong. What now?`,
      choices: [
        { label: 'Keep the AI\'s figures: it has read more documents than you', explain: 'It has never read this policy: it was never in the context, and it changed after many tools\' training cutoffs. The policy page is the source.' },
        { label: 'Fix both figures from the policy and add a link to it', to: 'fix-dates', explain: 'Fix the claims from the source, and give the reader the source so they can check it too.' },
      ],
    },
    'fix-dates': {
      text: 'The figures are fixed. The draft also says: *"Agents may tell customers a fix date for any urgent bug."* The policy doesn\'t mention fix dates at all. What do you do with that line?',
      choices: [
        { label: 'Leave it in: customers like knowing when a fix is coming', explain: 'Sounding helpful is how made-up rules get through, and a new agent would act on it with a customer. A fix date is the engineering team\'s to give. If you can\'t find the rule in the source, you can\'t send it as a rule.' },
        { label: `Take it out, and ask ${MANAGER} who may give customers a fix date`, to: 'send', explain: 'Remove what you can\'t check, and ask the person who knows.' },
      ],
    },
    send: {
      text: 'The summary now matches the policy. Who do you send it to?',
      choices: [
        { label: 'The three new support agents, with the link to the policy and the date you checked it', to: 'done', explain: `That is what ${MANAGER} asked for, and the link and date let anyone check it later.` },
        { label: 'Every customer on the mailing list, so they know how fast we answer', to: 'too-wide' },
      ],
    },
    'too-wide': {
      text: `${MANAGER} asked for a note to three new agents. The escalation rules are internal: they are not a promise to customers, and a summary sent to everyone looks like an official announcement, which the people who own the policy send. Start the ticket again and send it where it was asked for.`,
      end: 'retry',
    },
    done: {
      text: `Sent. The new agents get the right figures (a first reply within ${F.firstReplyMinutesPolicy} minutes, the on-call engineer after ${F.escalateHoursPolicy} hours), a link to the policy and no invented rule about fix dates. **What made it work:** the AI wrote the draft fast, and you checked every claim that mattered against its source before your name went on it.`,
      end: true,
    },
  },
};

const buildIt = {
  ...coreStep('build-it'),
  body: swapText(coreStep('build-it').body, [
    ['Avoid anything about your company\'s private information.', 'Avoid anything about your employer\'s private information, and never paste a customer\'s details, a log, a ticket or a key.'],
    ['helps with the use case you build in Tutorial 6.', 'helps with the use case you build in Tutorial 7.'],
  ]),
};

export default editionOf(core, {
  replace: {
    'cutoff-and-context': cutoffAndContext,
    quiz,
    'cutoff-numbers': cutoffNumbers,
    'check-the-ai': checkTheAi,
    ticket,
    'build-it': buildIt,
  },
});
