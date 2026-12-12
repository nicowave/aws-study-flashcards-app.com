// Tutorial 7 of Working with AI: Data Edition: the core's show-it piece
// (../../working-with-ai/tutorials/06-make-the-case.js), renumbered to come after the edition's
// own sector tutorial (formulas-queries-and-dashboards, Tutorial 6). Same file name as the core's;
// never edit the core file for the edition: swap a step here by its core id instead.
//
// Swaps only where the examples need them. The core's worked case (Theo at a made-up foundation,
// summarizing grantee progress reports for a review panel) becomes Ingram, a monitoring and
// evaluation officer at a made-up community health program, drafting the narrative summary of
// each site's monthly monitoring report, with the very same measurements (so FACTS is the core's):
// the one-page-case example, time-saved, the worked sentences in checks-and-people (with
// publishing a report or dashboard and changing source data added to what stays human),
// check-the-ai and write-the-summary. The ticket, a clinic group's billing office with patient
// details, becomes a made-up grocery chain's sales reporting team drafting the weekly sales
// commentary for store managers (the tool never publishes, emails or changes a figure). Build it
// adds the sector tutorial to the "finished the course" line, and the template names this edition
// and Tutorial 7. The other read steps, the quiz and the flashcards are sector-neutral and stay.
//
// No outside facts (the core has none either). Every organization, person and figure here is made
// up and labelled so; the AI answers were written in advance for this lesson. The small-group
// rule is the made-up program's own rule, not a description of a real one.
import core, { FACTS as CORE_FACTS } from '../../working-with-ai/tutorials/06-make-the-case';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`06-make-the-case data edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The core's measurements, unchanged: only the setting around them is swapped
export const FACTS = CORE_FACTS;
const F = FACTS;

// The worked case: Ingram, an M&E officer at Glenwhistle Community Health Program (made up)
const PROGRAM = 'Glenwhistle Community Health Program';
const PERSON = 'Ingram';
const MANAGER = 'Fitzroy';
const SMALL_GROUP = 10; // the program's own rule: no figure about fewer people than this (made up)
// The ticket: the sales reporting team at Ottercombe Markets (made up)
const CHAIN = 'Ottercombe Markets';
const REPORTING_MANAGER = 'Gwendolen';

const sum = (xs) => xs.reduce((n, x) => n + x, 0);
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

const TIMES_TABLE = mdTable(
  ['Report', 'The usual way (minutes)', 'Report', 'Approved tool + full check (minutes)'],
  F.todayTimes.map((t, i) => [`R${i + 1}`, t, `S${i + 1}`, F.trialTimes[i]]),
);

// The AI-drafted business case, written in advance for this lesson
const DRAFT = [
  { text: `Problem: the M&E officer writes the narrative summary of each site's monthly monitoring report, about ${F.reportsPerMonth} reports a month.` },
  { text: `Today: each summary takes about ${F.todayAvg} minutes, measured over five reports.` },
  { text: 'Pilot: for one month, the approved AI tool drafts each summary from the site\'s report table, and the officer checks every figure against the table.' },
  { text: `With AI, each summary takes ${F.aiDraftMinutes} minutes instead of ${F.todayAvg}, saving ${F.aiClaimSaved} minutes a report.`, wrong: true, reason: 0, explain: `${F.aiDraftMinutes} minutes is only the time the tool takes to write. ${PERSON}'s trial timed the whole job, checking every figure against the table included: ${F.trialAvg} minutes, a saving of ${F.savedPerReport} minutes a report, not ${F.aiClaimSaved}. A saving that leaves out the review leaves out the person.` },
  { text: 'Industry studies show AI tools double the productivity of data teams.', wrong: true, reason: 0, explain: 'No study is named, and none was given to the tool: it produced a figure that sounds like research. Even a real study about other organizations would not tell your manager about this task. Your own measurement is the evidence; leave out any figure you can\'t trace to a source.' },
  { text: 'With the time saved, the program can cut two M&E jobs.', wrong: true, reason: 1, explain: `The trial points to about ${F.savedPerMonthHours} hours a month, and a pilot is a test, not a decision about anyone's job. The case is about giving people time for the work only they can do. A claim like this also makes colleagues fear the tool, and the pilot fail.` },
  { text: 'The AI\'s summaries will be accurate and error-free.', wrong: true, reason: 1, explain: `In the trial, ${PERSON} corrected something in ${F.corrected} of the ${F.trialReports} drafts. Nobody can promise an AI tool will make no mistakes; that is why a person checks every draft.` },
  { text: 'To save more time, the summaries can go into the funder\'s report without a review.', wrong: true, reason: 2, explain: 'The check is what makes the pilot safe, and it is in the program\'s AI rules. A summary with a wrong figure, or a trend the table doesn\'t show, would reach the funder under the program\'s name.' },
  { text: `Report tables go only into the approved tool, as the program's AI rules allow, with participants' names removed first and no figure about fewer than ${SMALL_GROUP} people.` },
  { text: 'Success: the minutes per report and the number of corrections, tracked for the whole month.' },
  { text: 'What goes into the funder\'s report, and when, stays with the program manager.' },
];

const coreOnePage = coreStep('one-page-case');
const onePageCase = {
  ...coreOnePage,
  body: swapText(coreOnePage.body, [
    ['"draft the first summary of each progress report"', '"draft the narrative summary of each monthly monitoring report"'],
  ]),
};

const timeSaved = {
  ...coreStep('time-saved'),
  body: `**The case:** ${PERSON}, a monitoring and evaluation (M&E) officer at ${PROGRAM} (a made-up program of home visits to families), writes the narrative summary of each site's monthly monitoring report, about **${F.reportsPerMonth} reports a month**. A **monitoring report** is the table of what a site did that month (visits, referrals, follow-ups); its **narrative summary** is the few paragraphs that explain those figures in plain words. He timed five summaries the usual way (R1 to R5). Then, with his manager's agreement and as the program's AI rules allow, he tried the approved tool on five other reports (S1 to S5), timing everything from opening the table to a checked draft. He corrected something in **${F.corrected} of the ${F.trialReports}** drafts.

${TIMES_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'What is the average time per report **the usual way**, in minutes?',
      answer: F.todayAvg,
      unit: 'minutes',
      hint: 'Add the five times in the second column and divide by 5.',
      explain: `${F.todayTimes.join(' + ')} = ${sum(F.todayTimes)}, and ${sum(F.todayTimes)} ÷ 5 = ${F.todayAvg} minutes.`,
    },
    {
      q: 'What is the average time per report with **the approved tool and the full check**, in minutes?',
      answer: F.trialAvg,
      unit: 'minutes',
      hint: 'The same with the last column.',
      explain: `${F.trialTimes.join(' + ')} = ${sum(F.trialTimes)}, and ${sum(F.trialTimes)} ÷ 5 = ${F.trialAvg} minutes. That includes the check: the time it really takes.`,
    },
    {
      q: 'How many minutes does the new way save per report?',
      answer: F.savedPerReport,
      unit: 'minutes',
      explain: `${F.todayAvg} − ${F.trialAvg} = ${F.savedPerReport} minutes a report.`,
    },
    {
      q: `At ${F.reportsPerMonth} reports a month, how many **hours** a month is that?`,
      answer: F.savedPerMonthHours,
      unit: 'hours',
      hint: 'Minutes saved per report × reports a month, then divide by 60.',
      explain: `${F.savedPerReport} × ${F.reportsPerMonth} = ${F.savedPerMonthMinutes} minutes, and ${F.savedPerMonthMinutes} ÷ 60 = ${F.savedPerMonthHours} hours a month. Useful time, and nowhere near a job.`,
    },
    {
      q: `An AI-drafted case says each summary takes ${F.aiDraftMinutes} minutes with AI (the tool's writing time only). By how many **hours** a month does that overstate the saving?`,
      answer: F.overstatedHours,
      tolerance: 0.05,
      unit: 'hours',
      hint: `Its saving per report is ${F.todayAvg} − ${F.aiDraftMinutes}. Compare it with the measured saving, per report, then for the month.`,
      explain: `It claims ${F.aiClaimSaved} minutes a report, ${F.aiClaimSaved - F.savedPerReport} more than measured. × ${F.reportsPerMonth} = ${(F.aiClaimSaved - F.savedPerReport) * F.reportsPerMonth} minutes = ${F.overstatedHours} hours a month that would never appear: it claims ${F.aiClaimMonthHours} hours, the trial shows ${F.savedPerMonthHours}.`,
    },
  ],
};

const coreChecks = coreStep('checks-and-people');
const checksAndPeople = {
  ...coreChecks,
  body: swapText(coreChecks.body, [
    ['"Theo reads every summary against its report before it goes to the panel"', '"Ingram checks every figure in every summary against its report table before it goes to the program manager"'],
    ['Funding, hiring, refunds, exceptions to the rules,', 'Publishing or emailing a report or dashboard, changing source data (the original records the figures come from), funding, hiring, refunds, exceptions to the rules,'],
    ['"We stop if a summary with a wrong figure reaches the panel,', '"We stop if a summary with a wrong figure reaches the program manager,'],
  ]),
};

const checkTheAi = {
  ...coreStep('check-the-ai'),
  body: `**What you know:** ${PERSON} asked the approved tool to turn his notes into a one-page business case for ${MANAGER}, his manager at ${PROGRAM}. His notes had his measurements: about ${F.todayAvg} minutes per summary today, ${F.trialAvg} minutes with the tool and his full check, corrections in ${F.corrected} of ${F.trialReports} trial drafts, about ${F.reportsPerMonth} reports a month. The program's AI rules say report tables may go into the approved tool with participants' names removed and no figure about fewer than ${SMALL_GROUP} people, and a person reviews AI output before it is used.

${MADE_UP}`,
  task: `Here is the case the tool drafted, **written in advance for this lesson**. It reads well, and **five lines must not go to ${MANAGER}**. Mark them and choose why each one is wrong.`,
  lines: DRAFT,
  success: `Two figures that weren't ${PERSON}'s, two claims no pilot can back, and a review quietly dropped. Each one would have made a careful manager say no. The lines that are left (the problem, the measurement, the pilot, the rules, the measures, the decisions that stay with people) are exactly what earns a yes. Next, write the summary that goes at the top.`,
};

const STAYS_HUMAN = 'what stays human (the program manager decides what goes to the funder)';
const coreSummary = coreStep('write-the-summary');
const writeTheSummary = {
  ...coreSummary,
  body: `Rewrite the summary of ${PERSON}'s case for ${MANAGER}, using only his own measurements.

${MADE_UP}`,
  source: DRAFT.map((l) => l.text).join(' '),
  task: `In three to five sentences, say:
- the problem, and how long it takes **today** (**${F.todayAvg} minutes** a report);
- what the trial measured (**${F.trialAvg} minutes** with the full check, or about **${F.savedPerMonthHours} hours** a month saved);
- the **pilot**, in the **approved** tool;
- that a person **checks** every figure in every draft before the program manager sees it;
- what stays human (the program manager **decides** what goes to the funder);
- how success is **measured** or tracked.

Leave out the ${F.aiDraftMinutes}-minute figure, the "industry studies", the jobs and "error-free".`,
  mustUse: coreSummary.mustUse.map((m) => (m.label !== 'what stays human (the panel\'s decisions)' ? m : {
    any: ['decide*', 'decision*', 'stay* with', 'remain* with', 'up to the program manager'],
    label: STAYS_HUMAN,
  })),
  avoid: coreSummary.avoid.map((a) => (!a.any.includes('fewer program officers') ? a : {
    ...a,
    any: ['cut two', 'cut* jobs', 'cut* a job', 'cut* roles', 'cut* a role', 'cut* two jobs', 'job cut*', 'fewer staff', 'fewer officers', 'fewer analysts', 'fewer m&e', 'replace two', 'replace officer*', 'replace analyst*', 'lay off', 'layoff*'],
  })).map((a) => (!a.any.includes('can go straight to the panel') ? a : {
    ...a,
    // Only phrases that drop the check: an honest case says "nothing goes to the funder without a
    // review", and the check can't tell a "nothing" from an "anything"
    any: ['skip* the review', 'skip* review', 'skip* the check*', 'no need to review', 'no need to check', 'no review needed', 'straight to the funder', 'straight into the funder*'],
    why: 'A person checks every figure in every draft before the program manager sees it, and nothing goes to the funder without that check. Keep the check in.',
  })),
  model: `I spend about ${F.todayAvg} minutes on the narrative summary of each site's monthly monitoring report, around ${F.reportsPerMonth} reports a month. In a trial on five reports in our approved AI tool, a draft plus my full check took ${F.trialAvg} minutes, so a one-month pilot could save about ${F.savedPerMonthHours} hours a month for site visits and data checks. I check every figure in every draft against the report table before the program manager sees it; in the trial I corrected something in ${F.corrected} of the ${F.trialReports} drafts. Participants' names are removed and no figure about fewer than ${SMALL_GROUP} people goes in, and the program manager decides what goes to the funder. We will track the minutes per report and the corrections, and stop if the drafts need more fixing than they save.`,
};
if (!writeTheSummary.mustUse.some((m) => m.label === STAYS_HUMAN)
  || !writeTheSummary.avoid.some((a) => a.any.includes('fewer analysts'))
  || !writeTheSummary.avoid.some((a) => a.any.includes('straight to the funder'))) {
  throw new Error('06-make-the-case data edition: a write-the-summary rule to swap was not found');
}

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: your manager reads the case',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

The **weekly sales commentary** is the few sentences that go out with each store's figures, explaining what changed that week and why. A **reporting system** is where the team's official figures are kept and published from.

${MADE_UP}`,
  ticket: `**From:** ${REPORTING_MANAGER}, sales reporting manager at ${CHAIN} (a made-up regional grocery chain)\n\n"I read your one-page case for using our approved AI tool to draft the weekly sales commentary for store managers. Walk me through it on Thursday. I'll have questions."`,
  start: 'numbers',
  nodes: {
    numbers: {
      text: `${REPORTING_MANAGER} opens with: "Where does your time saving come from?"`,
      choices: [
        { label: 'The tool\'s maker says it saves most of the time on reporting', explain: 'A maker\'s claim is not a measurement of your team\'s commentary, and you can\'t explain how it was worked out. Use your own figures.' },
        { label: 'Say it is obvious: the AI writes much faster than we do', explain: 'Writing speed is not the task. The commentary still has to be checked against the figures, and the check takes time. "Obvious" is not evidence.' },
        { label: 'Show your own timing: ten commentaries the usual way, then ten from made-up practice figures with the AI draft and your full check, clock running for both', to: 'jobs', explain: 'Your own figures, measured the same way both times, with the check counted. She can ask how you got every number.' },
      ],
    },
    jobs: {
      text: '"Good. So if it\'s that much faster, could we stop paying the temporary analyst who helps over the holiday season?"',
      choices: [
        { label: 'Yes: the AI can take over that work', explain: 'Ten practice commentaries can\'t show that, and the case is about a task, not a role. Promising to replace someone turns a small, safe pilot into a decision about a person.' },
        { label: 'Say the pilot measures time per commentary, not staffing: the saved time goes to checking the figures behind the reports, and decisions about roles are hers, on far more than a month of figures', to: 'data', explain: 'Honest about what the pilot can show, and clear about who decides about people.' },
      ],
    },
    data: {
      text: '"Our sales tables have staff names on the shift columns, and some of our smallest stores have a counter run by one person. And I don\'t want anything going out to store managers that nobody has read. How is that safe?"',
      choices: [
        { label: 'The tool is secure: you asked it, and it said so', explain: 'A tool saying it is safe is a claim, not a policy. The answer comes from the employer\'s rules and the people who own them.' },
        { label: 'Only the approved tool; only the columns the commentary needs go in, with no staff or customer names; a figure about one person or a very small group is combined with others first; the tool only drafts and never publishes, emails or changes a figure in the reporting system; a person reads every commentary before it goes; and you have asked the data owner and the privacy office to confirm before the pilot starts', to: 'scale', explain: 'The approved tool, what goes in and what never does, publishing and the source figures kept with people, and the people who confirm it. Her second fear is answered.' },
      ],
    },
    scale: {
      text: '"Fine. Then let\'s roll it out to every region next week."',
      choices: [
        { label: 'Agree: everyone starts on Monday', to: 'too-wide' },
        { label: 'Suggest two analysts for one month, every commentary checked before it goes out, the minutes and corrections tracked, a stop rule agreed now, and a review with her at the end', to: 'done', explain: 'Small, checked and measured: a pilot that can teach the team something, and stop if it should.' },
      ],
    },
    'too-wide': {
      text: 'In the first week, every region uses the tool in its own way. Two analysts paste whole exports with staff names still in them before anyone has shown them which columns go in, and nobody is counting minutes or corrections, so at the end of the month nobody can say whether it helped. Start the ticket again and keep the pilot small.',
      end: 'retry',
    },
    done: {
      text: `${REPORTING_MANAGER} agrees to a one-month pilot with two analysts, signs off the stop rule, and puts the review in her calendar. **What made it work:** your own measurements, the check counted in the time, names and tiny groups kept out, publishing and the source figures left with people, and a pilot small enough to say yes to.`,
      end: true,
    },
  },
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['how to keep a person in charge and private information out, and now how to show your manager',
      'how to keep a person in charge and private information out, how to check the formulas, queries and dashboards an AI drafts, and now how to show your manager'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 6)', '(Working with AI: Data Edition, Tutorial 7)'],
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
