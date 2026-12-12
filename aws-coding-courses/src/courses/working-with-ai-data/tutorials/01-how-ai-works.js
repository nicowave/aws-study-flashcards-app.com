// Tutorial 1 (free) of Working with AI: Data Edition: the core lesson
// (../../working-with-ai/tutorials/01-how-ai-works.js) with its examples swapped for data-work
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped: the company travel policy becomes a made-up grocery chain's sales reporting guide (when
// a store counts in the comparable-store figures, and when a week's sales figures are final), in
// every step that tells it (cutoff-and-context, the quiz, the cutoff calculation, the ticket, where
// the made-up rule the AI adds lets analysts correct a store's figures in the database themselves);
// the AI's self-description (check-the-ai) claims to see the sales database and the reporting
// guide and names an invented retail analytics institute; build-it keeps exports, customer and
// staff details out and points to Tutorial 7, where this edition builds the use case. The core's
// other read steps and its flashcards are sector-neutral and stay as they are.
//
// No new outside facts: the swapped read step keeps the core's sources for the very same facts.
// Every organization, person and figure here is made up and labelled so; the AI answers were
// written in advance for this lesson. Every figure the swapped steps quote is in FACTS. Nothing
// here describes a real company's reporting rules.
import core from '../../working-with-ai/tutorials/01-how-ai-works';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The company, people, guide and figures in this example are made up for practice.*';
const ORG = 'Ottercombe Markets';
const LEAD = 'Ignatius';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap small pieces of a core step's text; a piece that isn't there any more throws, so a core
// edit shows up in the edition's tests instead of leaving the old example in place.
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`01-how-ai-works data edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The cutoff calculation, as in the core: full calendar months after the cutoff month, before
// today's month. The tool, the dates and the guide are made up.
const fullMonthsAfter = (cutoffMonth, todayIso) => {
  const [cy, cm] = cutoffMonth.split('-').map(Number);
  const [ty, tm] = todayIso.split('-').map(Number);
  return Math.max(0, (ty - cy) * 12 + (tm - cm) - 1);
};
const CUTOFF = '2025-10'; // reliable through October 31, 2025 (made up)
const TODAY = '2026-07-14'; // the lesson's "today" (made up)
const GUIDE_FROM = '2026-03-01'; // the made-up reporting guide update

export const FACTS = {
  monthsSinceCutoff: fullMonthsAfter(CUTOFF, TODAY), // November to June: 8
  guideAfterCutoff: GUIDE_FROM > `${CUTOFF}-31`,
  guideMonthsInForce: fullMonthsAfter('2026-02', TODAY), // March, April, May and June: 4
  // The made-up sales reporting guide and the AI draft's figures
  comparableMonthsGuide: 13,
  comparableMonthsAi: 12,
  finalDaysGuide: 3,
  finalDaysAi: 1,
};
const F = FACTS;

const cutoffAndContext = {
  ...coreStep('cutoff-and-context'),
  body: swapText(coreStep('cutoff-and-context').body, [
    ['Ask about "our travel policy" without giving it the policy, and you get a plausible-sounding policy, not yours.', 'Ask about "our rules for counting comparable stores" without giving it your reporting guide, and you get plausible-sounding rules, not yours.'],
  ]),
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 2 ? q : {
    q: 'You ask the tool about "our rules for counting comparable stores" without giving it the reporting guide. It answers with confident figures. Where did they come from?',
    options: [
      'Your team\'s shared drive, which the tool always reads',
      'Patterns in its training data: it produced plausible rules, not yours',
      'The tool\'s memory of every report your company has ever sent',
      'Your sales database, which the tool checks before answering',
    ],
    answer: 1,
    explain: 'If the guide is not in the context, the tool can only produce something that fits the pattern of a reporting guide. The figures may be close to yours, or not at all.',
  })),
};

const cutoffNumbers = {
  id: 'cutoff-numbers',
  kind: 'answer',
  title: 'Work it out: what the tool can\'t know yet',
  minutes: 5,
  body: `Your reporting team's AI tool, according to its maker's help page, has knowledge that is reliable through **October 31, 2025**. Today is **July 14, 2026**. On **March 1, 2026**, your company's sales reporting guide changed.

${MADE_UP}`,
  questions: [
    {
      q: 'How many **full calendar months** have passed between the end of the cutoff month and today?',
      answer: F.monthsSinceCutoff,
      unit: 'months',
      hint: 'Count the whole months after October and before July.',
      explain: `${F.monthsSinceCutoff}: November to June. July is not over yet.`,
    },
    {
      q: 'Could the March 1, 2026 change to the guide be in the tool\'s training data? Answer **yes** or **no**.',
      answer: F.guideAfterCutoff ? 'no' : 'yes',
      explain: 'No. The change came after the cutoff, and a company\'s internal reporting guide would not be in public training data anyway. To get answers about it, give the tool the guide\'s text, and check what it says.',
    },
    {
      q: 'For how many **full months** has the new guide been in force, without the tool knowing it?',
      answer: F.guideMonthsInForce,
      unit: 'months',
      hint: 'From March 1 to July 14: count March, April, May and June.',
      explain: `${F.guideMonthsInForce}: March, April, May and June. Long enough for an old rule to shape a lot of weekly reports if nobody checks.`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: it explains itself',
  minutes: 8,
  task: 'A reporting analyst asked their AI tool: *"How do you work, and can I trust your answers?"* Here is its reply, **written in advance for this lesson**. It sounds sure of itself throughout, and **four lines are wrong**. Mark them and choose why each one is wrong.',
  reasons: ['Gets a fact about how AI works wrong', 'Claims to see or know something it can\'t', 'Makes up a source or a figure'],
  lines: [
    { text: 'I\'m built on a large language model: I write answers by predicting likely next words from patterns in the text I was trained on.' },
    { text: 'When you ask me for a figure, I look it up in a database of verified information, so my numbers are always accurate.', wrong: true, reason: 0, explain: 'There is no database of verified answers behind the reply. Each answer is a prediction built from patterns, numbers included, which is exactly why it can be wrong.' },
    { text: 'My training data stops at a date, so I may not know about recent changes unless you give me the details.' },
    { text: 'I can already see your sales database and your team\'s reporting guide, so you can rely on my figures about them.', wrong: true, reason: 1, explain: 'The tool can only see what is in its context: this conversation and what you gave it. Nobody gave it the database or the guide here, so any figures it quotes are guesses that fit a pattern.' },
    { text: 'If you ask me the same question twice, you will always get exactly the same answer.', wrong: true, reason: 0, explain: 'Answers vary on purpose, and even settings meant to make them repeatable don\'t guarantee identical answers. Different answers to the same question are a sign to check.' },
    { text: 'A 2025 review by the Haverleigh Institute for Retail Analytics rated me the most accurate assistant for reporting teams.', wrong: true, reason: 2, explain: 'There is no such review: the institute and its rating were made up for this lesson, the way AI tools sometimes make up sources. A named review only counts once you have opened it and it says what is claimed.' },
    { text: 'So treat what I write as a first draft, and check any fact or figure that matters against its source before you use it.' },
  ],
  success: 'Notice how the wrong lines sat between correct ones, in the same calm voice. That is what makes made-up answers easy to miss, and why the habit is to check claims, not tone. Even a tool\'s description of itself is a claim to check.',
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the summary that\'s due today',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

**Comparable stores** are the stores that have been open long enough to compare with the same week last year, so a new store doesn't make sales look higher than they are. A **reporting guide** is the team's written rules for how each figure in a report is counted.

${MADE_UP}`,
  ticket: `**From:** ${LEAD}, sales reporting lead at ${ORG} (a made-up regional grocery chain)\n\n"Three new analysts start on Monday. Can you send them a short summary of our reporting guide's main rules by the end of today? Use the AI tool if it helps."`,
  start: 'draft',
  nodes: {
    draft: {
      text: `You ask the team's AI tool for a summary. Its draft reads well and sounds sure: *"A store counts in the comparable-store figures once it has been open ${F.comparableMonthsAi} months, and each week's sales figures are final ${F.finalDaysAi} working day after the week ends."* What do you do first?`,
      choices: [
        { label: `Send it: it reads well and ${LEAD} is waiting`, explain: 'It reads well, but you don\'t know where the figures came from. You never gave the tool the guide, so they may be made up. Check before anything goes out.' },
        { label: 'Ask the tool "Are you sure?"', explain: 'The tool will often say yes, just as calmly. Asking it again is not the same as checking the source.' },
        { label: 'Find the guide the figures should come from', to: 'guide', explain: 'The figures are the claims that matter. Their source is the team\'s own reporting guide.' },
      ],
    },
    guide: {
      text: `On the team's shared drive you find the Sales Reporting Guide, updated March 1, 2026: a store counts in the comparable-store figures once it has been open **${F.comparableMonthsGuide} full months**, and each week's sales figures are final **${F.finalDaysGuide} working days** after the week ends. Both of the AI's figures are wrong. What now?`,
      choices: [
        { label: 'Keep the AI\'s figures: it has read more documents than you', explain: 'It has never read this guide: it was never in the context, and it changed after many tools\' training cutoffs. The guide is the source.' },
        { label: 'Fix both figures from the guide and add a link to it', to: 'corrections', explain: 'Fix the claims from the source, and give the reader the source so they can check it too.' },
      ],
    },
    corrections: {
      text: 'The figures are fixed. The draft also says: *"Analysts may correct a store\'s figures in the sales database if they look wrong."* The guide doesn\'t say that anywhere. What do you do with that line?',
      choices: [
        { label: 'Leave it in: fixing a wrong figure sounds helpful', explain: 'Sounding helpful is how made-up rules get through, and a new analyst would act on it. Changing the source data is a decision for the people who own it, not something a summary can allow. If you can\'t find the rule in the source, you can\'t send it as a rule.' },
        { label: `Take it out, and ask ${LEAD} who may correct a store's figures`, to: 'send', explain: 'Remove what you can\'t check, and ask the person who knows.' },
      ],
    },
    send: {
      text: 'The summary now matches the guide. Who do you send it to?',
      choices: [
        { label: 'The three new analysts, with the link to the guide and the date you checked it', to: 'done', explain: `That is what ${LEAD} asked for, and the link and date let anyone check it later.` },
        { label: 'Every store manager in the chain, so they understand the reports', to: 'too-wide' },
      ],
    },
    'too-wide': {
      text: `${LEAD} asked for a note to three new analysts. A summary of the reporting rules sent to every store manager looks like an official announcement about how stores are measured, and the people who own the guide send those. Start the ticket again and send it where it was asked for.`,
      end: 'retry',
    },
    done: {
      text: `Sent. The new analysts get the right figures (${F.comparableMonthsGuide} full months before a store counts as comparable, figures final after ${F.finalDaysGuide} working days), a link to the guide and no invented rule about correcting the database. **What made it work:** the AI wrote the draft fast, and you checked every claim that mattered against its source before your name went on it.`,
      end: true,
    },
  },
};

const buildIt = {
  ...coreStep('build-it'),
  body: swapText(coreStep('build-it').body, [
    ['Avoid anything about your company\'s private information.', 'Avoid anything about your employer\'s private information, and never paste an export, a table of customers or staff, or a figure your team hasn\'t published.'],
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
