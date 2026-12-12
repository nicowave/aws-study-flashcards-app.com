// Tutorial 4 of Working with AI: Data Edition: the core lesson
// (../../working-with-ai/tutorials/04-read-what-the-ai-did.js) with its examples swapped for
// data-work ones through editionOf (src/shared/edition.js). Never edit the core file for the
// edition: swap a step here by its core id instead.
//
// Swapped, with every figure computed below from made-up tables (FACTS):
// - the spreadsheet: a made-up warehouse operator's orders shipped by month, instead of an animal
//   rescue's donations (check-the-formula, fix-the-formula);
// - the database query: a made-up subscription software company's subscription changes for its
//   churn report, instead of a county's permits (check-the-query, fix-the-query);
// - the code: a made-up city transit agency's bus trips by route, late when the bus ran more than
//   5 minutes behind the timetable, instead of a supplier's invoices by region (check-the-code,
//   fix-the-code, ask-for-the-work, the build-it download);
// - the ticket: a made-up community health program's home visits by quarter, instead of a clinic's
//   missed appointments;
// - the read steps that quote those examples (show-your-work, read-it-like-a-sentence,
//   four-questions, know-the-subject) and the one flashcard that names them (wa4-denominator),
//   by swapping only the example words; build-it points to Tutorial 7.
// The quiz is sector-neutral and stays as it is.
//
// No new outside facts: the edited read steps keep the core's sources (SUM, AVERAGE, SQL basics)
// for the very same facts. Every organization, person and figure here is made up and labelled so;
// the AI answers were written in advance for this lesson. The people who own the real data still
// review any query or code before it is used on real data or for a published figure.
import core, { FACTS as CORE } from '../../working-with-ai/tutorials/04-read-what-the-ai-did';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`04-read-what-the-ai-did data edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

const num = (n) => n.toLocaleString('en-US');
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// Example 1, a spreadsheet: Gorsewick Logistics (made up), orders shipped from its warehouse by
// month. Column A is the month, column B the orders; the header is row 1, so January is row 2 and
// June is row 7.
const WAREHOUSE = 'Gorsewick Logistics';
const SHIPPED = [['January', 8420], ['February', 7980], ['March', 9150], ['April', 8760], ['May', 8310], ['June', 10240]];
const orderRows = SHIPPED.map(([month, orders], i) => ({ row: i + 2, month, orders }));
const sumRows = (from, to) => orderRows.filter((r) => r.row >= from && r.row <= to).reduce((n, r) => n + r.orders, 0);
const LAST_ROW = orderRows.at(-1).row;
const AI_LAST_ROW = LAST_ROW - 1; // the AI's range stops one row short
const fellIn = SHIPPED.filter(([, o], i) => i > 0 && o < SHIPPED[i - 1][1]).map(([m]) => m);

// Example 2, a database query: Lantrigg Software (made up), its subscription_changes table, read
// for the monthly churn report.
const SOFTWARE = 'Lantrigg Software';
const CHANGES = [
  ['S-201', 'annual', 'cancelled', '2026-03'],
  ['S-202', 'monthly', 'cancelled', '2026-03'],
  ['S-203', 'annual', 'renewed', '2026-03'],
  ['S-204', 'annual', 'cancelled', '2026-02'],
  ['S-205', 'annual', 'cancelled', '2026-03'],
  ['S-206', 'monthly', 'renewed', '2026-03'],
  ['S-207', 'annual', 'paused', '2026-03'],
  ['S-208', 'annual', 'cancelled', '2026-04'],
  ['S-209', 'annual', 'cancelled', '2026-03'],
  ['S-210', 'monthly', 'paused', '2026-04'],
].map(([id, plan, event, month]) => ({ id, plan, event, month }));
const annualCancelled = CHANGES.filter((s) => s.plan === 'annual' && s.event === 'cancelled');
const otherMonthIds = annualCancelled.filter((s) => s.month !== '2026-03');
const marchIds = annualCancelled.filter((s) => s.month === '2026-03').map((s) => s.id);

// Example 3, code: Crickmere Transit (made up), one morning's bus trips on three routes. A trip
// is late when the bus ran more than 5 minutes behind the timetable.
const TRANSIT = 'Crickmere Transit';
const TRIPS = [
  ['T-01', 'Orchard', 2], ['T-02', 'Summit', 9], ['T-03', 'Orchard', 7], ['T-04', 'Canal', 4],
  ['T-05', 'Orchard', 3], ['T-06', 'Summit', 3], ['T-07', 'Orchard', 11], ['T-08', 'Canal', 6],
  ['T-09', 'Orchard', 4], ['T-10', 'Summit', 5], ['T-11', 'Canal', 1], ['T-12', 'Summit', 8],
].map(([trip, route, minutes]) => ({ trip, route, minutes }));
const LATE_AFTER = 5;
const ROUTES = ['Orchard', 'Summit', 'Canal'];
const round1 = (n) => Math.round(n * 10) / 10;
const byRoute = (r) => TRIPS.filter((t) => t.route === r);
const lateOf = (rows) => rows.filter((t) => t.minutes > LATE_AFTER);
const rates = Object.fromEntries(ROUTES.map((r) => [r, round1((lateOf(byRoute(r)).length / byRoute(r).length) * 100)]));
const orchard = byRoute('Orchard');
const orchardLate = lateOf(orchard);
const lowest = ROUTES.reduce((a, b) => (rates[b] < rates[a] ? b : a));
const ofRoute = (r) => `${lateOf(byRoute(r)).length} of ${byRoute(r).length}`;
const atLimit = TRIPS.filter((t) => t.minutes === LATE_AFTER).map((t) => t.trip);

// The work ticket: Glenwhistle Community Health Program (made up), completed home visits by month
const PROGRAM = 'Glenwhistle Community Health Program';
const MANAGER = 'Ottavio';
const VISITS = { July: 412, August: 389, September: 436 };

export const FACTS = {
  orders: {
    rows: `B2:B${LAST_ROW}`,
    aiRows: `B2:B${AI_LAST_ROW}`,
    total: sumRows(2, LAST_ROW), // 52,860
    aiTotal: sumRows(2, AI_LAST_ROW), // 42,620
    leftOut: orderRows.at(-1).orders, // 10,240
    leftOutMonth: orderRows.at(-1).month,
    missedRow: LAST_ROW,
    average: sumRows(2, LAST_ROW) / SHIPPED.length, // 8,810
    roseEveryMonth: SHIPPED.every(([, o], i) => i === 0 || o > SHIPPED[i - 1][1]), // false
    fellIn, // February, April, May
    busiest: SHIPPED.reduce((a, b) => (b[1] > a[1] ? b : a))[0], // June
  },
  subscriptions: {
    aiCount: annualCancelled.length, // 5
    count: marchIds.length, // 3
    otherMonths: otherMonthIds.length, // 2
    february: annualCancelled.filter((s) => s.month === '2026-02').length, // 1
  },
  trips: {
    all: TRIPS.length, // 12
    orchard: orchard.length, // 5
    orchardLate: orchardLate.length, // 2
    aiShare: Math.round((orchardLate.length / TRIPS.length) * 100), // 17
    share: (orchardLate.length / orchard.length) * 100, // 40
    rates, // Orchard 40, Summit 50, Canal 33.3
    lowest, // Canal
    atLimit, // T-10, exactly 5 minutes behind: not late
  },
  ticket: {
    aiTotal: VISITS.July + VISITS.August, // 801
    total: VISITS.July + VISITS.August + VISITS.September, // 1,237
    september: VISITS.September,
  },
};
const O = FACTS.orders;
const S = FACTS.subscriptions;
const R = FACTS.trips;
const T = FACTS.ticket;

const ORDERS_TABLE = mdTable(['Row', 'A: Month', 'B: Orders shipped'], [
  ['1', '*Month*', '*Shipped*'],
  ...orderRows.map((r) => [String(r.row), r.month, num(r.orders)]),
]);
const CHANGES_TABLE = mdTable(['id', 'plan', 'event', 'month'], CHANGES.map((s) => [s.id, s.plan, s.event, s.month]));
const TRIPS_TABLE = mdTable(['trip', 'route', 'minutes_behind'], TRIPS.map((t) => [t.trip, t.route, String(t.minutes)]));
const TRIPS_CSV = `trip,route,minutes_behind\n${TRIPS.map((t) => `${t.trip},${t.route},${t.minutes}`).join('\n')}\n`;
const listAnd = (xs) => xs.join(', ').replace(/, ([^,]*)$/, ' and $1');

const showYourWork = {
  ...coreStep('show-your-work'),
  body: swapText(coreStep('show-your-work').body, [
    ['("total donations this half-year", "how many permits we approved in March", "what share of invoices were paid late")', '("orders shipped this half-year", "how many annual subscriptions were cancelled in March", "what share of a bus route\'s trips ran late")'],
  ]),
};

const readItLikeASentence = {
  ...coreStep('read-it-like-a-sentence'),
  body: swapText(coreStep('read-it-like-a-sentence').body, [
    ['FROM permits\nWHERE type = \'building\' AND status = \'approved\'', 'FROM subscription_changes\nWHERE plan = \'annual\' AND event = \'cancelled\''],
    ['count the rows in the permits table where the type is building **and** the status is approved.', 'count the rows in the subscription_changes table where the plan is annual **and** the event is cancelled.'],
    ['north = [r for r in invoices if r["region"] == "North"]\nlate = [r for r in north if r["days_to_pay"] > 30]\nshare = len(late) / len(north) * 100', 'orchard = [t for t in trips if t["route"] == "Orchard"]\nlate = [t for t in orchard if t["minutes_behind"] > 5]\nshare = len(late) / len(orchard) * 100'],
    ['keep the invoices whose region is North and call them **north**', 'keep the trips whose route is Orchard and call them **orchard**'],
    ['keep the ones paid after more than 30 days', 'keep the ones that ran more than 5 minutes behind the timetable'],
    ['divide by the number of North invoices', 'divide by the number of Orchard trips'],
  ]),
};

const fourQuestions = {
  ...coreStep('four-questions'),
  body: swapText(coreStep('four-questions').body, [
    ['the right month, the right region, the right status?', 'the right month, the right route, the right status?'],
    ['"How many invoices" is a count; "how much was invoiced" is a sum.', '"How many orders" is a count; "how much the orders were worth" is a sum.'],
    ['"The share of **North** invoices paid late" divides by the number of North invoices, not by every invoice in the company.', '"The share of **Orchard** trips that ran late" divides by the number of Orchard trips, not by every trip the agency ran.'],
    ['Six months of about four or five thousand each can\'t add up to much less than twenty-four thousand.', 'Six months of about eight or nine thousand orders each can\'t add up to much less than forty-eight thousand.'],
    [`If the tool says the average of six months is ${CORE.donations.average.toLocaleString('en-US')}, the total must be six times that.`, `If the tool says the average of six months is ${num(O.average)}, the total must be six times that.`],
  ]),
};

const askForTheWork = {
  id: 'ask-for-the-work',
  kind: 'rewrite',
  title: 'Write it: ask for the work behind a number',
  minutes: 6,
  body: `Your AI tool has just told you: *"${R.aiShare}% of the Orchard route's trips ran late."* You want to use the figure in a report to your service planning manager, so first you ask for the work.

${MADE_UP}`,
  target: 'en',
  source: 'Are you sure?',
  task: `Write a follow-up in the same conversation. Ask the tool to show the **formula, query or code** it used, **which rows** it included, what it **divided by**, and to **explain each part in plain words**. Also ask it to say anything it **assumed or left out** (for example, what it counted as "late").`,
  minWords: 20,
  mustUse: [
    { any: ['formula*', 'query', 'queries', 'code', 'calculat*', 'working*', 'show your work', 'show me your work', 'how you got', 'how did you get', 'how you worked', 'how you came', 'spreadsheet*', 'sql', 'python', 'script*'], label: 'the formula, query or code it used' },
    { any: ['row*', 'cell*', 'range*', 'record*', 'trips it', 'trips you', 'which trips', 'filter*'], label: 'which rows it included' },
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
  body: `**The question:** the operations analyst at ${WAREHOUSE} (a made-up company that runs warehouses for online shops) asked the team's AI tool for the total orders shipped from **January to June** and the average per month, for a report to the operations director. An **order shipped** is one customer order packed and sent out of the warehouse. This is the sheet the tool worked on:

${ORDERS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each formula against the sheet. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out rows it should include', 'Says the formula does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here are the shipping figures for January to June.' },
    { text: `For the total I used \`=SUM(${O.aiRows})\`.`, wrong: true, reason: 0, explain: `The months run from row 2 to row ${O.missedRow}. ${O.aiRows} stops at row ${O.missedRow - 1}, so ${O.leftOutMonth} (${num(O.leftOut)} orders) is not added. The range should be ${O.rows}.` },
    { text: `\`${O.aiRows}\` covers the Shipped column from January down to June.`, wrong: true, reason: 1, explain: 'It covers January to May. The sentence describes the formula the tool should have written, not the one it did. When they disagree, the formula is what made the number.' },
    { text: `Total orders shipped, January to June: **${num(O.aiTotal)}**.`, wrong: true, reason: 0, explain: `${num(O.aiTotal)} is what the short range adds up to. With ${O.leftOutMonth} included the total is ${num(O.total)}.` },
    { text: `Average per month: \`=AVERAGE(${O.rows})\`, which gives **${num(O.average)}** orders.` },
    { text: `${O.busiest} was the busiest month, at ${num(O.leftOut)} orders.` },
    { text: 'The number of orders shipped rose every month from January to June.', wrong: true, reason: 2, explain: `It fell in ${listAnd(O.fellIn)}. A smooth story about the trend is easy to believe and easy to check: read down the column.` },
  ],
  success: `One quick check would have caught it without reading a single formula: the tool's own average, ${num(O.average)} orders a month, times six months is ${num(O.average * SHIPPED.length)}, not ${num(O.aiTotal)}. When two of the tool's figures can't both be right, look at the work.`,
};

const fixTheFormula = {
  id: 'fix-the-formula',
  kind: 'answer',
  title: 'Work it out: the right total',
  minutes: 4,
  body: `The same made-up sheet:

${ORDERS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'What range should the total use?',
      answer: O.rows,
      accept: [`=SUM(${O.rows})`, `SUM(${O.rows})`, 'B2 to B7', 'B2 through B7', 'B2-B7'],
      hint: 'January is in row 2. Which row is June in?',
      explain: `${O.rows}: from January in row 2 to ${O.leftOutMonth} in row ${O.missedRow}.`,
    },
    {
      q: 'How many orders were shipped in total, January to June?',
      answer: O.total,
      unit: 'orders',
      hint: 'Add all six months, or add June to the AI\'s total.',
      explain: `${num(O.total)}: the AI's ${num(O.aiTotal)} plus ${O.leftOutMonth}'s ${num(O.leftOut)}. It also matches the average: ${num(O.average)} × 6 = ${num(O.total)}.`,
    },
    {
      q: 'By how many orders was the AI\'s total too low?',
      answer: O.leftOut,
      unit: 'orders',
      explain: `${num(O.leftOut)}: all of ${O.leftOutMonth}, the month the range left out. That is the busiest month, missing from a report to the operations director about how the half-year went.`,
    },
  ],
};

const checkTheQuery = {
  id: 'check-the-query',
  kind: 'spot',
  title: 'Check the AI: a database query',
  minutes: 7,
  body: `**The question:** an analyst at ${SOFTWARE} (a made-up company that sells its software as a subscription) is preparing the monthly **churn report**, which tracks the customers who cancel. They asked the AI tool: *"How many **annual** subscriptions were **cancelled** in **March 2026**?"* An **annual** subscription is paid once a year; a **monthly** one, every month. The tool can query the subscription_changes table. Here it is (only ten rows, so you can check by eye):

${CHANGES_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read the query against the question. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out a condition the question needs', 'Says the query does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'I ran this query on the `subscription_changes` table:' },
    { text: '`SELECT COUNT(*)`' },
    { text: '`FROM subscription_changes`' },
    { text: '`WHERE plan = \'annual\' AND event = \'cancelled\';`', wrong: true, reason: 0, explain: 'The question asks about March 2026, and there is no condition on the month. Annual cancellations from February and April are counted too. The WHERE part needs `AND month = \'2026-03\'`.' },
    { text: 'This counts the annual subscriptions cancelled in March.', wrong: true, reason: 1, explain: 'It counts the annual cancellations from every month in the table. The sentence says what the question asked, not what the query does.' },
    { text: `Result: **${S.aiCount}** annual subscriptions were cancelled in March.`, wrong: true, reason: 0, explain: `${S.aiCount} includes ${S.otherMonths} cancellations from other months (${otherMonthIds[0].id} in February, ${otherMonthIds[1].id} in April). March alone has ${S.count}.` },
    { text: `In February, ${S.february} annual subscription was cancelled.` },
    { text: 'Most of these customers cancelled because of the price.', wrong: true, reason: 2, explain: 'The table has no column for why anyone cancelled, so nothing in it says the price was the reason. A claim the data can\'t support doesn\'t belong next to the figures, least of all in a churn report people will act on.' },
  ],
  success: 'A missing condition never causes an error message. The query runs, the number looks reasonable, and it answers a bigger question than the one you asked. That is why you read the WHERE part against every word of the question: annual, cancelled, March.',
};

const fixTheQuery = {
  id: 'fix-the-query',
  kind: 'answer',
  title: 'Work it out: the right count',
  minutes: 4,
  body: `The same made-up subscription_changes table:

${CHANGES_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **annual** subscriptions were **cancelled** in **March 2026**?',
      answer: S.count,
      unit: 'subscriptions',
      hint: 'Three conditions: plan annual, event cancelled, month 2026-03.',
      explain: `${S.count}: ${listAnd(marchIds)}. S-203 was renewed and S-207 was paused, so neither is a cancellation.`,
    },
    {
      q: 'How many of the AI\'s cancellations came from other months?',
      answer: S.otherMonths,
      unit: 'subscriptions',
      explain: `${S.otherMonths}: ${otherMonthIds[0].id} (February) and ${otherMonthIds[1].id} (April). ${S.count} + ${S.otherMonths} = ${S.aiCount}, the AI's figure.`,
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
  body: `**The question:** the ridership analyst at ${TRANSIT} (a made-up city transit agency) asked the AI tool: *"What share of this morning's trips on the **Orchard** route ran late?"* A **route** is one bus line. Late means the bus ran more than ${LATE_AFTER} minutes behind the timetable. The tool wrote and ran a few lines of Python on this list of trips, from three of the agency's routes:

${TRIPS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each line of code in plain words. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Divides by the wrong total', 'Says the code does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here is the code I ran on your list of trips:' },
    { text: '`orchard = [t for t in trips if t["route"] == "Orchard"]`' },
    { text: `\`late = [t for t in orchard if t["minutes_behind"] > ${LATE_AFTER}]\`` },
    { text: '`share = len(late) / len(trips) * 100`', wrong: true, reason: 0, explain: `It divides the late Orchard trips (${R.orchardLate}) by every trip in the list (${R.all}). The share of Orchard trips needs the number of Orchard trips underneath: \`len(orchard)\`, which is ${R.orchard}.` },
    { text: 'It divides the late Orchard trips by the number of Orchard trips.', wrong: true, reason: 1, explain: 'That is what it should do, but line 4 divides by `len(trips)`, all the trips. When the explanation and the code disagree, the code made the number.' },
    { text: `Result: **${R.aiShare}%** of the Orchard trips ran late.`, wrong: true, reason: 0, explain: `${R.orchardLate} ÷ ${R.all} is about ${R.aiShare}%. The right figure is ${R.orchardLate} ÷ ${R.orchard} = ${R.share}%.` },
    { text: 'That is the lowest late rate of the three routes.', wrong: true, reason: 2, explain: `With the right denominator, Orchard is ${R.share}%. Canal is about ${R.rates.Canal}% (${ofRoute('Canal')}) and Summit ${R.rates.Summit}% (${ofRoute('Summit')}), so Canal is the lowest. The wrong total made Orchard look best.` },
  ],
  success: 'The code was almost right: two lines out of three were fine, and the mistake was one word, `trips` where `orchard` belonged. That is typical. You don\'t need to write Python to catch it, only to ask the fourth question: divided by what?',
};

const fixTheCode = {
  id: 'fix-the-code',
  kind: 'answer',
  title: 'Work it out: the right share',
  minutes: 5,
  body: `The same made-up list of trips. Late means the bus ran more than ${LATE_AFTER} minutes behind the timetable.

${TRIPS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **Orchard** trips should the code divide by?',
      answer: R.orchard,
      unit: 'trips',
      hint: 'Count the rows whose route is Orchard.',
      explain: `${R.orchard}: ${listAnd(orchard.map((t) => t.trip))}.`,
    },
    {
      q: 'What share of the Orchard trips ran late, in percent?',
      answer: R.share,
      unit: '%',
      hint: `Two Orchard trips ran more than ${LATE_AFTER} minutes behind.`,
      explain: `${R.share}%: ${R.orchardLate} late (${orchardLate.map((t) => `${t.trip} at ${t.minutes} minutes`).join(', ')}) out of ${R.orchard}.`,
    },
    {
      q: 'Which route has the **lowest** share of late trips?',
      answer: R.lowest,
      accept: [`${R.lowest} route`, `the ${R.lowest} route`],
      hint: 'Work out the share for Summit and Canal the same way.',
      explain: `${R.lowest}: ${ofRoute(R.lowest)} late, about ${R.rates[R.lowest]}%. Orchard is ${R.share}% and Summit ${R.rates.Summit}%. ${R.atLimit[0]}, at exactly ${LATE_AFTER} minutes, is not late: "more than ${LATE_AFTER}" means ${LATE_AFTER + 1} or more.`,
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: two totals that don\'t match',
  minutes: 7,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **home visit** is a health worker's visit to a family at home; each completed visit is one row in the program's visits table. A **quarter** is three months: the third quarter is July, August and September.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, program manager at ${PROGRAM} (a made-up program of home visits to families)\n\n"The AI tool says our health workers completed **${num(T.aiTotal)}** home visits in the third quarter. Our monthly reports add up to **${num(T.total)}**. Which number goes in tomorrow's report to the board?"`,
  start: 'mismatch',
  nodes: {
    mismatch: {
      text: `Two figures for the same thing: ${num(T.aiTotal)} from the AI tool, ${num(T.total)} from the monthly reports. What do you do first?`,
      choices: [
        { label: 'Use the AI\'s figure: it worked from the raw data', explain: 'You don\'t yet know what data it used or which rows it counted. Working from raw data doesn\'t make a query right.' },
        { label: `Use ${num(T.total)}: the reports are official`, explain: 'Maybe, but you don\'t know that yet either. Reports can be wrong too. Find out why the two differ before you choose.' },
        { label: 'Ask the tool to show the query it ran, with the dates it covered', to: 'query', explain: 'The work behind the AI\'s number tells you what it counted.' },
      ],
    },
    query: {
      text: 'The tool shows its query:\n\n`SELECT COUNT(*) FROM visits WHERE status = \'completed\' AND visit_date >= \'2026-07-01\' AND visit_date < \'2026-09-01\'`\n\nThe third quarter is July, August and September. What do you notice?',
      choices: [
        { label: 'It looks technical, so it is probably right', explain: 'Looking technical says nothing about which rows it counts. Read the dates.' },
        { label: 'The status filter is wrong', explain: 'The monthly reports count completed visits too, so that condition matches the question. Look at the dates.' },
        { label: 'The dates stop before September 1: September is missing', to: 'check', explain: 'The query covers July and August only. A date range that ends a month early is a range that misses rows.' },
      ],
    },
    check: {
      text: `September's monthly report says **${T.september}**. ${num(T.aiTotal)} + ${T.september} = ${num(T.total)}, the same as the reports. What goes in the board report?`,
      choices: [
        { label: `${num(T.aiTotal)}, with a footnote: "AI-generated, may contain errors"`, to: 'disclaimer' },
        { label: `${num(T.total)}, and a line on how you checked it`, to: 'tell', explain: 'The figure that covers the whole quarter, and the check that backs it.' },
      ],
    },
    disclaimer: {
      text: `A warning label doesn't make a wrong number right: the board would read ${num(T.aiTotal)} and plan with it. You already know the right figure. Start the ticket again and use it.`,
      end: 'retry',
    },
    tell: {
      text: `${MANAGER} asks what happened. What do you tell him?`,
      choices: [
        { label: 'Nothing: the number is fixed now', explain: `The team will use the tool again next quarter. ${MANAGER} should know it can miss a month, so whoever runs it checks the dates.` },
        { label: `The tool's query stopped at August 31. With September it matches the monthly reports: ${num(T.total)}. I checked the query's dates and the totals.`, to: 'done', explain: 'What went wrong, the right figure, and how you know.' },
      ],
    },
    done: {
      text: `The board report says ${num(T.total)}, and ${MANAGER} knows why the first figure was low. **What made it work:** you didn't pick whichever number looked more official. You asked for the work, read the dates against the question, and checked the result against a figure you could trust.`,
      end: true,
    },
  },
};

const knowTheSubject = {
  ...coreStep('know-the-subject'),
  body: swapText(coreStep('know-the-subject').body, [
    ['- that "approved in March" is a condition,', '- that "cancelled in March" is a condition,'],
    ['- that "the share of North invoices" divides by North invoices.', '- that "the share of Orchard trips" divides by Orchard trips.'],
  ]),
};

const coreCards = coreStep('cards');
const cards = {
  ...coreCards,
  cards: coreCards.cards.map((c) => (c.id !== 'wa4-denominator' ? c : {
    ...c,
    back: swapText(c.back, [['the share of North invoices divides by North invoices.', 'the share of Orchard trips divides by Orchard trips.']]),
  })),
};

const buildIt = {
  id: 'build-it',
  kind: 'build',
  title: 'Build it: get a figure and the work behind it, then check both',
  minutes: 25,
  body: `Do this in **the AI tool your employer approved**, with **made-up data only**. The file below is ${TRANSIT}'s list of bus trips from this tutorial (the agency and every figure in it are made up), so you already know the right answer. If your tool can't take a file, paste the rows as text instead. Never use a real export for this: real tables hold names, card numbers, customer details and figures your team hasn't published.

1. **Download the file** below and open it in your spreadsheet, so you can see every row.
2. **Give it to the AI tool** and ask: *"What share of the Orchard route's trips ran late? Late means more than 5 minutes behind the timetable."*
3. **Ask for the work** with the follow-up you wrote in this tutorial: the formula, query or code, which rows it included, what it divided by, in plain words, and what it assumed.
4. **Read the work with the four questions.** Which data? Which rows? What does it do with them? Divided by what? Write one line for each.
5. **Check the figure yourself.** In your spreadsheet, filter the route column to Orchard: count the rows, then count those more than 5 minutes behind. Divide. You should get ${R.share}%. Did the tool?
6. **Try one change.** Ask: *"Now do the same for all three routes, and tell me which is lowest."* Read the new work the same way. (The answer is ${R.lowest}, at about ${R.rates[R.lowest]}%.)
7. **Then once with your own kind of work.** Make up a small table like one you use in your job (ten rows: invented products, places and figures, nothing about real customers or colleagues), ask one question, and check the work the same way.

Keep your notes: the question, the work, your four answers, your own figure, and whether they matched. With your note from Tutorial 1, it is evidence that you check what AI produces, and it feeds the use case you build in Tutorial 7. Reading the work is your check; before a query or a figure is used on real data or published, the person who owns that data reviews it too.

**Learn what the AI just did.** The formulas, sums, counts and shares in this tutorial are taught from the start in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com). To read and write code like the AI's Python, take [Python for AWS](https://python.aws-study-flashcards-app.com). For how data, files and databases work, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
  downloads: [{ filename: 'made-up-bus-trips.csv', label: 'made-up-bus-trips.csv', content: () => TRIPS_CSV }],
  checklist: [
    'I gave the made-up list of bus trips to the AI tool my employer approved',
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
