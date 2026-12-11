// Tutorial 2 of Working with AI: Nonprofit and Development Edition: the core lesson
// (../../working-with-ai/tutorials/02-learn-with-ai.js) with its examples swapped for nonprofit and
// development ones through editionOf (src/shared/edition.js). Never edit the core file for the
// edition: swap a step here by its core id instead.
//
// Swapped: the AI tutor's median (check-the-ai) and the figures recomputed after it
// (check-the-numbers) use volunteer hours at a made-up community garden instead of call lengths;
// the ticket is a made-up rural water program's procurement guide, at a field office, instead of
// a housing association's reporting guide; build-it points to Tutorial 7, where this edition
// builds the use case. The tutor request, the read steps, the explain-it-back step, the quiz and
// the flashcards are sector-neutral and stay as they are.
//
// No new outside facts: the ticket keeps the core ticket's source (NIST AI 600-1, for the same
// point about people being unnecessarily wary of AI tools). Every organization, person and figure
// here is made up and labelled so; the AI answers were written in advance for this lesson. Every
// figure the swapped steps quote is in FACTS.
import core from '../../working-with-ai/tutorials/02-learn-with-ai';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organization, people and figures in this example are made up for practice.*';
const GARDEN = 'Cindervale Community Garden';
const PROGRAMME = 'Tessaly Rural Water Program';
const MANAGER = 'Amara';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`02-learn-with-ai edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The AI tutor's example: hours given last month by five volunteers at the made-up garden
const HOURS = [3, 5, 6, 8, 43];
const EXTRA = 4; // a sixth volunteer, for the even-count question
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const SIX = [...HOURS, EXTRA];
const SIX_SORTED = [...SIX].sort((a, b) => a - b);

export const FACTS = {
  hours: HOURS,
  hoursTotal: sum(HOURS), // 65
  hoursMean: mean(HOURS), // 13
  hoursMedian: median(HOURS), // 6
  tutorMidRange: (Math.min(...HOURS) + Math.max(...HOURS)) / 2, // 23: the tutor's wrong "median"
  hoursAboveMean: HOURS.filter((h) => h > mean(HOURS)).length, // 1
  extraVolunteer: EXTRA,
  sixMedian: median(SIX), // 5.5
  sixMean: mean(SIX), // 11.5
  sixTotal: sum(SIX), // 69
  // The made-up procurement guide in the ticket, and the AI's wrong figure (US dollars)
  quoteThresholdGuide: 1000,
  quoteThresholdAi: 5000,
};
const F = FACTS;
const hourList = HOURS.join(', ');
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const sixMiddle = SIX_SORTED.slice(2, 4);

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a tutor explains the median',
  minutes: 8,
  body: `A learner asked an AI tool to explain the **median**, with an example of the hours five volunteers gave last month at the ${GARDEN}: ${hourList} hours.

${MADE_UP}`,
  task: `Here is the AI tutor's answer, **written in advance for this lesson**. It reads clearly and sounds sure throughout. **Three lines are wrong**: one gets a fact wrong, one leans on an authority you can't check, and one offers to do your thinking for you. Mark them and choose why each one is wrong.`,
  reasons: ['Gets a fact wrong', 'Claims an authority with no source you can check', 'Does your thinking for you'],
  lines: [
    { text: `Good question. The mean is the total divided by the number of values: here ${F.hoursTotal} ÷ ${HOURS.length} = ${F.hoursMean} hours.` },
    { text: 'The median is the middle value once the values are sorted from smallest to largest.' },
    { text: `To find it, add the smallest and the largest value and halve the result: (${Math.min(...HOURS)} + ${Math.max(...HOURS)}) ÷ 2 = ${F.tutorMidRange} hours.`, wrong: true, reason: 0, explain: `That is the midpoint of the range, not the median. Sorted, the hours are ${hourList}: the middle one is ${F.hoursMedian} hours. The line even contradicts the one before it, which is one way a made-up step can give itself away.` },
    { text: `One volunteer's very long month pulls the mean up, so here the mean is higher than ${HOURS.length - F.hoursAboveMean} of the ${HOURS.length} volunteers' hours.` },
    { text: 'With an even number of values, the median is halfway between the two middle ones.' },
    { text: 'Every statistics textbook and every charity regulator uses the median for volunteer hours, so you can take that as settled.', wrong: true, reason: 1, explain: '"Every textbook" and "every regulator" name nothing you can open, and "take that as settled" asks you not to look. Which figure to report depends on the question; a real source would say so, and you could read it.' },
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
  body: `Hours given last month by five volunteers at the ${GARDEN}: **${hourList}**.

${MADE_UP}`,
  questions: [
    {
      q: 'What is the **median** number of hours?',
      answer: F.hoursMedian,
      unit: 'hours',
      hint: 'Sort the values and take the middle one. There are five, so it is the third.',
      explain: `${F.hoursMedian}. Sorted: ${hourList}. The middle (third) value is ${F.hoursMedian}. The tutor's ${F.tutorMidRange} was the midpoint of the range.`,
    },
    {
      q: `The mean is ${F.hoursMean} hours. How many of the ${HOURS.length} volunteers gave **more hours than the mean**?`,
      answer: F.hoursAboveMean,
      unit: 'volunteers',
      explain: `${F.hoursAboveMean}: only the volunteer with ${Math.max(...HOURS)} hours. One long month pulls the mean above almost every value, which is why the median often describes a typical volunteer better.`,
    },
    {
      q: `A sixth volunteer gave **${EXTRA} hours**. What is the **median** of the six now?`,
      answer: F.sixMedian,
      tolerance: 0.01,
      unit: 'hours',
      hint: 'With six values there are two in the middle. Take the number halfway between them.',
      explain: `${F.sixMedian}. Sorted: ${SIX_SORTED.join(', ')}. The two middle values are ${sixMiddle[0]} and ${sixMiddle[1]}, and halfway between them is ${F.sixMedian}.`,
    },
    {
      q: 'And the **mean** of the six?',
      answer: F.sixMean,
      tolerance: 0.01,
      unit: 'hours',
      hint: 'Add all six and divide by 6.',
      explain: `${F.sixMean}. The total is ${F.sixTotal}, and ${F.sixTotal} ÷ 6 = ${F.sixMean}.`,
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: learn the procurement guide by Thursday',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, program manager at the ${PROGRAMME}'s field office in Gulu, Uganda (a made-up program)\n\n"Welcome to the team! By Thursday, please get comfortable with our procurement guide. On Friday you'll help me prepare the purchase of spare parts for the borehole pumps."`,
  start: 'start',
  nodes: {
    start: {
      text: 'The guide is 40 pages long and dense. Your team has an approved AI tool. What do you do first?',
      choices: [
        { label: 'Ask the AI to prepare Friday\'s purchase now, so you can skip the guide', explain: `${MANAGER} asked you to learn the rules. A purchase you can't check is a risk with your name on it, and on Friday you would know no more than today.` },
        { label: 'Paste the guide into a free AI app on your phone, which is quicker', explain: 'That is not the tool your organization approved, and the guide is an internal document. Rule 1 and rule 2 from Start here both apply.' },
        { label: 'Check your organization\'s AI rules: may this internal guide go into the approved tool?', to: 'rules', explain: 'The guide is an internal document. The rules decide whether it may go in, before anything else.' },
      ],
    },
    rules: {
      text: 'The AI page on the shared drive says internal documents may go into the approved tool, but nothing with community members\' names or suppliers\' bank details. The guide has none. What do you ask the tool?',
      choices: [
        { label: '"Tell me everything I need to know, so I don\'t have to read it."', explain: 'You would be trusting a summary you have nothing to check against, and learning very little. That is handing over the work, not being taught.' },
        { label: '"Explain the guide\'s main rules for someone new to procurement, and name the section each one comes from."', to: 'explained', explain: 'Your level, plain words, and a section for every rule, so you can check each one.' },
      ],
    },
    explained: {
      text: `The tool explains five rules, each with a section number. One says: *"Three written quotes from suppliers are needed only for purchases over ${usd(F.quoteThresholdAi)} (section 4.2)."* What next?`,
      choices: [
        { label: 'Copy the five rules into your notes: each has a section number, so they are right', explain: 'A section number can be made up, or point to a section that says something else. It only helps once you open it.' },
        { label: 'Open section 4.2 of the guide and read it', to: 'check', explain: 'The section number is a claim. Check it.' },
      ],
    },
    check: {
      text: `Section 4.2 says three written quotes are needed for purchases over **${usd(F.quoteThresholdGuide)}**, not ${usd(F.quoteThresholdAi)}. The tool was wrong. What now?`,
      choices: [
        { label: 'Give up on AI for this: one wrong rule means it is useless', explain: 'One wrong line tells you to check every rule, not to throw the tool away. NIST notes people can be unnecessarily wary of AI tools and miss what they are good for.' },
        { label: `Fix your note to ${usd(F.quoteThresholdGuide)}, then check the other four rules the same way`, to: 'explain-back', explain: 'Fix the claim from the source, then check the rest, because one made-up rule means there could be others.' },
      ],
    },
    'explain-back': {
      text: 'All five rules are checked against the guide, and one is fixed. It is Wednesday. How do you make sure you understand the rules, not just have notes about them?',
      choices: [
        { label: 'Read the AI\'s summary a few more times', explain: 'Rereading feels like learning, but it doesn\'t show whether you could use the rules on your own.' },
        { label: 'Explain the rules back in your own words, and ask the tool to quiz you on tricky cases, one at a time', to: 'thursday', explain: 'Explaining back and answering questions without looking show you exactly what you don\'t know yet.' },
      ],
    },
    thursday: {
      text: `The quiz showed two cases you got wrong; you looked both up in the guide. Thursday, you meet ${MANAGER}. What do you bring?`,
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
      text: `${MANAGER} goes through your notes and answers your two questions. On Friday you prepare the purchase with her, and the quote rule is right: three quotes over ${usd(F.quoteThresholdGuide)}. **What made it work:** the AI explained and quizzed you, the guide decided, and you did the thinking.`,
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
