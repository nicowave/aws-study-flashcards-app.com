// Tutorial 7 of Working with AI: Tech Edition: the core's show-it piece
// (../../working-with-ai/tutorials/06-make-the-case.js), renumbered to come after the edition's
// own sector tutorial (tickets-specs-and-code, Tutorial 6). Same file name as the core's; never
// edit the core file for the edition: swap a step here by its core id instead.
//
// Swaps only where the examples need them. The core's worked case (Theo at a made-up foundation,
// summarizing grantee progress reports for a review panel) becomes Evander, a technical writer at a
// made-up software company, drafting the help article update for each feature that ships, with
// the very same measurements (so FACTS is the core's): the one-page-case example, time-saved, the
// worked sentences in checks-and-people (with publishing, running code and production added to
// what stays human), check-the-ai and write-the-summary. The ticket, a clinic group's billing
// office with patient details, becomes a made-up medical supply company's service desk drafting
// first replies to employees' how-to tickets (the tool never changes an account, runs a fix or
// touches a system). Build it adds the sector tutorial to the "finished the course" line, and the
// template names this edition and Tutorial 7. The other read steps, the quiz and the flashcards
// are sector-neutral and stay.
//
// No outside facts (the core has none either). Every organization, person and figure here is made
// up and labelled so; the AI answers were written in advance for this lesson.
import core, { FACTS as CORE_FACTS } from '../../working-with-ai/tutorials/06-make-the-case';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`06-make-the-case tech edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The core's measurements, unchanged: only the setting around them is swapped
export const FACTS = CORE_FACTS;
const F = FACTS;

// The worked case: Evander, a technical writer at Mossgarth Software (made up)
const COMPANY = 'Mossgarth Software';
const PERSON = 'Evander';
const MANAGER = 'Cosimo';
// The ticket: the service desk at Cindermoss Medical Supply (made up)
const SUPPLY = 'Cindermoss Medical Supply';
const DESK_MANAGER = 'Hildegard';

const sum = (xs) => xs.reduce((n, x) => n + x, 0);
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

const TIMES_TABLE = mdTable(
  ['Article', 'The usual way (minutes)', 'Article', 'Approved tool + full check (minutes)'],
  F.todayTimes.map((t, i) => [`A${i + 1}`, t, `B${i + 1}`, F.trialTimes[i]]),
);

// The AI-drafted business case, written in advance for this lesson
const DRAFT = [
  { text: `Problem: the technical writer updates a help article for each feature that ships, about ${F.reportsPerMonth} articles a month.` },
  { text: `Today: each first draft takes about ${F.todayAvg} minutes, measured over five articles.` },
  { text: 'Pilot: for one month, the approved AI tool drafts each update from the feature\'s spec, and the writer checks it against the spec and the product.' },
  { text: `With AI, each draft takes ${F.aiDraftMinutes} minutes instead of ${F.todayAvg}, saving ${F.aiClaimSaved} minutes an article.`, wrong: true, reason: 0, explain: `${F.aiDraftMinutes} minutes is only the time the tool takes to write. ${PERSON}'s trial timed the whole job, checking every step against the product included: ${F.trialAvg} minutes, a saving of ${F.savedPerReport} minutes an article, not ${F.aiClaimSaved}. A saving that leaves out the review leaves out the person.` },
  { text: 'Industry studies show AI tools double the productivity of technical writers.', wrong: true, reason: 0, explain: 'No study is named, and none was given to the tool: it produced a figure that sounds like research. Even a real study about other companies would not tell your manager about this task. Your own measurement is the evidence; leave out any figure you can\'t trace to a source.' },
  { text: 'With the time saved, the docs team can cut two writer jobs.', wrong: true, reason: 1, explain: `The trial points to about ${F.savedPerMonthHours} hours a month, and a pilot is a test, not a decision about anyone's job. The case is about giving people time for the work only they can do. A claim like this also makes colleagues fear the tool, and the pilot fail.` },
  { text: 'The AI\'s drafts will be accurate and error-free.', wrong: true, reason: 1, explain: `In the trial, ${PERSON} corrected something in ${F.corrected} of the ${F.trialReports} drafts. Nobody can promise an AI tool will make no mistakes; that is why a person checks every draft.` },
  { text: 'To save more time, the drafts can be published to the help center without a review.', wrong: true, reason: 2, explain: 'The check is what makes the pilot safe, and it is in the company\'s AI rules. An article with a wrong step, or a feature the product doesn\'t have, would reach every customer who reads the help center.' },
  { text: 'Specs go only into the approved tool, as the company\'s AI rules allow, with customer names and screenshots of customer data removed first.' },
  { text: 'Success: the minutes per article and the number of corrections, tracked for the whole month.' },
  { text: 'What gets published, and when, stays with the product owner.' },
];

const coreOnePage = coreStep('one-page-case');
const onePageCase = {
  ...coreOnePage,
  body: swapText(coreOnePage.body, [
    ['"draft the first summary of each progress report"', '"draft the first version of each help article update"'],
  ]),
};

const timeSaved = {
  ...coreStep('time-saved'),
  body: `**The case:** ${PERSON}, a technical writer at ${COMPANY} (a made-up software company), updates a help article for each feature that ships, about **${F.reportsPerMonth} articles a month**. A **help article** is a page that tells customers how to use part of the product; a **spec** (short for specification) is the document that says what a feature does. He timed five first drafts the usual way (A1 to A5). Then, with his manager's agreement and as the company's AI rules allow, he tried the approved tool on five other articles (B1 to B5), timing everything from opening the spec to a checked draft. He corrected something in **${F.corrected} of the ${F.trialReports}** drafts.

${TIMES_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'What is the average time per article **the usual way**, in minutes?',
      answer: F.todayAvg,
      unit: 'minutes',
      hint: 'Add the five times in the second column and divide by 5.',
      explain: `${F.todayTimes.join(' + ')} = ${sum(F.todayTimes)}, and ${sum(F.todayTimes)} ÷ 5 = ${F.todayAvg} minutes.`,
    },
    {
      q: 'What is the average time per article with **the approved tool and the full check**, in minutes?',
      answer: F.trialAvg,
      unit: 'minutes',
      hint: 'The same with the last column.',
      explain: `${F.trialTimes.join(' + ')} = ${sum(F.trialTimes)}, and ${sum(F.trialTimes)} ÷ 5 = ${F.trialAvg} minutes. That includes the check: the time it really takes.`,
    },
    {
      q: 'How many minutes does the new way save per article?',
      answer: F.savedPerReport,
      unit: 'minutes',
      explain: `${F.todayAvg} − ${F.trialAvg} = ${F.savedPerReport} minutes an article.`,
    },
    {
      q: `At ${F.reportsPerMonth} articles a month, how many **hours** a month is that?`,
      answer: F.savedPerMonthHours,
      unit: 'hours',
      hint: 'Minutes saved per article × articles a month, then divide by 60.',
      explain: `${F.savedPerReport} × ${F.reportsPerMonth} = ${F.savedPerMonthMinutes} minutes, and ${F.savedPerMonthMinutes} ÷ 60 = ${F.savedPerMonthHours} hours a month. Useful time, and nowhere near a job.`,
    },
    {
      q: `An AI-drafted case says each article takes ${F.aiDraftMinutes} minutes with AI (the tool's writing time only). By how many **hours** a month does that overstate the saving?`,
      answer: F.overstatedHours,
      tolerance: 0.05,
      unit: 'hours',
      hint: `Its saving per article is ${F.todayAvg} − ${F.aiDraftMinutes}. Compare it with the measured saving, per article, then for the month.`,
      explain: `It claims ${F.aiClaimSaved} minutes an article, ${F.aiClaimSaved - F.savedPerReport} more than measured. × ${F.reportsPerMonth} = ${(F.aiClaimSaved - F.savedPerReport) * F.reportsPerMonth} minutes = ${F.overstatedHours} hours a month that would never appear: it claims ${F.aiClaimMonthHours} hours, the trial shows ${F.savedPerMonthHours}.`,
    },
  ],
};

const coreChecks = coreStep('checks-and-people');
const checksAndPeople = {
  ...coreChecks,
  body: swapText(coreChecks.body, [
    ['"Theo reads every summary against its report before it goes to the panel"', '"The writer checks every draft against the spec and the product before it goes to the product owner"'],
    ['Funding, hiring, refunds, exceptions to the rules,', 'What gets published, running code or changing production (the live systems customers use), hiring, refunds, exceptions to the rules,'],
    ['"We stop if a summary with a wrong figure reaches the panel,', '"We stop if a draft with a wrong step reaches the product owner,'],
  ]),
};

const checkTheAi = {
  ...coreStep('check-the-ai'),
  body: `**What you know:** ${PERSON} asked the approved tool to turn his notes into a one-page business case for ${MANAGER}, his manager at ${COMPANY}. His notes had his measurements: about ${F.todayAvg} minutes per draft today, ${F.trialAvg} minutes with the tool and his full check, corrections in ${F.corrected} of ${F.trialReports} trial drafts, about ${F.reportsPerMonth} articles a month. The company's AI rules say specs may go into the approved tool, a person reviews AI output before it is used, and customer data never goes into the tool.

${MADE_UP}`,
  task: `Here is the case the tool drafted, **written in advance for this lesson**. It reads well, and **five lines must not go to ${MANAGER}**. Mark them and choose why each one is wrong.`,
  lines: DRAFT,
  success: `Two figures that weren't ${PERSON}'s, two claims no pilot can back, and a review quietly dropped. Each one would have made a careful manager say no. The lines that are left (the problem, the measurement, the pilot, the rules, the measures, the decisions that stay with people) are exactly what earns a yes. Next, write the summary that goes at the top.`,
};

const coreSummary = coreStep('write-the-summary');
const writeTheSummary = {
  ...coreSummary,
  body: `Rewrite the summary of ${PERSON}'s case for ${MANAGER}, using only his own measurements.

${MADE_UP}`,
  source: DRAFT.map((l) => l.text).join(' '),
  task: `In three to five sentences, say:
- the problem, and how long it takes **today** (**${F.todayAvg} minutes** an article);
- what the trial measured (**${F.trialAvg} minutes** with the full check, or about **${F.savedPerMonthHours} hours** a month saved);
- the **pilot**, in the **approved** tool;
- that a person **checks** every draft before the product owner sees it;
- what stays human (the product owner **decides** what is published);
- how success is **measured** or tracked.

Leave out the ${F.aiDraftMinutes}-minute figure, the "industry studies", the jobs and "error-free".`,
  mustUse: coreSummary.mustUse.map((m) => (m.label !== 'what stays human (the panel\'s decisions)' ? m : {
    any: ['decide*', 'decision*', 'stay* with', 'remain* with', 'up to the product owner'],
    label: 'what stays human (the product owner decides what is published)',
  })),
  avoid: coreSummary.avoid.map((a) => (!a.any.includes('fewer program officers') ? a : {
    ...a,
    any: ['cut two', 'cut* jobs', 'cut* a job', 'cut* roles', 'cut* a role', 'cut* two jobs', 'job cut*', 'fewer staff', 'fewer writers', 'replace writer*', 'replace two', 'lay off', 'layoff*'],
  })).map((a) => (!a.any.includes('can go straight to the panel') ? a : {
    ...a,
    // Only phrases that drop the check: an honest case says "nothing is published without a review",
    // and the check can't tell a "nothing" from an "anything"
    any: ['skip* the review', 'skip* review', 'skip* the check*', 'no need to review', 'no need to check', 'no review needed', 'straight to the help center', 'can be published to the help center'],
    why: 'A person checks every draft before the product owner sees it, and nothing is published without that check. Keep the check in.',
  })),
  model: `I spend about ${F.todayAvg} minutes on the first draft of each help article update, around ${F.reportsPerMonth} articles a month. In a trial on five articles in our approved AI tool, a draft plus my full check took ${F.trialAvg} minutes, so a one-month pilot could save about ${F.savedPerMonthHours} hours a month for trying out each new feature before I write about it. I check every draft against the spec and the product before the product owner sees it; in the trial I corrected something in ${F.corrected} of the ${F.trialReports} drafts. Customer names and screenshots of customer data are removed before anything goes in, and the product owner decides what is published. We will track the minutes per article and the corrections, and stop if the drafts need more fixing than they save.`,
};
if (!writeTheSummary.mustUse.some((m) => m.label === 'what stays human (the product owner decides what is published)')
  || !writeTheSummary.avoid.some((a) => a.any.includes('fewer writers'))
  || !writeTheSummary.avoid.some((a) => a.any.includes('straight to the help center'))) {
  throw new Error('06-make-the-case tech edition: a write-the-summary rule to swap was not found');
}

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: your manager reads the case',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **service desk** is the team employees contact when something on their computer or account doesn't work; each request is a **ticket**. An **access request** is a ticket asking to be let into a system.

${MADE_UP}`,
  ticket: `**From:** ${DESK_MANAGER}, service desk manager at ${SUPPLY} (a made-up company that supplies hospitals)\n\n"I read your one-page case for using our approved AI tool to draft first replies to employees' how-to tickets. Walk me through it on Thursday. I'll have questions."`,
  start: 'numbers',
  nodes: {
    numbers: {
      text: `${DESK_MANAGER} opens with: "Where does your time saving come from?"`,
      choices: [
        { label: 'The tool\'s maker says it saves most of the time on tickets', explain: 'A maker\'s claim is not a measurement of your team\'s replies, and you can\'t explain how it was worked out. Use your own figures.' },
        { label: 'Say it is obvious: the AI writes much faster than we do', explain: 'Writing speed is not the task. The reply still has to be checked, and the check takes time. "Obvious" is not evidence.' },
        { label: 'Show your own timing: ten replies the usual way, then ten made-up practice tickets with the AI draft and your full check, clock running for both', to: 'jobs', explain: 'Your own figures, measured the same way both times, with the check counted. She can ask how you got every number.' },
      ],
    },
    jobs: {
      text: '"Good. So if it\'s that much faster, could we stop paying the contractor who covers the night shift?"',
      choices: [
        { label: 'Yes: the AI can take over that work', explain: 'Ten practice replies can\'t show that, and the case is about a task, not a role. Promising to replace someone turns a small, safe pilot into a decision about a person.' },
        { label: 'Say the pilot measures time per reply, not staffing: the saved time goes to the backlog of older tickets, and decisions about roles are hers, on far more than a month of figures', to: 'data', explain: 'Honest about what the pilot can show, and clear about who decides about people.' },
      ],
    },
    data: {
      text: '"Tickets are full of people\'s names and device names, and some people paste their password right in. Some are access requests. How is that safe?"',
      choices: [
        { label: 'The tool is secure: you asked it, and it said so', explain: 'A tool saying it is safe is a claim, not a policy. The answer comes from the employer\'s rules and the people who own them.' },
        { label: 'Only the approved tool; names and device names are replaced with placeholders before anything goes in; a ticket with a password, key or token in it never goes in, and that password is reset the usual way; access requests stay out of the pilot; the tool only drafts replies and never changes an account, runs a fix or touches a system; and you have asked the security team to confirm before the pilot starts', to: 'scale', explain: 'The approved tool, what goes in and what never does, every change to accounts and systems kept with people, and the people who confirm it. Her second fear is answered.' },
      ],
    },
    scale: {
      text: '"Fine. Then let\'s roll it out to the whole service desk next week."',
      choices: [
        { label: 'Agree: everyone starts on Monday', to: 'too-wide' },
        { label: 'Suggest two people for one month, every reply checked before it is sent, the minutes and corrections tracked, a stop rule agreed now, and a review with her at the end', to: 'done', explain: 'Small, checked and measured: a pilot that can teach the team something, and stop if it should.' },
      ],
    },
    'too-wide': {
      text: 'In the first week, the whole desk uses the tool in as many ways. Two people paste tickets with passwords still in them before anyone has shown them the placeholders, and nobody is counting minutes or corrections, so at the end of the month nobody can say whether it helped. Start the ticket again and keep the pilot small.',
      end: 'retry',
    },
    done: {
      text: `${DESK_MANAGER} agrees to a one-month pilot with two people, signs off the stop rule, and puts the review in her calendar. **What made it work:** your own measurements, the check counted in the time, passwords and people's details kept out, every change to accounts and systems left with people, and a pilot small enough to say yes to.`,
      end: true,
    },
  },
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['how to keep a person in charge and private information out, and now how to show your manager',
      'how to keep a person in charge and private information out, how to check the tickets, specs and code an AI drafts, and now how to show your manager'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 6)', '(Working with AI: Tech Edition, Tutorial 7)'],
    ]),
  })),
};

export default editionOf(core, {
  number: 7,
  replace: {
    'one-page-case': onePageCase,
    'time-saved': timeSaved,
    'checks-and-people': checksAndPeople,
    'check-the-ai': checkTheAi,
    'write-the-summary': writeTheSummary,
    ticket,
    'build-it': buildIt,
  },
});
