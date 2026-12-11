// Tutorial 1 (free) of Working with AI: Finance Edition: the core lesson
// (../../working-with-ai/tutorials/01-how-ai-works.js) with its examples swapped for finance ones
// through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a step
// here by its core id instead.
//
// Swapped: the company travel policy becomes a made-up credit union's branch cash-handling policy
// (the teller cash drawer limit and the amount above which a second person signs off a cash
// withdrawal), in every step that tells it (cutoff-and-context, the quiz, the cutoff calculation,
// the ticket); the AI's self-description (check-the-ai) names the credit union's procedures manual
// and an invented banking research institute; build-it keeps client and account details out and
// points to Tutorial 7, where this edition builds the use case. The core's other read steps and its
// flashcards are sector-neutral and stay as they are.
//
// No new outside facts: the swapped read step keeps the core's sources for the very same facts.
// Every organization, person and figure here is made up and labelled so; the AI answers were
// written in advance for this lesson. Every figure the swapped steps quote is in FACTS. Nothing
// here describes a real institution's limits or rules.
import core from '../../working-with-ai/tutorials/01-how-ai-works';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The credit union, people, policy and figures in this example are made up for practice.*';
const ORG = 'Quarrendale Community Credit Union';
const MANAGER = 'Philippa';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap small pieces of a core step's text; a piece that isn't there any more throws, so a core
// edit shows up in the edition's tests instead of leaving the old example in place.
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`01-how-ai-works finance edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The cutoff calculation, as in the core: full calendar months after the cutoff month, before
// today's month. The tool, the dates and the policy are made up.
const fullMonthsAfter = (cutoffMonth, todayIso) => {
  const [cy, cm] = cutoffMonth.split('-').map(Number);
  const [ty, tm] = todayIso.split('-').map(Number);
  return Math.max(0, (ty - cy) * 12 + (tm - cm) - 1);
};
const CUTOFF = '2026-01'; // reliable through January 31, 2026 (made up)
const TODAY = '2026-10-12'; // the lesson's "today" (made up)
const POLICY_FROM = '2026-06-01'; // the made-up cash-handling policy update

export const FACTS = {
  monthsSinceCutoff: fullMonthsAfter(CUTOFF, TODAY), // February to September: 8
  policyAfterCutoff: POLICY_FROM > `${CUTOFF}-31`,
  policyMonthsInForce: fullMonthsAfter('2026-05', TODAY), // June to September: 4
  // The made-up credit union's policy and the AI draft's figures (US dollars)
  drawerLimitPolicy: 8000,
  drawerLimitAi: 10000,
  secondSignOffPolicy: 3000,
  secondSignOffAi: 5000,
};
const F = FACTS;
const usd = (n) => `$${n.toLocaleString('en-US')}`;

const cutoffAndContext = {
  ...coreStep('cutoff-and-context'),
  body: swapText(coreStep('cutoff-and-context').body, [
    ['Ask about "our travel policy" without giving it the policy, and you get a plausible-sounding policy, not yours.', 'Ask about "our cash-handling policy" without giving it the policy, and you get a plausible-sounding policy, not yours.'],
  ]),
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 2 ? q : {
    q: 'You ask the tool about "our new cash-handling limits" without giving it the policy. It answers with confident figures. Where did they come from?',
    options: [
      'Your credit union\'s procedures manual, which the tool always reads',
      'Patterns in its training data: it produced a plausible policy, not yours',
      'The tool\'s memory of every chat anyone at your workplace has had',
      'A banking regulator\'s database the tool checks before answering',
    ],
    answer: 1,
    explain: 'If the policy is not in the context, the tool can only produce something that fits the pattern of a cash-handling policy. The figures may be close to yours, or not at all.',
  })),
};

const cutoffNumbers = {
  id: 'cutoff-numbers',
  kind: 'answer',
  title: 'Work it out: what the tool can\'t know yet',
  minutes: 5,
  body: `Your credit union's AI tool, according to its maker's help page, has knowledge that is reliable through **January 31, 2026**. Today is **October 12, 2026**. On **June 1, 2026**, the credit union's branch cash-handling policy changed.

${MADE_UP}`,
  questions: [
    {
      q: 'How many **full calendar months** have passed between the end of the cutoff month and today?',
      answer: F.monthsSinceCutoff,
      unit: 'months',
      hint: 'Count the whole months after January and before October.',
      explain: `${F.monthsSinceCutoff}: February to September. October is not over yet.`,
    },
    {
      q: 'Could the June 1, 2026 policy change be in the tool\'s training data? Answer **yes** or **no**.',
      answer: F.policyAfterCutoff ? 'no' : 'yes',
      explain: 'No. The change came after the cutoff, and a credit union\'s internal policy would not be in public training data anyway. To get answers about it, give the tool the policy text, and check what it says.',
    },
    {
      q: 'For how many **full months** has the new policy been in force, without the tool knowing it?',
      answer: F.policyMonthsInForce,
      unit: 'months',
      hint: 'From June 1 to October 12: count June, July, August and September.',
      explain: `${F.policyMonthsInForce}: June, July, August and September. Long enough for an old limit to be used at the counter many times if nobody checks.`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: it explains itself',
  minutes: 8,
  task: `A branch supervisor asked their AI tool: *"How do you work, and can I trust your answers?"* Here is its reply, **written in advance for this lesson**. It sounds sure of itself throughout, and **four lines are wrong**. Mark them and choose why each one is wrong.`,
  reasons: ['Gets a fact about how AI works wrong', 'Claims to see or know something it can\'t', 'Makes up a source or a figure'],
  lines: [
    { text: 'I\'m built on a large language model: I write answers by predicting likely next words from patterns in the text I was trained on.' },
    { text: 'When you ask me a fact, I look it up in a database of verified information, so my answers are always accurate.', wrong: true, reason: 0, explain: 'There is no database of verified answers behind the reply. Each answer is a prediction built from patterns, which is exactly why it can be wrong.' },
    { text: 'My training data stops at a date, so I may not know about recent changes unless you give me the details.' },
    { text: 'I can already see your credit union\'s procedures manual, so you can rely on my figures about your limits.', wrong: true, reason: 1, explain: 'The tool can only see what is in its context: this conversation and what you gave it. Nobody gave it the manual here, so any limits it quotes are guesses that fit a pattern.' },
    { text: 'If you ask me the same question twice, you will always get exactly the same answer.', wrong: true, reason: 0, explain: 'Answers vary on purpose, and even settings meant to make them repeatable don\'t guarantee identical answers. Different answers to the same question are a sign to check.' },
    { text: 'A 2025 study by the Ashcombe Institute for Banking Studies rated me the most accurate assistant for financial work.', wrong: true, reason: 2, explain: 'There is no such study: the institute and its rating were made up for this lesson, the way AI tools sometimes make up sources. A named study only counts once you have opened it and it says what is claimed.' },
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

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, branch manager at ${ORG} (a made-up credit union)\n\n"Three new tellers start on Monday. Can you send them a short summary of the branch cash-handling rules by the end of today? Use the AI tool if it helps."`,
  start: 'draft',
  nodes: {
    draft: {
      text: `You ask the credit union's AI tool for a summary. Its draft reads well and sounds sure: *"Each teller's cash drawer may hold up to ${usd(F.drawerLimitAi)}, and a second person signs off only on cash withdrawals over ${usd(F.secondSignOffAi)}."* What do you do first?`,
      choices: [
        { label: `Send it: it reads well and ${MANAGER} is waiting`, explain: 'It reads well, but you don\'t know where the figures came from. You never gave the tool the policy, so they may be made up. Check before anything goes out.' },
        { label: 'Ask the tool "Are you sure?"', explain: 'The tool will often say yes, just as calmly. Asking it again is not the same as checking the source.' },
        { label: 'Find the policy the figures should come from', to: 'policy', explain: 'The figures are the claims that matter. Their source is the credit union\'s own policy.' },
      ],
    },
    policy: {
      text: `In the procedures manual on the intranet you find the Branch Cash Handling policy, updated June 1, 2026: a teller's cash drawer may hold up to **${usd(F.drawerLimitPolicy)}**, and a second person signs off on every cash withdrawal **over ${usd(F.secondSignOffPolicy)}**. Both of the AI's figures are wrong. What now?`,
      choices: [
        { label: 'Keep the AI\'s figures: it has read more documents than you', explain: 'It has never read this policy: it was never in the context, and it changed after many tools\' training cutoffs. The policy is the source.' },
        { label: 'Fix both figures from the policy and add a link to it', to: 'waiver', explain: 'Fix the claims from the source, and give the reader the source so they can check it too.' },
      ],
    },
    waiver: {
      text: 'The figures are fixed. The draft also says: *"Tellers may waive an overdraft fee once a year for any member who asks."* The policy doesn\'t mention fees at all. What do you do with that line?',
      choices: [
        { label: 'Leave it in: it sounds like a friendly rule', explain: 'Sounding friendly and sensible is how made-up rules get through, and a new teller would act on it at the counter. If you can\'t find it in the source, you can\'t send it as a rule.' },
        { label: `Take it out, and ask ${MANAGER} who decides on fee waivers`, to: 'send', explain: 'Remove what you can\'t check, and ask the person who knows.' },
      ],
    },
    send: {
      text: 'The summary now matches the policy. Who do you send it to?',
      choices: [
        { label: 'The three new tellers, with the link to the policy and the date you checked it', to: 'done', explain: `That is what ${MANAGER} asked for, and the link and date let anyone check it later.` },
        { label: 'Every member on the newsletter list, so they know how the branch works', to: 'too-wide' },
      ],
    },
    'too-wide': {
      text: `${MANAGER} asked for a note to three new tellers. The branch's cash limits are internal: they are not meant for members, and a summary sent to everyone looks like an official announcement, which the people who own the policy send. Start the ticket again and send it where it was asked for.`,
      end: 'retry',
    },
    done: {
      text: `Sent. The new tellers get the right figures (a drawer limit of ${usd(F.drawerLimitPolicy)}, a second person's sign-off over ${usd(F.secondSignOffPolicy)}), a link to the policy and no invented fee rule. **What made it work:** the AI wrote the draft fast, and you checked every claim that mattered against its source before your name went on it.`,
      end: true,
    },
  },
};

const buildIt = {
  ...coreStep('build-it'),
  body: swapText(coreStep('build-it').body, [
    ['Avoid anything about your company\'s private information.', 'Avoid anything about your employer\'s private information, and never use a client\'s or customer\'s details or account.'],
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
