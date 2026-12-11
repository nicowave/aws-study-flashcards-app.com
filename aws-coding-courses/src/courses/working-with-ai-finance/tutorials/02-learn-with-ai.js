// Tutorial 2 of Working with AI: Finance Edition: the core lesson
// (../../working-with-ai/tutorials/02-learn-with-ai.js) with its examples swapped for finance ones
// through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a step
// here by its core id instead.
//
// Swapped: the AI tutor's median (check-the-ai) and the figures recomputed after it
// (check-the-numbers) use the days five customer invoices took to be paid instead of call lengths;
// the ticket is a made-up accounting firm's month-end close manual instead of a housing
// association's reporting guide; build-it points to Tutorial 7, where this edition builds the use
// case. The tutor request, the read steps, the explain-it-back step, the quiz and the flashcards
// are sector-neutral and stay as they are.
//
// No new outside facts: the ticket keeps the core ticket's source (NIST AI 600-1, for the same
// point about people being unnecessarily wary of AI tools). Every organization, person and figure
// here is made up and labelled so; the AI answers were written in advance for this lesson. Every
// figure the swapped steps quote is in FACTS. The approval threshold is the made-up firm's own
// rule, not a description of any real firm's or standard's.
import core from '../../working-with-ai/tutorials/02-learn-with-ai';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organization, people and figures in this example are made up for practice.*';
const FIRM = 'Varrick Hollis Accountants';
const MANAGER = 'Benedetta';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`02-learn-with-ai finance edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The AI tutor's example: days five customer invoices took to be paid at a made-up wholesaler
const DAYS = [6, 8, 9, 11, 46];
const EXTRA = 7; // a sixth invoice, for the even-count question
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const SIX = [...DAYS, EXTRA];
const SIX_SORTED = [...SIX].sort((a, b) => a - b);

export const FACTS = {
  days: DAYS,
  daysTotal: sum(DAYS), // 80
  daysMean: mean(DAYS), // 16
  daysMedian: median(DAYS), // 9
  tutorMidRange: (Math.min(...DAYS) + Math.max(...DAYS)) / 2, // 26: the tutor's wrong "median"
  daysAboveMean: DAYS.filter((d) => d > mean(DAYS)).length, // 1
  extraInvoice: EXTRA,
  sixMedian: median(SIX), // 8.5
  sixMean: mean(SIX), // 14.5
  sixTotal: sum(SIX), // 87
  // The made-up close manual in the ticket, and the AI's wrong figure (US dollars)
  approvalThresholdManual: 10000,
  approvalThresholdAi: 25000,
};
const F = FACTS;
const dayList = DAYS.join(', ');
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const sixMiddle = SIX_SORTED.slice(2, 4);

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a tutor explains the median',
  minutes: 8,
  body: `A learner in accounts receivable (the team that collects what customers owe) asked an AI tool to explain the **median**, with an example of how many days five customer invoices took to be paid at a wholesaler: ${dayList} days.

${MADE_UP}`,
  task: 'Here is the AI tutor\'s answer, **written in advance for this lesson**. It reads clearly and sounds sure throughout. **Three lines are wrong**: one gets a fact wrong, one leans on an authority you can\'t check, and one offers to do your thinking for you. Mark them and choose why each one is wrong.',
  reasons: ['Gets a fact wrong', 'Claims an authority with no source you can check', 'Does your thinking for you'],
  lines: [
    { text: `Good question. The mean is the total divided by the number of values: here ${F.daysTotal} ÷ ${DAYS.length} = ${F.daysMean} days.` },
    { text: 'The median is the middle value once the values are sorted from smallest to largest.' },
    { text: `To find it, add the smallest and the largest value and halve the result: (${Math.min(...DAYS)} + ${Math.max(...DAYS)}) ÷ 2 = ${F.tutorMidRange} days.`, wrong: true, reason: 0, explain: `That is the midpoint of the range, not the median. Sorted, the days are ${dayList}: the middle one is ${F.daysMedian} days. The line even contradicts the one before it, which is one way a made-up step can give itself away.` },
    { text: `One invoice that was paid very late pulls the mean up, so here the mean is higher than ${DAYS.length - F.daysAboveMean} of the ${DAYS.length} invoices.` },
    { text: 'With an even number of values, the median is halfway between the two middle ones.' },
    { text: 'Every accounting textbook and every finance department reports the median for payment times, so you can take that as settled.', wrong: true, reason: 1, explain: '"Every textbook" and "every finance department" name nothing you can open, and "take that as settled" asks you not to look. Which figure to report depends on the question; a real source would say so, and you could read it.' },
    { text: 'You don\'t need to work through an example yourself: memorize this summary and you\'re ready for the quiz.', wrong: true, reason: 2, explain: 'Working an example yourself is how the idea sticks, and it is how you would have caught the wrong median above. A good tutor gives you the example to do, not the summary to memorize.' },
    { text: 'Want me to quiz you? I\'ll ask one question at a time and wait for your answer.' },
  ],
  success: 'The wrong fact sat right after a correct definition, and the "every textbook" line sounded like reassurance. A clear, friendly explanation is still a claim to check. Next, work out the right figures yourself.',
};

const checkTheNumbers = {
  id: 'check-the-numbers',
  kind: 'answer',
  title: 'Work it out: check the tutor\'s figures yourself',
  minutes: 6,
  body: `Days five customer invoices took to be paid: **${dayList}**.

${MADE_UP}`,
  questions: [
    {
      q: 'What is the **median** number of days?',
      answer: F.daysMedian,
      unit: 'days',
      hint: 'Sort the values and take the middle one. There are five, so it is the third.',
      explain: `${F.daysMedian}. Sorted: ${dayList}. The middle (third) value is ${F.daysMedian}. The tutor's ${F.tutorMidRange} was the midpoint of the range.`,
    },
    {
      q: `The mean is ${F.daysMean} days. How many of the ${DAYS.length} invoices took **longer than the mean** to be paid?`,
      answer: F.daysAboveMean,
      unit: 'invoices',
      explain: `${F.daysAboveMean}: only the invoice paid after ${Math.max(...DAYS)} days. One late payer pulls the mean above almost every value, which is why the median often describes a typical invoice better.`,
    },
    {
      q: `A sixth invoice was paid after **${EXTRA} days**. What is the **median** of the six now?`,
      answer: F.sixMedian,
      tolerance: 0.01,
      unit: 'days',
      hint: 'With six values there are two in the middle. Take the number halfway between them.',
      explain: `${F.sixMedian}. Sorted: ${SIX_SORTED.join(', ')}. The two middle values are ${sixMiddle[0]} and ${sixMiddle[1]}, and halfway between them is ${F.sixMedian}.`,
    },
    {
      q: 'And the **mean** of the six?',
      answer: F.sixMean,
      tolerance: 0.01,
      unit: 'days',
      hint: 'Add all six and divide by 6.',
      explain: `${F.sixMean}. The total is ${F.sixTotal}, and ${F.sixTotal} ÷ 6 = ${F.sixMean}.`,
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: learn the close manual by Thursday',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **month-end close** is the work of checking and finishing a month's accounts before they are reported. A **journal entry** is a record that moves an amount between accounts in the books, for example to correct a mistake.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, senior accountant at ${FIRM} (a made-up accounting firm)\n\n"Welcome to the team! By Thursday, please get comfortable with our month-end close manual. On Friday you'll prepare the journal entries for one client's close with me."`,
  start: 'start',
  nodes: {
    start: {
      text: 'The manual is 40 pages long and dense. Your firm has an approved AI tool. What do you do first?',
      choices: [
        { label: 'Ask the AI to prepare Friday\'s journal entries now, so you can skip the manual', explain: `${MANAGER} asked you to learn the rules. Entries you can't check are a risk with your name on them, and on Friday you would know no more than today.` },
        { label: 'Paste the manual into a free AI app on your phone, which is quicker', explain: 'That is not the tool your firm approved, and the manual is an internal document. Rule 1 and rule 2 from Start here both apply.' },
        { label: 'Check your firm\'s AI rules: may this internal manual go into the approved tool?', to: 'rules', explain: 'The manual is an internal document. The rules decide whether it may go in, before anything else.' },
      ],
    },
    rules: {
      text: 'The AI page on the intranet says internal documents may go into the approved tool, but no client names, account numbers or client figures. The manual has none. What do you ask the tool?',
      choices: [
        { label: '"Tell me everything I need to know, so I don\'t have to read it."', explain: 'You would be trusting a summary you have nothing to check against, and learning very little. That is handing over the work, not being taught.' },
        { label: '"Explain the manual\'s main rules for someone new to month-end close, and name the section each one comes from."', to: 'explained', explain: 'Your level, plain words, and a section for every rule, so you can check each one.' },
      ],
    },
    explained: {
      text: `The tool explains five rules, each with a section number. One says: *"A manager approves a journal entry only when it is over ${usd(F.approvalThresholdAi)} (section 4.2)."* What next?`,
      choices: [
        { label: 'Copy the five rules into your notes: each has a section number, so they are right', explain: 'A section number can be made up, or point to a section that says something else. It only helps once you open it.' },
        { label: 'Open section 4.2 of the manual and read it', to: 'check', explain: 'The section number is a claim. Check it.' },
      ],
    },
    check: {
      text: `Section 4.2 says a manager approves every journal entry over **${usd(F.approvalThresholdManual)}**, not ${usd(F.approvalThresholdAi)}. The tool was wrong. What now?`,
      choices: [
        { label: 'Give up on AI for this: one wrong rule means it is useless', explain: 'One wrong line tells you to check every rule, not to throw the tool away. NIST notes people can be unnecessarily wary of AI tools and miss what they are good for.' },
        { label: `Fix your note to ${usd(F.approvalThresholdManual)}, then check the other four rules the same way`, to: 'explain-back', explain: 'Fix the claim from the source, then check the rest, because one made-up rule means there could be others.' },
      ],
    },
    'explain-back': {
      text: 'All five rules are checked against the manual, and one is fixed. It is Wednesday. How do you make sure you understand the rules, not just have notes about them?',
      choices: [
        { label: 'Read the AI\'s summary a few more times', explain: 'Rereading feels like learning, but it doesn\'t show whether you could use the rules on your own.' },
        { label: 'Explain the rules back in your own words, and ask the tool to quiz you on tricky cases, one at a time', to: 'thursday', explain: 'Explaining back and answering questions without looking show you exactly what you don\'t know yet.' },
      ],
    },
    thursday: {
      text: `The quiz showed two cases you got wrong; you looked both up in the manual. Thursday, you meet ${MANAGER}. What do you bring?`,
      choices: [
        { label: 'Your own one-page notes with section numbers, the error you caught, and the two questions you still have', to: 'done' },
        { label: 'A message: "The AI quizzed me and says I\'m ready."', to: 'not-ready' },
      ],
    },
    'not-ready': {
      text: `A quiz score from the tool is not proof of anything to ${MANAGER}, and it hides what you checked and what you still don't know. Start the ticket again and bring something that shows your own understanding.`,
      end: 'retry',
    },
    done: {
      text: `${MANAGER} goes through your notes and answers your two questions. On Friday you prepare the entries with her, and the approval rule is right: a manager approves every entry over ${usd(F.approvalThresholdManual)}. **What made it work:** the AI explained and quizzed you, the manual decided, and you did the thinking.`,
      end: true,
    },
  },
  sources: coreStep('ticket').sources,
};

const buildIt = {
  ...coreStep('build-it'),
  body: swapText(coreStep('build-it').body, [
    ['It helps with the use case you build in Tutorial 6.', 'It helps with the use case you build in Tutorial 7.'],
  ]),
};

export default editionOf(core, {
  replace: {
    'check-the-ai': checkTheAi,
    'check-the-numbers': checkTheNumbers,
    ticket,
    'build-it': buildIt,
  },
});
