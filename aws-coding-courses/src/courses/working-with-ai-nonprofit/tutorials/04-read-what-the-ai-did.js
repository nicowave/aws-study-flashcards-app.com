// Tutorial 4 of Working with AI: Nonprofit and Development Edition: the core lesson
// (../../working-with-ai/tutorials/04-read-what-the-ai-did.js) with its examples swapped for
// nonprofit and development ones through editionOf (src/shared/edition.js). Never edit the core
// file for the edition: swap a step here by its core id instead.
//
// Swapped, with every figure computed below from made-up tables (FACTS):
// - the spreadsheet: a made-up community kitchen's meals served by month, instead of an animal
//   rescue's donations (check-the-formula, fix-the-formula);
// - the database query: a made-up community foundation's grants table, instead of a county's
//   permits (check-the-query, fix-the-query);
// - the code: a made-up literacy partnership's partner reports by field office in Kenya, late
//   when they arrive more than 30 days after the quarter ends, instead of a supplier's invoices by
//   region (check-the-code, fix-the-code, ask-for-the-work, the build-it download);
// - the ticket: a made-up arts collective's volunteer shifts, instead of a clinic's missed
//   appointments;
// - the read steps that quote those examples (show-your-work, read-it-like-a-sentence,
//   four-questions, know-the-subject) and the one flashcard that names them (wa4-denominator),
//   by swapping only the example words; build-it points to Tutorial 7.
// The quiz is sector-neutral and stays as it is.
//
// No new outside facts: the edited read steps keep the core's sources (SUM, AVERAGE, SQL basics)
// for the very same facts. Every organization, person and figure here is made up and labelled so;
// the AI answers were written in advance for this lesson.
import core, { FACTS as CORE } from '../../working-with-ai/tutorials/04-read-what-the-ai-did';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`04-read-what-the-ai-did edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

const num = (n) => n.toLocaleString('en-US');
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// Example 1, a spreadsheet: Saltwick Community Kitchen (made up), meals served by month.
// Column A is the month, column B the meals; the header is row 1, so January is row 2 and June
// is row 7.
const KITCHEN = 'Saltwick Community Kitchen';
const MEALS = [['January', 3120], ['February', 2980], ['March', 3410], ['April', 3260], ['May', 2890], ['June', 4140]];
const mealRows = MEALS.map(([month, meals], i) => ({ row: i + 2, month, meals }));
const sumRows = (from, to) => mealRows.filter((r) => r.row >= from && r.row <= to).reduce((n, r) => n + r.meals, 0);
const LAST_ROW = mealRows.at(-1).row;
const AI_LAST_ROW = LAST_ROW - 1; // the AI's range stops one row short

// Example 2, a database query: Corrowby Community Foundation (made up), its grants table.
const FOUNDATION = 'Corrowby Community Foundation';
const GRANTS = [
  ['G-101', 'community', 'approved', '2026-03'],
  ['G-102', 'capacity', 'approved', '2026-03'],
  ['G-103', 'community', 'pending', '2026-03'],
  ['G-104', 'community', 'approved', '2026-02'],
  ['G-105', 'community', 'approved', '2026-03'],
  ['G-106', 'emergency', 'approved', '2026-03'],
  ['G-107', 'community', 'declined', '2026-03'],
  ['G-108', 'community', 'approved', '2026-04'],
  ['G-109', 'community', 'approved', '2026-03'],
  ['G-110', 'capacity', 'pending', '2026-04'],
].map(([id, type, status, month]) => ({ id, type, status, month }));
const approvedCommunity = GRANTS.filter((g) => g.type === 'community' && g.status === 'approved');
const otherMonthIds = approvedCommunity.filter((g) => g.month !== '2026-03');
const marchIds = approvedCommunity.filter((g) => g.month === '2026-03').map((g) => g.id);

// Example 3, code: Amberlow Literacy Partnership (made up), reports from its partner groups,
// by the field office that receives them. Late means the report arrived more than 30 days after
// the end of the quarter.
const PARTNERSHIP = 'Amberlow Literacy Partnership';
const REPORTS = [
  ['R-01', 'Kisumu', 12], ['R-02', 'Mombasa', 41], ['R-03', 'Kisumu', 35], ['R-04', 'Nakuru', 28],
  ['R-05', 'Kisumu', 19], ['R-06', 'Mombasa', 22], ['R-07', 'Kisumu', 47], ['R-08', 'Nakuru', 33],
  ['R-09', 'Kisumu', 25], ['R-10', 'Mombasa', 30], ['R-11', 'Nakuru', 15], ['R-12', 'Mombasa', 44],
].map(([report, office, days]) => ({ report, office, days }));
const LATE_AFTER = 30;
const OFFICES = ['Kisumu', 'Mombasa', 'Nakuru'];
const round1 = (n) => Math.round(n * 10) / 10;
const byOffice = (office) => REPORTS.filter((r) => r.office === office);
const lateOf = (rows) => rows.filter((r) => r.days > LATE_AFTER);
const rates = Object.fromEntries(OFFICES.map((o) => [o, round1((lateOf(byOffice(o)).length / byOffice(o).length) * 100)]));
const kisumu = byOffice('Kisumu');
const kisumuLate = lateOf(kisumu);
const lowest = OFFICES.reduce((a, b) => (rates[b] < rates[a] ? b : a));
const ofOffice = (o) => `${lateOf(byOffice(o)).length} of ${byOffice(o).length}`;

// The work ticket: Gildenbrook Arts Collective (made up), completed volunteer shifts by month
const COLLECTIVE = 'Gildenbrook Arts Collective';
const MANAGER = 'Dorcas';
const SHIFTS = { July: 212, August: 187, September: 201 };

export const FACTS = {
  meals: {
    rows: `B2:B${LAST_ROW}`,
    aiRows: `B2:B${AI_LAST_ROW}`,
    total: sumRows(2, LAST_ROW), // 19,800
    aiTotal: sumRows(2, AI_LAST_ROW), // 15,660
    leftOut: mealRows.at(-1).meals, // 4,140
    leftOutMonth: mealRows.at(-1).month,
    missedRow: LAST_ROW,
    average: sumRows(2, LAST_ROW) / MEALS.length, // 3,300
    roseEveryMonth: MEALS.every(([, m], i) => i === 0 || m > MEALS[i - 1][1]),
    busiest: MEALS.reduce((a, b) => (b[1] > a[1] ? b : a))[0],
  },
  grants: {
    aiCount: approvedCommunity.length, // 5
    count: marchIds.length, // 3
    otherMonths: otherMonthIds.length, // 2
    february: approvedCommunity.filter((g) => g.month === '2026-02').length, // 1
  },
  reports: {
    all: REPORTS.length, // 12
    kisumu: kisumu.length, // 5
    kisumuLate: kisumuLate.length, // 2
    aiShare: Math.round((kisumuLate.length / REPORTS.length) * 100), // 17
    share: (kisumuLate.length / kisumu.length) * 100, // 40
    rates, // Kisumu 40, Mombasa 50, Nakuru 33.3
    lowest, // Nakuru
  },
  ticket: {
    aiTotal: SHIFTS.July + SHIFTS.August, // 399
    total: SHIFTS.July + SHIFTS.August + SHIFTS.September, // 600
    september: SHIFTS.September,
  },
};
const M = FACTS.meals;
const G = FACTS.grants;
const R = FACTS.reports;
const T = FACTS.ticket;

const MEALS_TABLE = mdTable(['Row', 'A: Month', 'B: Meals served'], [
  ['1', '*Month*', '*Meals*'],
  ...mealRows.map((r) => [String(r.row), r.month, num(r.meals)]),
]);
const GRANTS_TABLE = mdTable(['id', 'type', 'status', 'month'], GRANTS.map((g) => [g.id, g.type, g.status, g.month]));
const REPORTS_TABLE = mdTable(['report', 'office', 'days_to_arrive'], REPORTS.map((r) => [r.report, r.office, String(r.days)]));
const REPORTS_CSV = `report,office,days_to_arrive\n${REPORTS.map((r) => `${r.report},${r.office},${r.days}`).join('\n')}\n`;

const showYourWork = {
  ...coreStep('show-your-work'),
  body: swapText(coreStep('show-your-work').body, [
    ['("total donations this half-year", "how many permits we approved in March", "what share of invoices were paid late")', '("meals served this half-year", "how many community grants we approved in March", "what share of partner reports arrived late")'],
  ]),
};

const readItLikeASentence = {
  ...coreStep('read-it-like-a-sentence'),
  body: swapText(coreStep('read-it-like-a-sentence').body, [
    ['FROM permits\nWHERE type = \'building\' AND status = \'approved\'', 'FROM grants\nWHERE type = \'community\' AND status = \'approved\''],
    ['count the rows in the permits table where the type is building **and** the status is approved.', 'count the rows in the grants table where the type is community **and** the status is approved.'],
    ['north = [r for r in invoices if r["region"] == "North"]\nlate = [r for r in north if r["days_to_pay"] > 30]\nshare = len(late) / len(north) * 100', 'kisumu = [r for r in reports if r["office"] == "Kisumu"]\nlate = [r for r in kisumu if r["days_to_arrive"] > 30]\nshare = len(late) / len(kisumu) * 100'],
    ['keep the invoices whose region is North and call them **north**', 'keep the reports whose office is Kisumu and call them **kisumu**'],
    ['keep the ones paid after more than 30 days', 'keep the ones that arrived more than 30 days after the quarter ended'],
    ['divide by the number of North invoices', 'divide by the number of Kisumu reports'],
  ]),
};

const fourQuestions = {
  ...coreStep('four-questions'),
  body: swapText(coreStep('four-questions').body, [
    ['the right month, the right region, the right status?', 'the right month, the right office, the right status?'],
    ['"How many invoices" is a count; "how much was invoiced" is a sum.', '"How many grants" is a count; "how much was granted" is a sum.'],
    ['"The share of **North** invoices paid late" divides by the number of North invoices, not by every invoice in the company.', '"The share of **Kisumu** reports that arrived late" divides by the number of Kisumu reports, not by every report in the program.'],
    ['Six months of about four or five thousand each can\'t add up to much less than twenty-four thousand.', 'Six months of about three thousand meals each can\'t add up to much less than eighteen thousand.'],
    [`If the tool says the average of six months is ${CORE.donations.average.toLocaleString('en-US')}, the total must be six times that.`, `If the tool says the average of six months is ${num(M.average)}, the total must be six times that.`],
  ]),
};

const askForTheWork = {
  id: 'ask-for-the-work',
  kind: 'rewrite',
  title: 'Write it: ask for the work behind a number',
  minutes: 6,
  body: `Your AI tool has just told you: *"${R.aiShare}% of the Kisumu office's partner reports arrived late."* You want to use the figure in a report to your country director, so first you ask for the work.

${MADE_UP}`,
  target: 'en',
  source: 'Are you sure?',
  task: `Write a follow-up in the same conversation. Ask the tool to show the **formula, query or code** it used, **which rows** it included, what it **divided by**, and to **explain each part in plain words**. Also ask it to say anything it **assumed or left out** (for example, what it counted as "late").`,
  minWords: 20,
  mustUse: [
    { any: ['formula*', 'query', 'queries', 'code', 'calculat*', 'working*', 'show your work', 'show me your work', 'how you got', 'how did you get', 'how you worked', 'how you came', 'spreadsheet*', 'sql', 'python', 'script*'], label: 'the formula, query or code it used' },
    { any: ['row*', 'cell*', 'range*', 'record*', 'reports it', 'reports you', 'which reports', 'filter*'], label: 'which rows it included' },
    { any: ['divid*', 'denominator', 'out of', 'underneath', 'what total', 'which total', 'total you used', 'total did you use', 'percentage of what', 'share of what'], label: 'what it divided by' },
    { any: ['plain*', 'explain*', 'step by step', 'line by line', 'in words', 'simple words', 'each part', 'each line', 'each step', 'walk me through', 'talk me through', 'describe*'], label: 'an explanation in plain words' },
    { any: ['assum*', 'left out', 'leave out', 'exclud*', 'skipp*', 'ignor*', 'counted as', 'count as', 'treat*', 'mean by late', 'meant by late', 'definition', 'defin*'], label: 'what it assumed or left out' },
  ],
  avoid: [
    { any: ['are you sure', 'is that right', 'is that correct', 'double check your answer', 'double-check your answer'], why: 'Asking the tool whether it is sure gets a calm yes. Ask for the work itself, so you can read it.' },
  ],
  model: 'Before I use this figure, show me the formula or code you used and exactly which rows you included. Tell me what you divided by to get the percentage, and explain each part in plain words. Also tell me anything you assumed or left out, such as what you counted as late.',
};

const checkTheFormula = {
  id: 'check-the-formula',
  kind: 'spot',
  title: 'Check the AI: a spreadsheet formula',
  minutes: 7,
  body: `**The question:** the ${KITCHEN}'s coordinator asked the team's AI tool for the total meals served from **January to June** and the average per month, for a report to the kitchen's funders. This is the sheet the tool worked on:

${MEALS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each formula against the sheet. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out rows it should include', 'Says the formula does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here are the meal figures for January to June.' },
    { text: `For the total I used \`=SUM(${M.aiRows})\`.`, wrong: true, reason: 0, explain: `The months run from row 2 to row ${M.missedRow}. ${M.aiRows} stops at row ${M.missedRow - 1}, so ${M.leftOutMonth} (${num(M.leftOut)} meals) is not added. The range should be ${M.rows}.` },
    { text: `\`${M.aiRows}\` covers the Meals column from January down to June.`, wrong: true, reason: 1, explain: 'It covers January to May. The sentence describes the formula the tool should have written, not the one it did. When they disagree, the formula is what made the number.' },
    { text: `Total meals, January to June: **${num(M.aiTotal)}**.`, wrong: true, reason: 0, explain: `${num(M.aiTotal)} is what the short range adds up to. With ${M.leftOutMonth} included the total is ${num(M.total)}.` },
    { text: `Average per month: \`=AVERAGE(${M.rows})\`, which gives **${num(M.average)}** meals.` },
    { text: `${M.busiest} was the busiest month, at ${num(M.leftOut)} meals.` },
    { text: 'The number of meals rose every month from January to June.', wrong: true, reason: 2, explain: 'It fell in February, April and May. A smooth story about the trend is easy to believe and easy to check: read down the column.' },
  ],
  success: `One quick check would have caught it without reading a single formula: the tool's own average, ${num(M.average)} meals a month, times six months is ${num(M.average * MEALS.length)}, not ${num(M.aiTotal)}. When two of the tool's figures can't both be right, look at the work.`,
};

const fixTheFormula = {
  id: 'fix-the-formula',
  kind: 'answer',
  title: 'Work it out: the right total',
  minutes: 4,
  body: `The same made-up sheet:

${MEALS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'What range should the total use?',
      answer: M.rows,
      accept: [`=SUM(${M.rows})`, `SUM(${M.rows})`, 'B2 to B7', 'B2 through B7', 'B2-B7'],
      hint: 'January is in row 2. Which row is June in?',
      explain: `${M.rows}: from January in row 2 to ${M.leftOutMonth} in row ${M.missedRow}.`,
    },
    {
      q: 'How many meals were served in total, January to June?',
      answer: M.total,
      unit: 'meals',
      hint: 'Add all six months, or add June to the AI\'s total.',
      explain: `${num(M.total)}: the AI's ${num(M.aiTotal)} plus ${M.leftOutMonth}'s ${num(M.leftOut)}. It also matches the average: ${num(M.average)} × 6 = ${num(M.total)}.`,
    },
    {
      q: 'By how many meals was the AI\'s total too low?',
      answer: M.leftOut,
      unit: 'meals',
      explain: `${num(M.leftOut)}: all of ${M.leftOutMonth}, the month the range left out. That is the busiest month, missing from a report to the funders about how the half-year went.`,
    },
  ],
};

const checkTheQuery = {
  id: 'check-the-query',
  kind: 'spot',
  title: 'Check the AI: a database query',
  minutes: 7,
  body: `**The question:** a program officer at the ${FOUNDATION} asked the AI tool: *"How many **community** grants did we **approve** in **March 2026**?"* The tool can query the grants table. Here it is (only ten rows, so you can check by eye):

${GRANTS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read the query against the question. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out a condition the question needs', 'Says the query does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'I ran this query on the `grants` table:' },
    { text: '`SELECT COUNT(*)`' },
    { text: '`FROM grants`' },
    { text: '`WHERE type = \'community\' AND status = \'approved\';`', wrong: true, reason: 0, explain: 'The question asks about March 2026, and there is no condition on the month. Approved community grants from February and April are counted too. The WHERE part needs `AND month = \'2026-03\'`.' },
    { text: 'This counts the community grants approved in March.', wrong: true, reason: 1, explain: 'It counts the approved community grants from every month in the table. The sentence says what the question asked, not what the query does.' },
    { text: `Result: **${G.aiCount}** community grants were approved in March.`, wrong: true, reason: 0, explain: `${G.aiCount} includes ${G.otherMonths} grants from other months (${otherMonthIds[0].id} in February, ${otherMonthIds[1].id} in April). March alone has ${G.count}.` },
    { text: `In February, ${G.february} community grant was approved.` },
    { text: 'Community grants are usually decided within six weeks of the application.', wrong: true, reason: 2, explain: 'The table has no dates of application or decision, so nothing in it says how long decisions take. A claim the data can\'t support doesn\'t belong next to the figures.' },
  ],
  success: 'A missing condition never causes an error message. The query runs, the number looks reasonable, and it answers a bigger question than the one you asked. That is why you read the WHERE part against every word of the question: community, approved, March.',
};

const fixTheQuery = {
  id: 'fix-the-query',
  kind: 'answer',
  title: 'Work it out: the right count',
  minutes: 4,
  body: `The same made-up grants table:

${GRANTS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **community** grants were **approved** in **March 2026**?',
      answer: G.count,
      unit: 'grants',
      hint: 'Three conditions: type community, status approved, month 2026-03.',
      explain: `${G.count}: ${marchIds.join(', ').replace(/, ([^,]*)$/, ' and $1')}. G-103 is pending and G-107 was declined.`,
    },
    {
      q: 'How many of the AI\'s grants came from other months?',
      answer: G.otherMonths,
      unit: 'grants',
      explain: `${G.otherMonths}: ${otherMonthIds[0].id} (February) and ${otherMonthIds[1].id} (April). ${G.count} + ${G.otherMonths} = ${G.aiCount}, the AI's figure.`,
    },
    {
      q: 'Which **column** does the missing condition need to test?',
      answer: 'month',
      accept: ['month column', 'the month column', 'months'],
      explain: 'The month column: `AND month = \'2026-03\'` keeps only the March rows.',
    },
  ],
};

const checkTheCode = {
  id: 'check-the-code',
  kind: 'spot',
  title: 'Check the AI: a few lines of code',
  minutes: 8,
  body: `**The question:** the monitoring officer at the ${PARTNERSHIP} asked the AI tool: *"What share of the reports from our partner groups at the **Kisumu** office arrived late?"* Late means the report arrived more than ${LATE_AFTER} days after the end of the quarter. The tool wrote and ran a few lines of Python on this list of last quarter's reports, from the partnership's three field offices in Kenya:

${REPORTS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each line of code in plain words. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Divides by the wrong total', 'Says the code does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here is the code I ran on your list of reports:' },
    { text: '`kisumu = [r for r in reports if r["office"] == "Kisumu"]`' },
    { text: `\`late = [r for r in kisumu if r["days_to_arrive"] > ${LATE_AFTER}]\`` },
    { text: '`share = len(late) / len(reports) * 100`', wrong: true, reason: 0, explain: `It divides the late Kisumu reports (${R.kisumuLate}) by every report in the list (${R.all}). The share of Kisumu reports needs the number of Kisumu reports underneath: \`len(kisumu)\`, which is ${R.kisumu}.` },
    { text: 'It divides the late Kisumu reports by the number of Kisumu reports.', wrong: true, reason: 1, explain: 'That is what it should do, but line 4 divides by `len(reports)`, all the reports. When the explanation and the code disagree, the code made the number.' },
    { text: `Result: **${R.aiShare}%** of the Kisumu office's partner reports arrived late.`, wrong: true, reason: 0, explain: `${R.kisumuLate} ÷ ${R.all} is about ${R.aiShare}%. The right figure is ${R.kisumuLate} ÷ ${R.kisumu} = ${R.share}%.` },
    { text: 'That is the lowest late-report rate of the three offices.', wrong: true, reason: 2, explain: `With the right denominator, Kisumu is ${R.share}%. Nakuru is about ${R.rates.Nakuru}% (${ofOffice('Nakuru')}) and Mombasa ${R.rates.Mombasa}% (${ofOffice('Mombasa')}), so Nakuru is the lowest. The wrong total made Kisumu look best.` },
  ],
  success: 'The code was almost right: two lines out of three were fine, and the mistake was one word, `reports` where `kisumu` belonged. That is typical. You don\'t need to write Python to catch it, only to ask the fourth question: divided by what?',
};

const fixTheCode = {
  id: 'fix-the-code',
  kind: 'answer',
  title: 'Work it out: the right share',
  minutes: 5,
  body: `The same made-up list of reports. Late means more than ${LATE_AFTER} days after the end of the quarter.

${REPORTS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **Kisumu** reports should the code divide by?',
      answer: R.kisumu,
      unit: 'reports',
      hint: 'Count the rows whose office is Kisumu.',
      explain: `${R.kisumu}: ${kisumu.map((r) => r.report).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`,
    },
    {
      q: 'What share of the Kisumu reports arrived late, in percent?',
      answer: R.share,
      unit: '%',
      hint: 'Two Kisumu reports took more than 30 days.',
      explain: `${R.share}%: ${R.kisumuLate} late (${kisumuLate.map((r) => `${r.report} at ${r.days} days`).join(', ')}) out of ${R.kisumu}.`,
    },
    {
      q: 'Which office has the **lowest** share of late reports?',
      answer: R.lowest,
      accept: [`${R.lowest} office`, `the ${R.lowest} office`],
      hint: 'Work out the share for Mombasa and Nakuru the same way.',
      explain: `${R.lowest}: ${ofOffice(R.lowest)} late, about ${R.rates[R.lowest]}%. Kisumu is ${R.share}% and Mombasa ${R.rates.Mombasa}%. R-10, at exactly 30 days, is not late: "more than 30" means 31 or more.`,
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: two totals that don\'t match',
  minutes: 7,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, volunteer manager at the ${COLLECTIVE} (a made-up community arts charity)\n\n"The AI tool says our volunteers completed **${T.aiTotal}** shifts in the third quarter. Our monthly reports add up to **${T.total}**. Which number goes in tomorrow's report to the trustees?"`,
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
      text: 'The tool shows its query:\n\n`SELECT COUNT(*) FROM shifts WHERE status = \'completed\' AND shift_date >= \'2026-07-01\' AND shift_date < \'2026-09-01\'`\n\nThe third quarter is July, August and September. What do you notice?',
      choices: [
        { label: 'It looks technical, so it is probably right', explain: 'Looking technical says nothing about which rows it counts. Read the dates.' },
        { label: 'The status filter is wrong', explain: 'The monthly reports count completed shifts too, so that condition matches the question. Look at the dates.' },
        { label: 'The dates stop before September 1: September is missing', to: 'check', explain: 'The query covers July and August only. A date range that ends a month early is a range that misses rows.' },
      ],
    },
    check: {
      text: `September's monthly report says **${T.september}**. ${T.aiTotal} + ${T.september} = ${T.total}, the same as the reports. What goes in the trustees' report?`,
      choices: [
        { label: `${T.aiTotal}, with a footnote: "AI-generated, may contain errors"`, to: 'disclaimer' },
        { label: `${T.total}, and a line on how you checked it`, to: 'tell', explain: 'The figure that covers the whole quarter, and the check that backs it.' },
      ],
    },
    disclaimer: {
      text: `A warning label doesn't make a wrong number right: the trustees would read ${T.aiTotal} and plan with it. You already know the right figure. Start the ticket again and use it.`,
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
      text: `The trustees' report says ${T.total}, and ${MANAGER} knows why the first figure was low. **What made it work:** you didn't pick whichever number looked more official. You asked for the work, read the dates against the question, and checked the result against a figure you could trust.`,
      end: true,
    },
  },
};

const knowTheSubject = {
  ...coreStep('know-the-subject'),
  body: swapText(coreStep('know-the-subject').body, [
    ['- that "the share of North invoices" divides by North invoices.', '- that "the share of Kisumu reports" divides by Kisumu reports.'],
  ]),
};

const coreCards = coreStep('cards');
const cards = {
  ...coreCards,
  cards: coreCards.cards.map((c) => (c.id !== 'wa4-denominator' ? c : {
    ...c,
    back: swapText(c.back, [['the share of North invoices divides by North invoices.', 'the share of Kisumu reports divides by Kisumu reports.']]),
  })),
};

const buildIt = {
  id: 'build-it',
  kind: 'build',
  title: 'Build it: get a figure and the work behind it, then check both',
  minutes: 25,
  body: `Do this in **the AI tool your organization approved**, with **made-up data only**. The file below is the ${PARTNERSHIP}'s list of partner reports from this tutorial (the partnership and every figure in it are made up), so you already know the right answer. If your tool can't take a file, paste the rows as text instead.

1. **Download the file** below and open it in your spreadsheet, so you can see every row.
2. **Give it to the AI tool** and ask: *"What share of the Kisumu office's reports arrived late? Late means more than 30 days after the end of the quarter."*
3. **Ask for the work** with the follow-up you wrote in this tutorial: the formula, query or code, which rows it included, what it divided by, in plain words, and what it assumed.
4. **Read the work with the four questions.** Which data? Which rows? What does it do with them? Divided by what? Write one line for each.
5. **Check the figure yourself.** In your spreadsheet, filter the office column to Kisumu: count the rows, then count those with more than 30 days. Divide. You should get ${R.share}%. Did the tool?
6. **Try one change.** Ask: *"Now do the same for all three offices, and tell me which is lowest."* Read the new work the same way. (The answer is ${R.lowest}, at about ${R.rates[R.lowest]}%.)
7. **Then once with your own kind of work.** Make up a small table like one you use in your job (ten rows: invented groups, places and figures, nothing about real people you serve), ask one question, and check the work the same way.

Keep your notes: the question, the work, your four answers, your own figure, and whether they matched. With your note from Tutorial 1, it is evidence that you check what AI produces, and it feeds the use case you build in Tutorial 7.

**Learn what the AI just did.** The formulas, sums, counts and shares in this tutorial are taught from the start in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com). To read and write code like the AI's Python, take [Python for AWS](https://python.aws-study-flashcards-app.com). For how data, files and databases work, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
  downloads: [{ filename: 'made-up-partner-reports.csv', label: 'made-up-partner-reports.csv', content: () => REPORTS_CSV }],
  checklist: [
    'I gave the made-up list of partner reports to the AI tool my organization approved',
    'I asked for the formula, query or code behind its figure',
    'I answered the four questions about its work',
    'I worked out the share myself and compared it with the tool\'s',
    'I tried the same check on a small made-up table from my own kind of work',
  ],
};

export default editionOf(core, {
  replace: {
    'show-your-work': showYourWork,
    'read-it-like-a-sentence': readItLikeASentence,
    'four-questions': fourQuestions,
    'ask-for-the-work': askForTheWork,
    'check-the-formula': checkTheFormula,
    'fix-the-formula': fixTheFormula,
    'check-the-query': checkTheQuery,
    'fix-the-query': fixTheQuery,
    'check-the-code': checkTheCode,
    'fix-the-code': fixTheCode,
    ticket,
    'know-the-subject': knowTheSubject,
    cards,
    'build-it': buildIt,
  },
});
