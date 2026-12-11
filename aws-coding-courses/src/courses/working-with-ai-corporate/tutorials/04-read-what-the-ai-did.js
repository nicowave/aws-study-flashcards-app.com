// Tutorial 4 of Working with AI: Corporate Edition: the core lesson
// (../../working-with-ai/tutorials/04-read-what-the-ai-did.js) with its examples swapped for company
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped, with every figure computed below from made-up tables (FACTS):
// - the spreadsheet: a made-up consulting firm's marketing team and its event sign-ups by month,
//   instead of an animal rescue's donations (check-the-formula, fix-the-formula);
// - the database query: a made-up retailer's people team and its training records, instead of a
//   county's permits (check-the-query, fix-the-query);
// - the code: a made-up logistics firm's procurement office and its purchase orders by
//   warehouse, late when delivered more than 14 days after the order, instead of a supplier's
//   invoices by region (check-the-code, fix-the-code, ask-for-the-work, the build-it download);
// - the ticket: a made-up manufacturer's unplanned machine stoppages, instead of a clinic's
//   missed appointments;
// - the read steps that quote those examples (show-your-work, read-it-like-a-sentence,
//   four-questions, know-the-subject) and the one flashcard that names them (wa4-denominator),
//   by swapping only the example words; build-it points to Tutorial 7.
// The quiz is sector-neutral and stays as it is.
//
// No new outside facts: the edited read steps keep the core's sources (SUM, AVERAGE, SQL basics)
// for the very same facts. Every company, person and figure here is made up and labelled so; the
// AI answers were written in advance for this lesson.
import core, { FACTS as CORE } from '../../working-with-ai/tutorials/04-read-what-the-ai-did';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The companies, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`04-read-what-the-ai-did corporate edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

const num = (n) => n.toLocaleString('en-US');
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');
const listAnd = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

// Example 1, a spreadsheet: Marlowick Advisory (made up), sign-ups for its client events by month.
// Column A is the month, column B the sign-ups; the header is row 1, so January is row 2 and June
// is row 7.
const ADVISORY = 'Marlowick Advisory';
const SIGNUPS = [['January', 1240], ['February', 1310], ['March', 1180], ['April', 1420], ['May', 1350], ['June', 1900]];
const signupRows = SIGNUPS.map(([month, n], i) => ({ row: i + 2, month, n }));
const sumRows = (from, to) => signupRows.filter((r) => r.row >= from && r.row <= to).reduce((t, r) => t + r.n, 0);
const LAST_ROW = signupRows.at(-1).row;
const AI_LAST_ROW = LAST_ROW - 1; // the AI's range stops one row short
const fellIn = SIGNUPS.filter(([, n], i) => i > 0 && n < SIGNUPS[i - 1][1]).map(([m]) => m);

// Example 2, a database query: Calderwick Outfitters (made up), its people team's training table.
const RETAILER = 'Calderwick Outfitters';
const TRAININGS = [
  ['T-101', 'safety', 'completed', '2026-03'],
  ['T-102', 'service', 'completed', '2026-03'],
  ['T-103', 'safety', 'booked', '2026-03'],
  ['T-104', 'safety', 'completed', '2026-02'],
  ['T-105', 'safety', 'completed', '2026-03'],
  ['T-106', 'forklift', 'completed', '2026-03'],
  ['T-107', 'safety', 'missed', '2026-03'],
  ['T-108', 'safety', 'completed', '2026-04'],
  ['T-109', 'safety', 'completed', '2026-03'],
  ['T-110', 'service', 'booked', '2026-04'],
].map(([id, course, status, month]) => ({ id, course, status, month }));
const completedSafety = TRAININGS.filter((t) => t.course === 'safety' && t.status === 'completed');
const otherMonthIds = completedSafety.filter((t) => t.month !== '2026-03');
const marchIds = completedSafety.filter((t) => t.month === '2026-03').map((t) => t.id);

// Example 3, code: Quorleigh Logistics (made up), its procurement office's purchase orders, by the
// warehouse that received them. Late means delivered more than 14 days after the order.
const LOGISTICS = 'Quorleigh Logistics';
const ORDERS = [
  ['PO-01', 'North', 6], ['PO-02', 'South', 20], ['PO-03', 'North', 18], ['PO-04', 'East', 8],
  ['PO-05', 'North', 9], ['PO-06', 'South', 10], ['PO-07', 'North', 21], ['PO-08', 'East', 16],
  ['PO-09', 'North', 12], ['PO-10', 'South', 14], ['PO-11', 'East', 11], ['PO-12', 'South', 17],
].map(([order, warehouse, days]) => ({ order, warehouse, days }));
const LATE_AFTER = 14;
const WAREHOUSES = ['North', 'South', 'East'];
const round1 = (n) => Math.round(n * 10) / 10;
const byWarehouse = (w) => ORDERS.filter((o) => o.warehouse === w);
const lateOf = (rows) => rows.filter((o) => o.days > LATE_AFTER);
const rates = Object.fromEntries(WAREHOUSES.map((w) => [w, round1((lateOf(byWarehouse(w)).length / byWarehouse(w).length) * 100)]));
const north = byWarehouse('North');
const northLate = lateOf(north);
const lowest = WAREHOUSES.reduce((a, b) => (rates[b] < rates[a] ? b : a));
const ofWarehouse = (w) => `${lateOf(byWarehouse(w)).length} of ${byWarehouse(w).length}`;
const exactlyOnTime = ORDERS.find((o) => o.days === LATE_AFTER);

// The work ticket: Vennacott Plastics (made up), unplanned machine stoppages by month
const PLANT = 'Vennacott Plastics';
const MANAGER = 'Cuthbert';
const STOPPAGES = { July: 46, August: 39, September: 51 };

export const FACTS = {
  signups: {
    rows: `B2:B${LAST_ROW}`,
    aiRows: `B2:B${AI_LAST_ROW}`,
    total: sumRows(2, LAST_ROW), // 8,400
    aiTotal: sumRows(2, AI_LAST_ROW), // 6,500
    leftOut: signupRows.at(-1).n, // 1,900
    leftOutMonth: signupRows.at(-1).month,
    missedRow: LAST_ROW,
    average: sumRows(2, LAST_ROW) / SIGNUPS.length, // 1,400
    roseEveryMonth: fellIn.length === 0, // false: it fell in March and May
    fellIn,
    busiest: SIGNUPS.reduce((a, b) => (b[1] > a[1] ? b : a))[0],
  },
  trainings: {
    aiCount: completedSafety.length, // 5
    count: marchIds.length, // 3
    otherMonths: otherMonthIds.length, // 2
    february: completedSafety.filter((t) => t.month === '2026-02').length, // 1
  },
  orders: {
    all: ORDERS.length, // 12
    north: north.length, // 5
    northLate: northLate.length, // 2
    aiShare: Math.round((northLate.length / ORDERS.length) * 100), // 17
    share: (northLate.length / north.length) * 100, // 40
    rates, // North 40, South 50, East 33.3
    lowest, // East
  },
  ticket: {
    aiTotal: STOPPAGES.July + STOPPAGES.August, // 85
    total: STOPPAGES.July + STOPPAGES.August + STOPPAGES.September, // 136
    september: STOPPAGES.September,
  },
};
const S = FACTS.signups;
const G = FACTS.trainings;
const R = FACTS.orders;
const T = FACTS.ticket;

const SIGNUPS_TABLE = mdTable(['Row', 'A: Month', 'B: Sign-ups'], [
  ['1', '*Month*', '*Sign-ups*'],
  ...signupRows.map((r) => [String(r.row), r.month, num(r.n)]),
]);
const TRAININGS_TABLE = mdTable(['id', 'course', 'status', 'month'], TRAININGS.map((t) => [t.id, t.course, t.status, t.month]));
const ORDERS_TABLE = mdTable(['order', 'warehouse', 'days_to_deliver'], ORDERS.map((o) => [o.order, o.warehouse, String(o.days)]));
const ORDERS_CSV = `order,warehouse,days_to_deliver\n${ORDERS.map((o) => `${o.order},${o.warehouse},${o.days}`).join('\n')}\n`;

const showYourWork = {
  ...coreStep('show-your-work'),
  body: swapText(coreStep('show-your-work').body, [
    ['("total donations this half-year", "how many permits we approved in March", "what share of invoices were paid late")', '("event sign-ups this half-year", "how many safety trainings were completed in March", "what share of orders arrived late")'],
  ]),
};

const readItLikeASentence = {
  ...coreStep('read-it-like-a-sentence'),
  body: swapText(coreStep('read-it-like-a-sentence').body, [
    ['FROM permits\nWHERE type = \'building\' AND status = \'approved\'', 'FROM trainings\nWHERE course = \'safety\' AND status = \'completed\''],
    ['count the rows in the permits table where the type is building **and** the status is approved.', 'count the rows in the trainings table where the course is safety **and** the status is completed.'],
    ['north = [r for r in invoices if r["region"] == "North"]\nlate = [r for r in north if r["days_to_pay"] > 30]\nshare = len(late) / len(north) * 100', `north = [r for r in orders if r["warehouse"] == "North"]\nlate = [r for r in north if r["days_to_deliver"] > ${LATE_AFTER}]\nshare = len(late) / len(north) * 100`],
    ['keep the invoices whose region is North and call them **north**', 'keep the orders whose warehouse is North and call them **north**'],
    ['keep the ones paid after more than 30 days', `keep the ones delivered more than ${LATE_AFTER} days after the order`],
    ['divide by the number of North invoices', 'divide by the number of North orders'],
  ]),
};

const fourQuestions = {
  ...coreStep('four-questions'),
  body: swapText(coreStep('four-questions').body, [
    ['the right month, the right region, the right status?', 'the right month, the right warehouse, the right status?'],
    ['"How many invoices" is a count; "how much was invoiced" is a sum.', '"How many orders" is a count; "how much was ordered" is a sum.'],
    ['"The share of **North** invoices paid late" divides by the number of North invoices, not by every invoice in the company.', '"The share of **North** warehouse orders that arrived late" divides by the number of North orders, not by every order in the company.'],
    ['Six months of about four or five thousand each can\'t add up to much less than twenty-four thousand.', 'Six months of about twelve hundred or more sign-ups each, one of them nearly two thousand, can\'t add up to much less than eight thousand.'],
    [`If the tool says the average of six months is ${CORE.donations.average.toLocaleString('en-US')}, the total must be six times that.`, `If the tool says the average of six months is ${num(S.average)}, the total must be six times that.`],
  ]),
};

const askForTheWork = {
  id: 'ask-for-the-work',
  kind: 'rewrite',
  title: 'Write it: ask for the work behind a number',
  minutes: 6,
  body: `Your AI tool has just told you: *"${R.aiShare}% of the North warehouse's orders arrived late."* You want to use the figure in a report to the head of procurement, so first you ask for the work.

${MADE_UP}`,
  target: 'en',
  source: 'Are you sure?',
  task: `Write a follow-up in the same conversation. Ask the tool to show the **formula, query or code** it used, **which rows** it included, what it **divided by**, and to **explain each part in plain words**. Also ask it to say anything it **assumed or left out** (for example, what it counted as "late").`,
  minWords: 20,
  mustUse: [
    { any: ['formula*', 'query', 'queries', 'code', 'calculat*', 'working*', 'show your work', 'show me your work', 'how you got', 'how did you get', 'how you worked', 'how you came', 'spreadsheet*', 'sql', 'python', 'script*'], label: 'the formula, query or code it used' },
    { any: ['row*', 'cell*', 'range*', 'record*', 'orders it', 'orders you', 'which orders', 'filter*'], label: 'which rows it included' },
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
  body: `**The question:** a marketing coordinator at ${ADVISORY} (a made-up consulting firm) asked the team's AI tool for the total sign-ups for the firm's client events from **January to June** and the average per month, for the marketing director's half-year review. This is the sheet the tool worked on:

${SIGNUPS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each formula against the sheet. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out rows it should include', 'Says the formula does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here are the event sign-up figures for January to June.' },
    { text: `For the total I used \`=SUM(${S.aiRows})\`.`, wrong: true, reason: 0, explain: `The months run from row 2 to row ${S.missedRow}. ${S.aiRows} stops at row ${S.missedRow - 1}, so ${S.leftOutMonth} (${num(S.leftOut)} sign-ups) is not added. The range should be ${S.rows}.` },
    { text: `\`${S.aiRows}\` covers the Sign-ups column from January down to June.`, wrong: true, reason: 1, explain: 'It covers January to May. The sentence describes the formula the tool should have written, not the one it did. When they disagree, the formula is what made the number.' },
    { text: `Total sign-ups, January to June: **${num(S.aiTotal)}**.`, wrong: true, reason: 0, explain: `${num(S.aiTotal)} is what the short range adds up to. With ${S.leftOutMonth} included the total is ${num(S.total)}.` },
    { text: `Average per month: \`=AVERAGE(${S.rows})\`, which gives **${num(S.average)}** sign-ups.` },
    { text: `${S.busiest} was the busiest month, at ${num(S.leftOut)} sign-ups.` },
    { text: 'Sign-ups rose every month from January to June.', wrong: true, reason: 2, explain: `They fell in ${listAnd(S.fellIn)}. A smooth story about the trend is easy to believe and easy to check: read down the column.` },
  ],
  success: `One quick check would have caught it without reading a single formula: the tool's own average, ${num(S.average)} sign-ups a month, times six months is ${num(S.average * SIGNUPS.length)}, not ${num(S.aiTotal)}. When two of the tool's figures can't both be right, look at the work.`,
};

const fixTheFormula = {
  id: 'fix-the-formula',
  kind: 'answer',
  title: 'Work it out: the right total',
  minutes: 4,
  body: `The same made-up sheet:

${SIGNUPS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'What range should the total use?',
      answer: S.rows,
      accept: [`=SUM(${S.rows})`, `SUM(${S.rows})`, 'B2 to B7', 'B2 through B7', 'B2-B7'],
      hint: 'January is in row 2. Which row is June in?',
      explain: `${S.rows}: from January in row 2 to ${S.leftOutMonth} in row ${S.missedRow}.`,
    },
    {
      q: 'How many sign-ups were there in total, January to June?',
      answer: S.total,
      unit: 'sign-ups',
      hint: 'Add all six months, or add June to the AI\'s total.',
      explain: `${num(S.total)}: the AI's ${num(S.aiTotal)} plus ${S.leftOutMonth}'s ${num(S.leftOut)}. It also matches the average: ${num(S.average)} × 6 = ${num(S.total)}.`,
    },
    {
      q: 'By how many sign-ups was the AI\'s total too low?',
      answer: S.leftOut,
      unit: 'sign-ups',
      explain: `${num(S.leftOut)}: all of ${S.leftOutMonth}, the month the range left out. That is the busiest month, missing from a review of how the half-year went.`,
    },
  ],
};

const checkTheQuery = {
  id: 'check-the-query',
  kind: 'spot',
  title: 'Check the AI: a database query',
  minutes: 7,
  body: `**The question:** someone on the people team (the HR team) at ${RETAILER} (a made-up retailer) asked the AI tool: *"How many **safety** trainings were **completed** in **March 2026**?"* The tool can query the trainings table. Here it is (only ten rows, so you can check by eye):

${TRAININGS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read the query against the question. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out a condition the question needs', 'Says the query does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'I ran this query on the `trainings` table:' },
    { text: '`SELECT COUNT(*)`' },
    { text: '`FROM trainings`' },
    { text: '`WHERE course = \'safety\' AND status = \'completed\';`', wrong: true, reason: 0, explain: 'The question asks about March 2026, and there is no condition on the month. Completed safety trainings from February and April are counted too. The WHERE part needs `AND month = \'2026-03\'`.' },
    { text: 'This counts the safety trainings completed in March.', wrong: true, reason: 1, explain: 'It counts the completed safety trainings from every month in the table. The sentence says what the question asked, not what the query does.' },
    { text: `Result: **${G.aiCount}** safety trainings were completed in March.`, wrong: true, reason: 0, explain: `${G.aiCount} includes ${G.otherMonths} trainings from other months (${otherMonthIds[0].id} in February, ${otherMonthIds[1].id} in April). March alone has ${G.count}.` },
    { text: `In February, ${G.february} safety training was completed.` },
    { text: 'A safety training usually takes about two hours.', wrong: true, reason: 2, explain: 'The table has no start times or lengths, so nothing in it says how long a training takes. A claim the data can\'t support doesn\'t belong next to the figures.' },
  ],
  success: 'A missing condition never causes an error message. The query runs, the number looks reasonable, and it answers a bigger question than the one you asked. That is why you read the WHERE part against every word of the question: safety, completed, March.',
};

const fixTheQuery = {
  id: 'fix-the-query',
  kind: 'answer',
  title: 'Work it out: the right count',
  minutes: 4,
  body: `The same made-up trainings table:

${TRAININGS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **safety** trainings were **completed** in **March 2026**?',
      answer: G.count,
      unit: 'trainings',
      hint: 'Three conditions: course safety, status completed, month 2026-03.',
      explain: `${G.count}: ${listAnd(marchIds)}. T-103 is only booked and T-107 was missed.`,
    },
    {
      q: 'How many of the AI\'s trainings came from other months?',
      answer: G.otherMonths,
      unit: 'trainings',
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
  body: `**The question:** a buyer in the procurement office at ${LOGISTICS} (a made-up logistics firm) asked the AI tool: *"What share of the orders delivered to our **North** warehouse arrived late?"* A **purchase order** is the company's written order to a supplier; late means delivered more than ${LATE_AFTER} days after the order. The tool wrote and ran a few lines of Python on this list of last month's orders, from the firm's three warehouses:

${ORDERS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each line of code in plain words. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Divides by the wrong total', 'Says the code does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here is the code I ran on your list of orders:' },
    { text: '`north = [r for r in orders if r["warehouse"] == "North"]`' },
    { text: `\`late = [r for r in north if r["days_to_deliver"] > ${LATE_AFTER}]\`` },
    { text: '`share = len(late) / len(orders) * 100`', wrong: true, reason: 0, explain: `It divides the late North orders (${R.northLate}) by every order in the list (${R.all}). The share of North orders needs the number of North orders underneath: \`len(north)\`, which is ${R.north}.` },
    { text: 'It divides the late North orders by the number of North orders.', wrong: true, reason: 1, explain: 'That is what it should do, but line 4 divides by `len(orders)`, all the orders. When the explanation and the code disagree, the code made the number.' },
    { text: `Result: **${R.aiShare}%** of the North warehouse's orders arrived late.`, wrong: true, reason: 0, explain: `${R.northLate} ÷ ${R.all} is about ${R.aiShare}%. The right figure is ${R.northLate} ÷ ${R.north} = ${R.share}%.` },
    { text: 'That is the lowest late-delivery rate of the three warehouses.', wrong: true, reason: 2, explain: `With the right denominator, North is ${R.share}%. East is about ${R.rates.East}% (${ofWarehouse('East')}) and South ${R.rates.South}% (${ofWarehouse('South')}), so East is the lowest. The wrong total made North look best.` },
  ],
  success: 'The code was almost right: two lines out of three were fine, and the mistake was one word, `orders` where `north` belonged. That is typical. You don\'t need to write Python to catch it, only to ask the fourth question: divided by what?',
};

const fixTheCode = {
  id: 'fix-the-code',
  kind: 'answer',
  title: 'Work it out: the right share',
  minutes: 5,
  body: `The same made-up list of orders. Late means delivered more than ${LATE_AFTER} days after the order.

${ORDERS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **North** orders should the code divide by?',
      answer: R.north,
      unit: 'orders',
      hint: 'Count the rows whose warehouse is North.',
      explain: `${R.north}: ${listAnd(north.map((o) => o.order))}.`,
    },
    {
      q: 'What share of the North orders arrived late, in percent?',
      answer: R.share,
      unit: '%',
      hint: `Two North orders took more than ${LATE_AFTER} days.`,
      explain: `${R.share}%: ${R.northLate} late (${northLate.map((o) => `${o.order} at ${o.days} days`).join(', ')}) out of ${R.north}.`,
    },
    {
      q: 'Which warehouse has the **lowest** share of late orders?',
      answer: R.lowest,
      accept: [`${R.lowest} warehouse`, `the ${R.lowest} warehouse`],
      hint: 'Work out the share for South and East the same way.',
      explain: `${R.lowest}: ${ofWarehouse(R.lowest)} late, about ${R.rates[R.lowest]}%. North is ${R.share}% and South ${R.rates.South}%. ${exactlyOnTime.order}, at exactly ${LATE_AFTER} days, is not late: "more than ${LATE_AFTER}" means ${LATE_AFTER + 1} or more.`,
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: two totals that don\'t match',
  minutes: 7,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

An **unplanned stoppage** is a time a production line stops when nobody planned it to, for example because a machine breaks down.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, operations manager at ${PLANT} (a made-up manufacturer)\n\n"The AI tool says we had **${T.aiTotal}** unplanned stoppages in the third quarter. Our monthly line reports add up to **${T.total}**. Which number goes in tomorrow's quarterly review with the plant director?"`,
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
      text: 'The tool shows its query:\n\n`SELECT COUNT(*) FROM stoppages WHERE kind = \'unplanned\' AND stop_date >= \'2026-07-01\' AND stop_date < \'2026-09-01\'`\n\nThe third quarter is July, August and September. What do you notice?',
      choices: [
        { label: 'It looks technical, so it is probably right', explain: 'Looking technical says nothing about which rows it counts. Read the dates.' },
        { label: 'The "unplanned" filter is wrong', explain: 'The monthly reports count unplanned stoppages too, so that condition matches the question. Look at the dates.' },
        { label: 'The dates stop before September 1: September is missing', to: 'check', explain: 'The query covers July and August only. A date range that ends a month early is a range that misses rows.' },
      ],
    },
    check: {
      text: `September's line report says **${T.september}**. ${T.aiTotal} + ${T.september} = ${T.total}, the same as the reports. What goes in the quarterly review?`,
      choices: [
        { label: `${T.aiTotal}, with a footnote: "AI-generated, may contain errors"`, to: 'disclaimer' },
        { label: `${T.total}, and a line on how you checked it`, to: 'tell', explain: 'The figure that covers the whole quarter, and the check that backs it.' },
      ],
    },
    disclaimer: {
      text: `A warning label doesn't make a wrong number right: the plant director would read ${T.aiTotal} and plan maintenance with it. You already know the right figure. Start the ticket again and use it.`,
      end: 'retry',
    },
    tell: {
      text: `${MANAGER} asks what happened. What do you tell him?`,
      choices: [
        { label: 'Nothing: the number is fixed now', explain: `The team will use the tool again next quarter. ${MANAGER} should know it can miss a month, so whoever runs it checks the dates.` },
        { label: `The tool's query stopped at August 31. With September it matches the line reports: ${T.total}. I checked the query's dates and the totals.`, to: 'done', explain: 'What went wrong, the right figure, and how you know.' },
      ],
    },
    done: {
      text: `The quarterly review says ${T.total}, and ${MANAGER} knows why the first figure was low. **What made it work:** you didn't pick whichever number looked more official. You asked for the work, read the dates against the question, and checked the result against a figure you could trust.`,
      end: true,
    },
  },
};

const knowTheSubject = {
  ...coreStep('know-the-subject'),
  body: swapText(coreStep('know-the-subject').body, [
    ['- that "the share of North invoices" divides by North invoices.', '- that "the share of North warehouse orders" divides by North orders.'],
  ]),
};

const coreCards = coreStep('cards');
const cards = {
  ...coreCards,
  cards: coreCards.cards.map((c) => (c.id !== 'wa4-denominator' ? c : {
    ...c,
    back: swapText(c.back, [['the share of North invoices divides by North invoices.', 'the share of North warehouse orders divides by North orders.']]),
  })),
};

const buildIt = {
  id: 'build-it',
  kind: 'build',
  title: 'Build it: get a figure and the work behind it, then check both',
  minutes: 25,
  body: `Do this in **the AI tool your employer approved**, with **made-up data only**. The file below is ${LOGISTICS}'s list of purchase orders from this tutorial (the company and every figure in it are made up), so you already know the right answer. If your tool can't take a file, paste the rows as text instead.

1. **Download the file** below and open it in your spreadsheet, so you can see every row.
2. **Give it to the AI tool** and ask: *"What share of the North warehouse's orders arrived late? Late means delivered more than ${LATE_AFTER} days after the order."*
3. **Ask for the work** with the follow-up you wrote in this tutorial: the formula, query or code, which rows it included, what it divided by, in plain words, and what it assumed.
4. **Read the work with the four questions.** Which data? Which rows? What does it do with them? Divided by what? Write one line for each.
5. **Check the figure yourself.** In your spreadsheet, filter the warehouse column to North: count the rows, then count those with more than ${LATE_AFTER} days. Divide. You should get ${R.share}%. Did the tool?
6. **Try one change.** Ask: *"Now do the same for all three warehouses, and tell me which is lowest."* Read the new work the same way. (The answer is ${R.lowest}, at about ${R.rates[R.lowest]}%.)
7. **Then once with your own kind of work.** Make up a small table like one you use in your job (ten rows: invented teams, products and figures, nothing about real customers, suppliers or colleagues), ask one question, and check the work the same way.

Keep your notes: the question, the work, your four answers, your own figure, and whether they matched. With your note from Tutorial 1, it is evidence that you check what AI produces, and it feeds the use case you build in Tutorial 7.

**Learn what the AI just did.** The formulas, sums, counts and shares in this tutorial are taught from the start in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com). To read and write code like the AI's Python, take [Python for AWS](https://python.aws-study-flashcards-app.com). For how data, files and databases work, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
  downloads: [{ filename: 'made-up-purchase-orders.csv', label: 'made-up-purchase-orders.csv', content: () => ORDERS_CSV }],
  checklist: [
    'I gave the made-up list of purchase orders to the AI tool my employer approved',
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
