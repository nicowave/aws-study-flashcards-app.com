// Tutorial 7 of Working with AI: Finance Edition: the core's show-it piece
// (../../working-with-ai/tutorials/06-make-the-case.js), renumbered to come after the edition's
// own sector tutorial (numbers-you-sign-off-on, Tutorial 6). Same file name as the core's; never
// edit the core file for the edition: swap a step here by its core id instead.
//
// Swaps only where the examples need them. The core's worked case (Theo at a made-up foundation,
// summarizing grantee progress reports for a review panel) becomes Idris at a made-up insurer,
// summarizing closed property claim files for the claims quality panel, with the very same
// measurements (so FACTS is the core's): the one-page-case example, time-saved, the two worked
// sentences in checks-and-people (and payments added to what stays human), check-the-ai and
// write-the-summary. The ticket, a clinic group's billing office with patient details, becomes a
// made-up distributor's accounts payable team drafting first replies to suppliers' questions
// about when their invoices will be paid (the tool never approves, releases or changes a
// payment). Build it adds the sector tutorial to the "finished the course" line, and the template
// names this edition and Tutorial 7. The other read steps, the quiz and the flashcards are
// sector-neutral and stay.
//
// No outside facts (the core has none either). Every organization, person and figure here is made
// up and labelled so; the AI answers were written in advance for this lesson.
import core, { FACTS as CORE_FACTS } from '../../working-with-ai/tutorials/06-make-the-case';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`06-make-the-case finance edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The core's measurements, unchanged: only the setting around them is swapped
export const FACTS = CORE_FACTS;
const F = FACTS;

// The worked case: Idris, a claims quality analyst at Corriveen Insurance (made up)
const INSURER = 'Corriveen Insurance';
const PERSON = 'Idris';
const MANAGER = 'Henrietta';
// The ticket: the accounts payable team at Larchholt Distribution (made up)
const DISTRIBUTOR = 'Larchholt Distribution';
const AP_MANAGER = 'Winifred';

const sum = (xs) => xs.reduce((n, x) => n + x, 0);
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

const TIMES_TABLE = mdTable(
  ['File', 'The usual way (minutes)', 'File', 'Approved tool + full check (minutes)'],
  F.todayTimes.map((t, i) => [`A${i + 1}`, t, `B${i + 1}`, F.trialTimes[i]]),
);

// The AI-drafted business case, written in advance for this lesson
const DRAFT = [
  { text: `Problem: claims quality analysts write a summary of each closed property claim file for the quality panel, about ${F.reportsPerMonth} files a month.` },
  { text: `Today: each summary takes about ${F.todayAvg} minutes, measured over five files.` },
  { text: 'Pilot: for one month, the approved AI tool drafts each summary, and the analyst checks it against the claim file.' },
  { text: `With AI, each summary takes ${F.aiDraftMinutes} minutes instead of ${F.todayAvg}, saving ${F.aiClaimSaved} minutes a file.`, wrong: true, reason: 0, explain: `${F.aiDraftMinutes} minutes is only the time the tool takes to write. ${PERSON}'s trial timed the whole job, removing private details and checking the draft included: ${F.trialAvg} minutes, a saving of ${F.savedPerReport} minutes a file, not ${F.aiClaimSaved}. A saving that leaves out the review leaves out the person.` },
  { text: 'Industry studies show AI tools double the productivity of office staff.', wrong: true, reason: 0, explain: 'No study is named, and none was given to the tool: it produced a figure that sounds like research. Even a real study about other organizations would not tell your manager about this task. Your own measurement is the evidence; leave out any figure you can\'t trace to a source.' },
  { text: 'With the time saved, the claims team can cut two analyst jobs.', wrong: true, reason: 1, explain: `The trial points to about ${F.savedPerMonthHours} hours a month, and a pilot is a test, not a decision about anyone's job. The case is about giving people time for the work only they can do. A claim like this also makes colleagues fear the tool, and the pilot fail.` },
  { text: 'The AI\'s summaries will be accurate and error-free.', wrong: true, reason: 1, explain: `In the trial, ${PERSON} corrected something in ${F.corrected} of the ${F.trialReports} drafts. Nobody can promise an AI tool will make no mistakes; that is why a person checks every summary.` },
  { text: 'To save more time, the summaries can go straight to the quality panel without a review.', wrong: true, reason: 2, explain: 'The check is what makes the pilot safe, and it is in the insurer\'s AI rules. A summary with a wrong amount or date would reach the people who judge how claims were handled.' },
  { text: 'Claim files go only into the approved tool, with policyholders\' names, bank details and contact details removed first.' },
  { text: 'Success: the minutes per summary and the number of corrections, tracked for the whole month.' },
  { text: 'Decisions on claims and payments stay with the claims team and the quality panel.' },
];

const coreOnePage = coreStep('one-page-case');
const onePageCase = {
  ...coreOnePage,
  body: swapText(coreOnePage.body, [
    ['"draft the first summary of each progress report"', '"draft the first summary of each closed claim file"'],
  ]),
};

const timeSaved = {
  ...coreStep('time-saved'),
  body: `**The case:** ${PERSON}, a claims quality analyst at ${INSURER} (a made-up insurer), summarizes each closed property claim file for the claims quality panel, the group that reviews how claims were handled, about **${F.reportsPerMonth} files a month**. He timed five files the usual way (A1 to A5). Then, with his manager's agreement and as the insurer's AI rules allow, he tried the approved tool on five other files (B1 to B5), timing everything from opening the file to a checked summary. He corrected something in **${F.corrected} of the ${F.trialReports}** drafts.

${TIMES_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'What is the average time per file **the usual way**, in minutes?',
      answer: F.todayAvg,
      unit: 'minutes',
      hint: 'Add the five times in the second column and divide by 5.',
      explain: `${F.todayTimes.join(' + ')} = ${sum(F.todayTimes)}, and ${sum(F.todayTimes)} ÷ 5 = ${F.todayAvg} minutes.`,
    },
    {
      q: 'What is the average time per file with **the approved tool and the full check**, in minutes?',
      answer: F.trialAvg,
      unit: 'minutes',
      hint: 'The same with the last column.',
      explain: `${F.trialTimes.join(' + ')} = ${sum(F.trialTimes)}, and ${sum(F.trialTimes)} ÷ 5 = ${F.trialAvg} minutes. That includes the check: the time it really takes.`,
    },
    {
      q: 'How many minutes does the new way save per file?',
      answer: F.savedPerReport,
      unit: 'minutes',
      explain: `${F.todayAvg} − ${F.trialAvg} = ${F.savedPerReport} minutes a file.`,
    },
    {
      q: `At ${F.reportsPerMonth} files a month, how many **hours** a month is that?`,
      answer: F.savedPerMonthHours,
      unit: 'hours',
      hint: 'Minutes saved per file × files a month, then divide by 60.',
      explain: `${F.savedPerReport} × ${F.reportsPerMonth} = ${F.savedPerMonthMinutes} minutes, and ${F.savedPerMonthMinutes} ÷ 60 = ${F.savedPerMonthHours} hours a month. Useful time, and nowhere near a job.`,
    },
    {
      q: `An AI-drafted case says each file takes ${F.aiDraftMinutes} minutes with AI (the tool's writing time only). By how many **hours** a month does that overstate the saving?`,
      answer: F.overstatedHours,
      tolerance: 0.05,
      unit: 'hours',
      hint: `Its saving per file is ${F.todayAvg} − ${F.aiDraftMinutes}. Compare it with the measured saving, per file, then for the month.`,
      explain: `It claims ${F.aiClaimSaved} minutes a file, ${F.aiClaimSaved - F.savedPerReport} more than measured. × ${F.reportsPerMonth} = ${(F.aiClaimSaved - F.savedPerReport) * F.reportsPerMonth} minutes = ${F.overstatedHours} hours a month that would never appear: it claims ${F.aiClaimMonthHours} hours, the trial shows ${F.savedPerMonthHours}.`,
    },
  ],
};

const coreChecks = coreStep('checks-and-people');
const checksAndPeople = {
  ...coreChecks,
  body: swapText(coreChecks.body, [
    ['"Theo reads every summary against its report before it goes to the panel"', '"The analyst reads every summary against its claim file before it goes to the quality panel"'],
    ['Funding, hiring, refunds, exceptions to the rules,', 'Paying or refusing a claim, approving, releasing or changing any payment, hiring, refunds, exceptions to the rules,'],
    ['"We stop if a summary with a wrong figure reaches the panel,', '"We stop if a summary with a wrong figure reaches the quality panel,'],
  ]),
};

const checkTheAi = {
  ...coreStep('check-the-ai'),
  body: `**What you know:** ${PERSON} asked the approved tool to turn his notes into a one-page business case for ${MANAGER}, his manager at ${INSURER}. His notes had his measurements: about ${F.todayAvg} minutes per summary today, ${F.trialAvg} minutes with the tool and his full check, corrections in ${F.corrected} of ${F.trialReports} trial drafts, about ${F.reportsPerMonth} files a month. The insurer's AI rules say a person reviews AI output before it is used, and policyholders' names, bank details and contact details never go into the tool.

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
- the problem, and how long it takes **today** (**${F.todayAvg} minutes** a file);
- what the trial measured (**${F.trialAvg} minutes** with the full check, or about **${F.savedPerMonthHours} hours** a month saved);
- the **pilot**, in the **approved** tool;
- that a person **checks** every summary before the quality panel sees it;
- what stays human (**decisions** on claims and payments);
- how success is **measured** or tracked.

Leave out the ${F.aiDraftMinutes}-minute figure, the "industry studies", the jobs and "error-free".`,
  mustUse: coreSummary.mustUse.map((m) => (m.label !== 'what stays human (the panel\'s decisions)' ? m : {
    any: ['decide*', 'decision*', 'stay* with', 'remain* with', 'up to the claims team', 'up to the panel'],
    label: 'what stays human (decisions on claims and payments)',
  })),
  avoid: coreSummary.avoid.map((a) => (!a.any.includes('fewer program officers') ? a : {
    ...a,
    any: ['cut two', 'cut* jobs', 'cut* a job', 'cut* roles', 'cut* a role', 'cut* two jobs', 'job cut*', 'fewer staff', 'fewer analysts', 'replace analyst*', 'replace two', 'lay off', 'layoff*'],
  })).map((a) => (!a.any.includes('can go straight to the panel') ? a : {
    ...a,
    any: ['skip* the review', 'skip* review', 'skip* the check*', 'no need to review', 'no need to check', 'no review needed', 'straight to the panel', 'straight to the quality panel'],
    why: 'A person checks every summary before the quality panel sees it. Keep the check in.',
  })),
  model: `Claims quality analysts spend about ${F.todayAvg} minutes summarizing each closed property claim file for the quality panel, around ${F.reportsPerMonth} files a month. In a trial on five files in our approved AI tool, a draft plus my full check took ${F.trialAvg} minutes, so a one-month pilot could save about ${F.savedPerMonthHours} hours a month for the files that need a closer look. I check every summary against its claim file before the quality panel sees it; in the trial I corrected something in ${F.corrected} of the ${F.trialReports} drafts. Policyholders' names, bank details and contact details are removed before anything goes in, and decisions on claims and payments stay with the claims team and the panel. We will track the minutes per summary and the corrections, and stop if the drafts need more fixing than they save.`,
};
if (!writeTheSummary.mustUse.some((m) => m.label === 'what stays human (decisions on claims and payments)')
  || !writeTheSummary.avoid.some((a) => a.any.includes('fewer analysts'))
  || !writeTheSummary.avoid.some((a) => a.any.includes('straight to the quality panel'))) {
  throw new Error('06-make-the-case finance edition: a write-the-summary rule to swap was not found');
}

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: your manager reads the case',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

**Accounts payable** is the team that pays the organization's suppliers.

${MADE_UP}`,
  ticket: `**From:** ${AP_MANAGER}, accounts payable manager at ${DISTRIBUTOR} (a made-up wholesale distributor)\n\n"I read your one-page case for using our approved AI tool to draft first replies to suppliers asking when their invoices will be paid. Walk me through it on Thursday. I'll have questions."`,
  start: 'numbers',
  nodes: {
    numbers: {
      text: `${AP_MANAGER} opens with: "Where does your time saving come from?"`,
      choices: [
        { label: 'The tool\'s maker says it saves most of the time on email', explain: 'A maker\'s claim is not a measurement of your team\'s replies, and you can\'t explain how it was worked out. Use your own figures.' },
        { label: 'Say it is obvious: the AI writes much faster than we do', explain: 'Writing speed is not the task. The reply still has to be checked, and the check takes time. "Obvious" is not evidence.' },
        { label: 'Show your own timing: ten replies the usual way, then ten made-up practice questions with the AI draft and your full check, clock running for both', to: 'jobs', explain: 'Your own figures, measured the same way both times, with the check counted. She can ask how you got every number.' },
      ],
    },
    jobs: {
      text: '"Good. So if it\'s that much faster, could we stop bringing in the temporary help at month-end?"',
      choices: [
        { label: 'Yes: the AI can take over that work', explain: 'Ten practice replies can\'t show that, and the case is about a task, not a role. Promising to replace someone turns a small, safe pilot into a decision about a person.' },
        { label: 'Say the pilot measures time per reply, not staffing: the saved time goes to the backlog of supplier questions, and decisions about roles are hers, on far more than a month of figures', to: 'data', explain: 'Honest about what the pilot can show, and clear about who decides about people.' },
      ],
    },
    data: {
      text: '"Supplier emails are full of bank details and invoice amounts, and some ask us to change where we pay them. How is that safe?"',
      choices: [
        { label: 'The tool is secure: you asked it, and it said so', explain: 'A tool saying it is safe is a claim, not a policy. The answer comes from the employer\'s rules and the people who own them.' },
        { label: 'Only the approved tool; supplier names, bank details and amounts are replaced with placeholders before anything goes in; the tool only drafts replies and never approves, releases or changes a payment; requests to change bank details stay out of the pilot and follow the team\'s usual checks; and you have asked the controller (who runs the accounting team) to confirm before the pilot starts', to: 'scale', explain: 'The approved tool, what goes in and what never does, payments kept with people, and the person who confirms it. Her second fear is answered.' },
      ],
    },
    scale: {
      text: '"Fine. Then let\'s roll it out to all twelve people in finance next week."',
      choices: [
        { label: 'Agree: everyone starts on Monday', to: 'too-wide' },
        { label: 'Suggest two people for one month, every reply checked before it is sent, the minutes and corrections tracked, a stop rule agreed now, and a review with her at the end', to: 'done', explain: 'Small, checked and measured: a pilot that can teach the team something, and stop if it should.' },
      ],
    },
    'too-wide': {
      text: 'In the first week, twelve people use the tool in twelve ways. Two paste a supplier\'s full bank details before anyone has shown them the placeholders, and nobody is counting minutes or corrections, so at the end of the month nobody can say whether it helped. Start the ticket again and keep the pilot small.',
      end: 'retry',
    },
    done: {
      text: `${AP_MANAGER} agrees to a one-month pilot with two people, signs off the stop rule, and puts the review in her calendar. **What made it work:** your own measurements, the check counted in the time, the suppliers' details kept out, every payment decision left with people, and a pilot small enough to say yes to.`,
      end: true,
    },
  },
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['how to keep a person in charge and private information out, and now how to show your manager',
      'how to keep a person in charge and private information out, how to check the figures you sign off on, and now how to show your manager'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 6)', '(Working with AI: Finance Edition, Tutorial 7)'],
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
