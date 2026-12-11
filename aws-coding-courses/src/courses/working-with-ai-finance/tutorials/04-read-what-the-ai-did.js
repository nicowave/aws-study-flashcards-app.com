// Tutorial 4 of Working with AI: Finance Edition: the core lesson
// (../../working-with-ai/tutorials/04-read-what-the-ai-did.js) with its examples swapped for
// finance ones through editionOf (src/shared/edition.js). Never edit the core file for the
// edition: swap a step here by its core id instead.
//
// Swapped, with every figure computed below from made-up tables (FACTS):
// - the spreadsheet: a made-up group's FP&A team and its travel spending by month, instead of an
//   animal rescue's donations (check-the-formula, fix-the-formula);
// - the database query: a made-up savings bank's loans table, instead of a county's permits
//   (check-the-query, fix-the-query);
// - the ticket: a made-up food company's payroll corrections, instead of a clinic's missed
//   appointments;
// - the read steps that quote those examples (show-your-work, read-it-like-a-sentence,
//   four-questions), by swapping only the example words; build-it keeps client and account details
//   out of the learner's own table and points to Tutorial 7.
// Kept: the core's code example (a made-up supplier's accounts payable invoices, already finance
// work) with ask-for-the-work, check-the-code, fix-the-code, know-the-subject, the flashcards and
// the build-it download that follow it; the quiz is sector-neutral.
//
// No new outside facts: the edited read steps keep the core's sources (SUM, AVERAGE, SQL basics)
// for the very same facts. Every organization, person and figure here is made up and labelled so;
// the AI answers were written in advance for this lesson.
import core, { FACTS as CORE } from '../../working-with-ai/tutorials/04-read-what-the-ai-did';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`04-read-what-the-ai-did finance edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

const usd = (n) => `$${n.toLocaleString('en-US')}`;
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// Example 1, a spreadsheet: Kelderwick Group (made up), travel spending by month, in US dollars.
// Column A is the month, column B the spending; the header is row 1, so January is row 2 and June
// is row 7.
const GROUP = 'Kelderwick Group';
const TRAVEL = [['January', 18420], ['February', 16950], ['March', 21380], ['April', 19640], ['May', 17210], ['June', 24000]];
const travelRows = TRAVEL.map(([month, amount], i) => ({ row: i + 2, month, amount }));
const sumRows = (from, to) => travelRows.filter((r) => r.row >= from && r.row <= to).reduce((n, r) => n + r.amount, 0);
const LAST_ROW = travelRows.at(-1).row;
const AI_LAST_ROW = LAST_ROW - 1; // the AI's range stops one row short

// Example 2, a database query: Sallowfield Savings Bank (made up), its loans table.
const BANK = 'Sallowfield Savings Bank';
const LOANS = [
  ['L-201', 'auto', 'approved', '2026-03'],
  ['L-202', 'personal', 'approved', '2026-03'],
  ['L-203', 'auto', 'pending', '2026-03'],
  ['L-204', 'auto', 'approved', '2026-02'],
  ['L-205', 'auto', 'approved', '2026-03'],
  ['L-206', 'home', 'approved', '2026-03'],
  ['L-207', 'auto', 'declined', '2026-03'],
  ['L-208', 'auto', 'approved', '2026-04'],
  ['L-209', 'auto', 'approved', '2026-03'],
  ['L-210', 'personal', 'pending', '2026-04'],
].map(([id, type, status, month]) => ({ id, type, status, month }));
const approvedAuto = LOANS.filter((l) => l.type === 'auto' && l.status === 'approved');
const otherMonthLoans = approvedAuto.filter((l) => l.month !== '2026-03');
const marchIds = approvedAuto.filter((l) => l.month === '2026-03').map((l) => l.id);

// The work ticket: Brackenholt Foods (made up), payroll corrections paid by month
const COMPANY = 'Brackenholt Foods';
const MANAGER = 'Leocadia';
const CORRECTIONS = { July: 46, August: 39, September: 52 };

export const FACTS = {
  travel: {
    rows: `B2:B${LAST_ROW}`,
    aiRows: `B2:B${AI_LAST_ROW}`,
    total: sumRows(2, LAST_ROW), // 117,600
    aiTotal: sumRows(2, AI_LAST_ROW), // 93,600
    leftOut: travelRows.at(-1).amount, // 24,000
    leftOutMonth: travelRows.at(-1).month,
    missedRow: LAST_ROW,
    average: sumRows(2, LAST_ROW) / TRAVEL.length, // 19,600
    roseEveryMonth: TRAVEL.every(([, a], i) => i === 0 || a > TRAVEL[i - 1][1]),
    busiest: TRAVEL.reduce((a, b) => (b[1] > a[1] ? b : a))[0],
  },
  loans: {
    aiCount: approvedAuto.length, // 5
    count: marchIds.length, // 3
    otherMonths: otherMonthLoans.length, // 2
    february: approvedAuto.filter((l) => l.month === '2026-02').length, // 1
  },
  ticket: {
    aiTotal: CORRECTIONS.July + CORRECTIONS.August, // 85
    total: CORRECTIONS.July + CORRECTIONS.August + CORRECTIONS.September, // 137
    september: CORRECTIONS.September,
  },
  // The core's invoices example, kept as it is (check-the-code, fix-the-code, build-it)
  invoices: CORE.invoices,
};
const TR = FACTS.travel;
const L = FACTS.loans;
const T = FACTS.ticket;

const TRAVEL_TABLE = mdTable(['Row', 'A: Month', 'B: Travel spending'], [
  ['1', '*Month*', '*Spending*'],
  ...travelRows.map((r) => [String(r.row), r.month, usd(r.amount)]),
]);
const LOANS_TABLE = mdTable(['id', 'type', 'status', 'month'], LOANS.map((l) => [l.id, l.type, l.status, l.month]));

const showYourWork = {
  ...coreStep('show-your-work'),
  body: swapText(coreStep('show-your-work').body, [
    ['("total donations this half-year", "how many permits we approved in March", "what share of invoices were paid late")', '("travel spending this half-year", "how many auto loans we approved in March", "what share of invoices were paid late")'],
  ]),
};

const readItLikeASentence = {
  ...coreStep('read-it-like-a-sentence'),
  body: swapText(coreStep('read-it-like-a-sentence').body, [
    ['FROM permits\nWHERE type = \'building\' AND status = \'approved\'', 'FROM loans\nWHERE type = \'auto\' AND status = \'approved\''],
    ['count the rows in the permits table where the type is building **and** the status is approved.', 'count the rows in the loans table where the type is auto **and** the status is approved.'],
  ]),
};

const fourQuestions = {
  ...coreStep('four-questions'),
  body: swapText(coreStep('four-questions').body, [
    ['Six months of about four or five thousand each can\'t add up to much less than twenty-four thousand.', 'Six months of about seventeen to twenty-four thousand dollars each can\'t add up to much less than a hundred thousand.'],
    [`If the tool says the average of six months is ${CORE.donations.average.toLocaleString('en-US')}, the total must be six times that.`, `If the tool says the average of six months is ${TR.average.toLocaleString('en-US')}, the total must be six times that.`],
  ]),
};

const checkTheFormula = {
  id: 'check-the-formula',
  kind: 'spot',
  title: 'Check the AI: a spreadsheet formula',
  minutes: 7,
  body: `**The question:** an analyst on the ${GROUP}'s FP&A team (financial planning and analysis: the team that plans budgets and explains the numbers) asked the team's AI tool for the total travel spending from **January to June** and the average per month. This is the sheet the tool worked on:

${TRAVEL_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each formula against the sheet. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out rows it should include', 'Says the formula does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here are the travel spending figures for January to June.' },
    { text: `For the total I used \`=SUM(${TR.aiRows})\`.`, wrong: true, reason: 0, explain: `The months run from row 2 to row ${TR.missedRow}. ${TR.aiRows} stops at row ${TR.missedRow - 1}, so ${TR.leftOutMonth} (${usd(TR.leftOut)}) is not added. The range should be ${TR.rows}.` },
    { text: `\`${TR.aiRows}\` covers the Spending column from January down to June.`, wrong: true, reason: 1, explain: 'It covers January to May. The sentence describes the formula the tool should have written, not the one it did. When they disagree, the formula is what made the number.' },
    { text: `Total travel spending, January to June: **${usd(TR.aiTotal)}**.`, wrong: true, reason: 0, explain: `${usd(TR.aiTotal)} is what the short range adds up to. With ${TR.leftOutMonth} included the total is ${usd(TR.total)}.` },
    { text: `Average per month: \`=AVERAGE(${TR.rows})\`, which gives **${usd(TR.average)}**.` },
    { text: `${TR.busiest} was the highest month, at ${usd(TR.leftOut)}.` },
    { text: 'Travel spending rose every month from January to June.', wrong: true, reason: 2, explain: 'It fell in February, April and May. A smooth story about the trend is easy to believe and easy to check: read down the column.' },
  ],
  success: `One quick check would have caught it without reading a single formula: the tool's own average, ${usd(TR.average)} a month, times six months is ${usd(TR.average * TRAVEL.length)}, not ${usd(TR.aiTotal)}. When two of the tool's figures can't both be right, look at the work.`,
};

const fixTheFormula = {
  id: 'fix-the-formula',
  kind: 'answer',
  title: 'Work it out: the right total',
  minutes: 4,
  body: `The same made-up sheet:

${TRAVEL_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'What range should the total use?',
      answer: TR.rows,
      accept: [`=SUM(${TR.rows})`, `SUM(${TR.rows})`, 'B2 to B7', 'B2 through B7', 'B2-B7'],
      hint: 'January is in row 2. Which row is June in?',
      explain: `${TR.rows}: from January in row 2 to ${TR.leftOutMonth} in row ${TR.missedRow}.`,
    },
    {
      q: 'What is the total travel spending, January to June, in dollars?',
      answer: TR.total,
      unit: 'dollars',
      hint: 'Add all six months, or add June to the AI\'s total.',
      explain: `${usd(TR.total)}: the AI's ${usd(TR.aiTotal)} plus ${TR.leftOutMonth}'s ${usd(TR.leftOut)}. It also matches the average: ${usd(TR.average)} × 6 = ${usd(TR.total)}.`,
    },
    {
      q: 'By how many dollars was the AI\'s total too low?',
      answer: TR.leftOut,
      unit: 'dollars',
      explain: `${usd(TR.leftOut)}: all of ${TR.leftOutMonth}, the month the range left out. That is the highest month, missing from a report about how the half-year's spending went.`,
    },
  ],
};

const checkTheQuery = {
  id: 'check-the-query',
  kind: 'spot',
  title: 'Check the AI: a database query',
  minutes: 7,
  body: `**The question:** a team lead in the lending office at ${BANK} asked the AI tool: *"How many **auto** loans did we **approve** in **March 2026**?"* The tool can query the loans table. Here it is (only ten rows, so you can check by eye):

${LOANS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read the query against the question. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out a condition the question needs', 'Says the query does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'I ran this query on the `loans` table:' },
    { text: '`SELECT COUNT(*)`' },
    { text: '`FROM loans`' },
    { text: '`WHERE type = \'auto\' AND status = \'approved\';`', wrong: true, reason: 0, explain: 'The question asks about March 2026, and there is no condition on the month. Approved auto loans from February and April are counted too. The WHERE part needs `AND month = \'2026-03\'`.' },
    { text: 'This counts the auto loans approved in March.', wrong: true, reason: 1, explain: 'It counts the approved auto loans from every month in the table. The sentence says what the question asked, not what the query does.' },
    { text: `Result: **${L.aiCount}** auto loans were approved in March.`, wrong: true, reason: 0, explain: `${L.aiCount} includes ${L.otherMonths} loans from other months (${otherMonthLoans[0].id} in February, ${otherMonthLoans[1].id} in April). March alone has ${L.count}.` },
    { text: `In February, ${L.february} auto loan was approved.` },
    { text: 'Auto loans are usually approved within two business days.', wrong: true, reason: 2, explain: 'The table has no dates of application or decision, so nothing in it says how long approvals take. A claim the data can\'t support doesn\'t belong next to the figures.' },
  ],
  success: 'A missing condition never causes an error message. The query runs, the number looks reasonable, and it answers a bigger question than the one you asked. That is why you read the WHERE part against every word of the question: auto, approved, March.',
};

const fixTheQuery = {
  id: 'fix-the-query',
  kind: 'answer',
  title: 'Work it out: the right count',
  minutes: 4,
  body: `The same made-up loans table:

${LOANS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **auto** loans were **approved** in **March 2026**?',
      answer: L.count,
      unit: 'loans',
      hint: 'Three conditions: type auto, status approved, month 2026-03.',
      explain: `${L.count}: ${marchIds.slice(0, -1).join(', ')} and ${marchIds.at(-1)}. L-203 is pending and L-207 was declined.`,
    },
    {
      q: 'How many of the AI\'s loans came from other months?',
      answer: L.otherMonths,
      unit: 'loans',
      explain: `${L.otherMonths}: ${otherMonthLoans[0].id} (February) and ${otherMonthLoans[1].id} (April). ${L.count} + ${L.otherMonths} = ${L.aiCount}, the AI's figure.`,
    },
    {
      q: 'Which **column** does the missing condition need to test?',
      answer: 'month',
      accept: ['month column', 'the month column', 'months'],
      explain: 'The month column: `AND month = \'2026-03\'` keeps only the March rows.',
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: two totals that don\'t match',
  minutes: 7,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **payroll correction** is a payment made after payday to fix someone's pay, for example for hours that were missed.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, payroll manager at ${COMPANY} (a made-up company)\n\n"The AI tool says we paid **${T.aiTotal}** payroll corrections in the third quarter. Our monthly payroll reports add up to **${T.total}**. Which number goes in tomorrow's report to the finance director?"`,
  start: 'mismatch',
  nodes: {
    mismatch: {
      text: `Two figures for the same thing: ${T.aiTotal} from the AI tool, ${T.total} from the monthly reports. What do you do first?`,
      choices: [
        { label: 'Use the AI\'s figure: it worked from the raw data', explain: 'You don\'t yet know what data it used or which rows it counted. Working from raw data doesn\'t make a query right.' },
        { label: `Use ${T.total}: the reports are official`, explain: 'Maybe, but you don\'t know that yet either. Reports can be wrong too. Find out why the two differ before you choose.' },
        { label: 'Ask the tool to show the query it ran, with the dates it covered', to: 'query', explain: 'The work behind the AI\'s number tells you what it counted.' },
      ],
    },
    query: {
      text: 'The tool shows its query:\n\n`SELECT COUNT(*) FROM pay_corrections WHERE status = \'paid\' AND paid_date >= \'2026-07-01\' AND paid_date < \'2026-09-01\'`\n\nThe third quarter is July, August and September. What do you notice?',
      choices: [
        { label: 'It looks technical, so it is probably right', explain: 'Looking technical says nothing about which rows it counts. Read the dates.' },
        { label: 'The status filter is wrong', explain: 'The monthly reports count paid corrections too, so that condition matches the question. Look at the dates.' },
        { label: 'The dates stop before September 1: September is missing', to: 'check', explain: 'The query covers July and August only. A date range that ends a month early is a range that misses rows.' },
      ],
    },
    check: {
      text: `September's monthly report says **${T.september}**. ${T.aiTotal} + ${T.september} = ${T.total}, the same as the reports. What goes in the report to the finance director?`,
      choices: [
        { label: `${T.aiTotal}, with a footnote: "AI-generated, may contain errors"`, to: 'disclaimer' },
        { label: `${T.total}, and a line on how you checked it`, to: 'tell', explain: 'The figure that covers the whole quarter, and the check that backs it.' },
      ],
    },
    disclaimer: {
      text: `A warning label doesn't make a wrong number right: the finance director would read ${T.aiTotal} and plan with it. You already know the right figure. Start the ticket again and use it.`,
      end: 'retry',
    },
    tell: {
      text: `${MANAGER} asks what happened. What do you tell her?`,
      choices: [
        { label: 'Nothing: the number is fixed now', explain: `The team will use the tool again next quarter. ${MANAGER} should know it can miss a month, so whoever runs it checks the dates.` },
        { label: `The tool's query stopped at August 31. With September it matches the monthly reports: ${T.total}. I checked the query's dates and the totals.`, to: 'done', explain: 'What went wrong, the right figure, and how you know.' },
      ],
    },
    done: {
      text: `The report to the finance director says ${T.total}, and ${MANAGER} knows why the first figure was low. **What made it work:** you didn't pick whichever number looked more official. You asked for the work, read the dates against the question, and checked the result against a figure you could trust.`,
      end: true,
    },
  },
};

const buildIt = {
  ...coreStep('build-it'),
  body: swapText(coreStep('build-it').body, [
    ['Make up a small table like one you use in your job (ten rows, invented names and figures, nothing real)', 'Make up a small table like one you use in your job (ten rows: invented names, account numbers and amounts, never a real client\'s or customer\'s details)'],
    ['it feeds the use case you build in Tutorial 6.', 'it feeds the use case you build in Tutorial 7.'],
  ]),
};

export default editionOf(core, {
  replace: {
    'show-your-work': showYourWork,
    'read-it-like-a-sentence': readItLikeASentence,
    'four-questions': fourQuestions,
    'check-the-formula': checkTheFormula,
    'fix-the-formula': fixTheFormula,
    'check-the-query': checkTheQuery,
    'fix-the-query': fixTheQuery,
    ticket,
    'build-it': buildIt,
  },
});
