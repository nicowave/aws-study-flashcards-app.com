// Tutorial 4 of Working with AI: Tech Edition: the core lesson
// (../../working-with-ai/tutorials/04-read-what-the-ai-did.js) with its examples swapped for tech
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped, with every figure computed below from made-up tables (FACTS):
// - the spreadsheet: a made-up medical supply company's service desk, tickets resolved by month,
//   instead of an animal rescue's donations (check-the-formula, fix-the-formula);
// - the database query: a made-up app maker's bugs table, instead of a county's permits
//   (check-the-query, fix-the-query);
// - the code: a made-up cloud software company's support chats by product area, late when the
//   customer waited more than 30 minutes for a first reply, instead of a supplier's invoices by
//   region (check-the-code, fix-the-code, ask-for-the-work, the build-it download);
// - the ticket: a made-up data company's solutions engineers' product demos, instead of a clinic's
//   missed appointments;
// - the read steps that quote those examples (show-your-work, read-it-like-a-sentence,
//   four-questions, know-the-subject) and the one flashcard that names them (wa4-denominator),
//   by swapping only the example words; build-it points to Tutorial 7.
// The quiz is sector-neutral and stays as it is.
//
// No new outside facts: the edited read steps keep the core's sources (SUM, AVERAGE, SQL basics)
// for the very same facts. Every organization, person and figure here is made up and labelled so;
// the AI answers were written in advance for this lesson. The engineers who own the real data and
// code still review any query or code before it is used for real.
import core, { FACTS as CORE } from '../../working-with-ai/tutorials/04-read-what-the-ai-did';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`04-read-what-the-ai-did tech edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

const num = (n) => n.toLocaleString('en-US');
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// Example 1, a spreadsheet: Cindermoss Medical Supply (made up), its service desk's resolved
// tickets by month. Column A is the month, column B the tickets; the header is row 1, so January
// is row 2 and June is row 7.
const SUPPLY = 'Cindermoss Medical Supply';
const RESOLVED = [['January', 1240], ['February', 1180], ['March', 1365], ['April', 1290], ['May', 1150], ['June', 1575]];
const ticketRows = RESOLVED.map(([month, tickets], i) => ({ row: i + 2, month, tickets }));
const sumRows = (from, to) => ticketRows.filter((r) => r.row >= from && r.row <= to).reduce((n, r) => n + r.tickets, 0);
const LAST_ROW = ticketRows.at(-1).row;
const AI_LAST_ROW = LAST_ROW - 1; // the AI's range stops one row short

// Example 2, a database query: Tollerby Apps (made up), its QA team's bugs table.
const APPS = 'Tollerby Apps';
const BUGS = [
  ['B-101', 'critical', 'closed', '2026-03'],
  ['B-102', 'minor', 'closed', '2026-03'],
  ['B-103', 'critical', 'open', '2026-03'],
  ['B-104', 'critical', 'closed', '2026-02'],
  ['B-105', 'critical', 'closed', '2026-03'],
  ['B-106', 'major', 'closed', '2026-03'],
  ['B-107', 'critical', 'reopened', '2026-03'],
  ['B-108', 'critical', 'closed', '2026-04'],
  ['B-109', 'critical', 'closed', '2026-03'],
  ['B-110', 'minor', 'open', '2026-04'],
].map(([id, severity, status, month]) => ({ id, severity, status, month }));
const closedCritical = BUGS.filter((b) => b.severity === 'critical' && b.status === 'closed');
const otherMonthIds = closedCritical.filter((b) => b.month !== '2026-03');
const marchIds = closedCritical.filter((b) => b.month === '2026-03').map((b) => b.id);

// Example 3, code: Vellacott Cloud (made up), last week's support chats by product area. Late
// means the customer waited more than 30 minutes for a first reply.
const CLOUD = 'Vellacott Cloud';
const CHATS = [
  ['C-01', 'Mobile', 12], ['C-02', 'Billing', 41], ['C-03', 'Mobile', 35], ['C-04', 'Reports', 28],
  ['C-05', 'Mobile', 19], ['C-06', 'Billing', 22], ['C-07', 'Mobile', 47], ['C-08', 'Reports', 33],
  ['C-09', 'Mobile', 25], ['C-10', 'Billing', 30], ['C-11', 'Reports', 15], ['C-12', 'Billing', 44],
].map(([chat, product, minutes]) => ({ chat, product, minutes }));
const LATE_AFTER = 30;
const PRODUCTS = ['Mobile', 'Billing', 'Reports'];
const round1 = (n) => Math.round(n * 10) / 10;
const byProduct = (p) => CHATS.filter((c) => c.product === p);
const lateOf = (rows) => rows.filter((c) => c.minutes > LATE_AFTER);
const rates = Object.fromEntries(PRODUCTS.map((p) => [p, round1((lateOf(byProduct(p)).length / byProduct(p).length) * 100)]));
const mobile = byProduct('Mobile');
const mobileLate = lateOf(mobile);
const lowest = PRODUCTS.reduce((a, b) => (rates[b] < rates[a] ? b : a));
const ofProduct = (p) => `${lateOf(byProduct(p)).length} of ${byProduct(p).length}`;

// The work ticket: Dunholt Data (made up), completed product demos by month
const DATA_CO = 'Dunholt Data';
const MANAGER = 'Ysabeau';
const DEMOS = { July: 64, August: 58, September: 71 };

export const FACTS = {
  tickets: {
    rows: `B2:B${LAST_ROW}`,
    aiRows: `B2:B${AI_LAST_ROW}`,
    total: sumRows(2, LAST_ROW), // 7,800
    aiTotal: sumRows(2, AI_LAST_ROW), // 6,225
    leftOut: ticketRows.at(-1).tickets, // 1,575
    leftOutMonth: ticketRows.at(-1).month,
    missedRow: LAST_ROW,
    average: sumRows(2, LAST_ROW) / RESOLVED.length, // 1,300
    roseEveryMonth: RESOLVED.every(([, t], i) => i === 0 || t > RESOLVED[i - 1][1]),
    busiest: RESOLVED.reduce((a, b) => (b[1] > a[1] ? b : a))[0],
  },
  bugs: {
    aiCount: closedCritical.length, // 5
    count: marchIds.length, // 3
    otherMonths: otherMonthIds.length, // 2
    february: closedCritical.filter((b) => b.month === '2026-02').length, // 1
  },
  chats: {
    all: CHATS.length, // 12
    mobile: mobile.length, // 5
    mobileLate: mobileLate.length, // 2
    aiShare: Math.round((mobileLate.length / CHATS.length) * 100), // 17
    share: (mobileLate.length / mobile.length) * 100, // 40
    rates, // Mobile 40, Billing 50, Reports 33.3
    lowest, // Reports
  },
  ticket: {
    aiTotal: DEMOS.July + DEMOS.August, // 122
    total: DEMOS.July + DEMOS.August + DEMOS.September, // 193
    september: DEMOS.September,
  },
};
const K = FACTS.tickets;
const B = FACTS.bugs;
const C = FACTS.chats;
const T = FACTS.ticket;

const TICKETS_TABLE = mdTable(['Row', 'A: Month', 'B: Tickets resolved'], [
  ['1', '*Month*', '*Resolved*'],
  ...ticketRows.map((r) => [String(r.row), r.month, num(r.tickets)]),
]);
const BUGS_TABLE = mdTable(['id', 'severity', 'status', 'month'], BUGS.map((b) => [b.id, b.severity, b.status, b.month]));
const CHATS_TABLE = mdTable(['chat', 'product', 'minutes_to_reply'], CHATS.map((c) => [c.chat, c.product, String(c.minutes)]));
const CHATS_CSV = `chat,product,minutes_to_reply\n${CHATS.map((c) => `${c.chat},${c.product},${c.minutes}`).join('\n')}\n`;

const showYourWork = {
  ...coreStep('show-your-work'),
  body: swapText(coreStep('show-your-work').body, [
    ['("total donations this half-year", "how many permits we approved in March", "what share of invoices were paid late")', '("tickets resolved this half-year", "how many critical bugs we closed in March", "what share of support chats got a late first reply")'],
  ]),
};

const readItLikeASentence = {
  ...coreStep('read-it-like-a-sentence'),
  body: swapText(coreStep('read-it-like-a-sentence').body, [
    ['FROM permits\nWHERE type = \'building\' AND status = \'approved\'', 'FROM bugs\nWHERE severity = \'critical\' AND status = \'closed\''],
    ['count the rows in the permits table where the type is building **and** the status is approved.', 'count the rows in the bugs table where the severity is critical **and** the status is closed.'],
    ['north = [r for r in invoices if r["region"] == "North"]\nlate = [r for r in north if r["days_to_pay"] > 30]\nshare = len(late) / len(north) * 100', 'mobile = [c for c in chats if c["product"] == "Mobile"]\nlate = [c for c in mobile if c["minutes_to_reply"] > 30]\nshare = len(late) / len(mobile) * 100'],
    ['keep the invoices whose region is North and call them **north**', 'keep the chats whose product is Mobile and call them **mobile**'],
    ['keep the ones paid after more than 30 days', 'keep the ones where the customer waited more than 30 minutes for a first reply'],
    ['divide by the number of North invoices', 'divide by the number of Mobile chats'],
  ]),
};

const fourQuestions = {
  ...coreStep('four-questions'),
  body: swapText(coreStep('four-questions').body, [
    ['the right month, the right region, the right status?', 'the right month, the right product, the right status?'],
    ['"How many invoices" is a count; "how much was invoiced" is a sum.', '"How many tickets" is a count; "how many hours the tickets took" is a sum.'],
    ['"The share of **North** invoices paid late" divides by the number of North invoices, not by every invoice in the company.', '"The share of **Mobile** chats with a late reply" divides by the number of Mobile chats, not by every chat the team handled.'],
    ['Six months of about four or five thousand each can\'t add up to much less than twenty-four thousand.', 'Six months of about twelve or thirteen hundred tickets each can\'t add up to much less than seven thousand.'],
    [`If the tool says the average of six months is ${CORE.donations.average.toLocaleString('en-US')}, the total must be six times that.`, `If the tool says the average of six months is ${num(K.average)}, the total must be six times that.`],
  ]),
};

const askForTheWork = {
  id: 'ask-for-the-work',
  kind: 'rewrite',
  title: 'Write it: ask for the work behind a number',
  minutes: 6,
  body: `Your AI tool has just told you: *"${C.aiShare}% of the Mobile chats got a late first reply."* You want to use the figure in a report to your support director, so first you ask for the work.

${MADE_UP}`,
  target: 'en',
  source: 'Are you sure?',
  task: `Write a follow-up in the same conversation. Ask the tool to show the **formula, query or code** it used, **which rows** it included, what it **divided by**, and to **explain each part in plain words**. Also ask it to say anything it **assumed or left out** (for example, what it counted as "late").`,
  minWords: 20,
  mustUse: [
    { any: ['formula*', 'query', 'queries', 'code', 'calculat*', 'working*', 'show your work', 'show me your work', 'how you got', 'how did you get', 'how you worked', 'how you came', 'spreadsheet*', 'sql', 'python', 'script*'], label: 'the formula, query or code it used' },
    { any: ['row*', 'cell*', 'range*', 'record*', 'chats it', 'chats you', 'which chats', 'filter*'], label: 'which rows it included' },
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
  body: `**The question:** the service desk manager at ${SUPPLY} (a made-up company that supplies hospitals) asked the team's AI tool for the total tickets resolved from **January to June** and the average per month, for a report to the IT director. A **service desk** is the team employees contact when something on their computer or account doesn't work; each request is a **ticket**. This is the sheet the tool worked on:

${TICKETS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each formula against the sheet. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out rows it should include', 'Says the formula does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here are the resolved-ticket figures for January to June.' },
    { text: `For the total I used \`=SUM(${K.aiRows})\`.`, wrong: true, reason: 0, explain: `The months run from row 2 to row ${K.missedRow}. ${K.aiRows} stops at row ${K.missedRow - 1}, so ${K.leftOutMonth} (${num(K.leftOut)} tickets) is not added. The range should be ${K.rows}.` },
    { text: `\`${K.aiRows}\` covers the Resolved column from January down to June.`, wrong: true, reason: 1, explain: 'It covers January to May. The sentence describes the formula the tool should have written, not the one it did. When they disagree, the formula is what made the number.' },
    { text: `Total tickets resolved, January to June: **${num(K.aiTotal)}**.`, wrong: true, reason: 0, explain: `${num(K.aiTotal)} is what the short range adds up to. With ${K.leftOutMonth} included the total is ${num(K.total)}.` },
    { text: `Average per month: \`=AVERAGE(${K.rows})\`, which gives **${num(K.average)}** tickets.` },
    { text: `${K.busiest} was the busiest month, at ${num(K.leftOut)} tickets.` },
    { text: 'The number of tickets resolved rose every month from January to June.', wrong: true, reason: 2, explain: 'It fell in February, April and May. A smooth story about the trend is easy to believe and easy to check: read down the column.' },
  ],
  success: `One quick check would have caught it without reading a single formula: the tool's own average, ${num(K.average)} tickets a month, times six months is ${num(K.average * RESOLVED.length)}, not ${num(K.aiTotal)}. When two of the tool's figures can't both be right, look at the work.`,
};

const fixTheFormula = {
  id: 'fix-the-formula',
  kind: 'answer',
  title: 'Work it out: the right total',
  minutes: 4,
  body: `The same made-up sheet:

${TICKETS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'What range should the total use?',
      answer: K.rows,
      accept: [`=SUM(${K.rows})`, `SUM(${K.rows})`, 'B2 to B7', 'B2 through B7', 'B2-B7'],
      hint: 'January is in row 2. Which row is June in?',
      explain: `${K.rows}: from January in row 2 to ${K.leftOutMonth} in row ${K.missedRow}.`,
    },
    {
      q: 'How many tickets were resolved in total, January to June?',
      answer: K.total,
      unit: 'tickets',
      hint: 'Add all six months, or add June to the AI\'s total.',
      explain: `${num(K.total)}: the AI's ${num(K.aiTotal)} plus ${K.leftOutMonth}'s ${num(K.leftOut)}. It also matches the average: ${num(K.average)} × 6 = ${num(K.total)}.`,
    },
    {
      q: 'By how many tickets was the AI\'s total too low?',
      answer: K.leftOut,
      unit: 'tickets',
      explain: `${num(K.leftOut)}: all of ${K.leftOutMonth}, the month the range left out. That is the busiest month, missing from a report to the IT director about how the half-year went.`,
    },
  ],
};

const checkTheQuery = {
  id: 'check-the-query',
  kind: 'spot',
  title: 'Check the AI: a database query',
  minutes: 7,
  body: `**The question:** a QA tester at ${APPS} (a made-up app maker) asked the AI tool: *"How many **critical** bugs did we **close** in **March 2026**?"* A **bug** is a fault in the software; **critical** is the most serious level, and a bug is **closed** once it is fixed and the fix is checked. The tool can query the bugs table. Here it is (only ten rows, so you can check by eye):

${BUGS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read the query against the question. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Leaves out a condition the question needs', 'Says the query does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'I ran this query on the `bugs` table:' },
    { text: '`SELECT COUNT(*)`' },
    { text: '`FROM bugs`' },
    { text: '`WHERE severity = \'critical\' AND status = \'closed\';`', wrong: true, reason: 0, explain: 'The question asks about March 2026, and there is no condition on the month. Closed critical bugs from February and April are counted too. The WHERE part needs `AND month = \'2026-03\'`.' },
    { text: 'This counts the critical bugs closed in March.', wrong: true, reason: 1, explain: 'It counts the closed critical bugs from every month in the table. The sentence says what the question asked, not what the query does.' },
    { text: `Result: **${B.aiCount}** critical bugs were closed in March.`, wrong: true, reason: 0, explain: `${B.aiCount} includes ${B.otherMonths} bugs from other months (${otherMonthIds[0].id} in February, ${otherMonthIds[1].id} in April). March alone has ${B.count}.` },
    { text: `In February, ${B.february} critical bug was closed.` },
    { text: 'Critical bugs are usually closed within two days of being reported.', wrong: true, reason: 2, explain: 'The table has no dates of report or fix, so nothing in it says how long a fix takes. A claim the data can\'t support doesn\'t belong next to the figures.' },
  ],
  success: 'A missing condition never causes an error message. The query runs, the number looks reasonable, and it answers a bigger question than the one you asked. That is why you read the WHERE part against every word of the question: critical, closed, March.',
};

const fixTheQuery = {
  id: 'fix-the-query',
  kind: 'answer',
  title: 'Work it out: the right count',
  minutes: 4,
  body: `The same made-up bugs table:

${BUGS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **critical** bugs were **closed** in **March 2026**?',
      answer: B.count,
      unit: 'bugs',
      hint: 'Three conditions: severity critical, status closed, month 2026-03.',
      explain: `${B.count}: ${marchIds.join(', ').replace(/, ([^,]*)$/, ' and $1')}. B-103 is still open and B-107 was reopened.`,
    },
    {
      q: 'How many of the AI\'s bugs came from other months?',
      answer: B.otherMonths,
      unit: 'bugs',
      explain: `${B.otherMonths}: ${otherMonthIds[0].id} (February) and ${otherMonthIds[1].id} (April). ${B.count} + ${B.otherMonths} = ${B.aiCount}, the AI's figure.`,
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
  body: `**The question:** the support team lead at ${CLOUD} (a made-up cloud software company) asked the AI tool: *"What share of last week's support chats about our **Mobile** app got a late first reply?"* Late means the customer waited more than ${LATE_AFTER} minutes for the first reply. The tool wrote and ran a few lines of Python on this list of chats, from the company's three product areas:

${CHATS_TABLE}

${MADE_UP}`,
  task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each line of code in plain words. **Four lines are wrong.** Mark them and choose why each one is wrong.',
  reasons: ['Divides by the wrong total', 'Says the code does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
  lines: [
    { text: 'Here is the code I ran on your list of chats:' },
    { text: '`mobile = [c for c in chats if c["product"] == "Mobile"]`' },
    { text: `\`late = [c for c in mobile if c["minutes_to_reply"] > ${LATE_AFTER}]\`` },
    { text: '`share = len(late) / len(chats) * 100`', wrong: true, reason: 0, explain: `It divides the late Mobile chats (${C.mobileLate}) by every chat in the list (${C.all}). The share of Mobile chats needs the number of Mobile chats underneath: \`len(mobile)\`, which is ${C.mobile}.` },
    { text: 'It divides the late Mobile chats by the number of Mobile chats.', wrong: true, reason: 1, explain: 'That is what it should do, but line 4 divides by `len(chats)`, all the chats. When the explanation and the code disagree, the code made the number.' },
    { text: `Result: **${C.aiShare}%** of the Mobile chats got a late first reply.`, wrong: true, reason: 0, explain: `${C.mobileLate} ÷ ${C.all} is about ${C.aiShare}%. The right figure is ${C.mobileLate} ÷ ${C.mobile} = ${C.share}%.` },
    { text: 'That is the lowest late-reply rate of the three product areas.', wrong: true, reason: 2, explain: `With the right denominator, Mobile is ${C.share}%. Reports is about ${C.rates.Reports}% (${ofProduct('Reports')}) and Billing ${C.rates.Billing}% (${ofProduct('Billing')}), so Reports is the lowest. The wrong total made Mobile look best.` },
  ],
  success: 'The code was almost right: two lines out of three were fine, and the mistake was one word, `chats` where `mobile` belonged. That is typical. You don\'t need to write Python to catch it, only to ask the fourth question: divided by what?',
};

const fixTheCode = {
  id: 'fix-the-code',
  kind: 'answer',
  title: 'Work it out: the right share',
  minutes: 5,
  body: `The same made-up list of chats. Late means the customer waited more than ${LATE_AFTER} minutes for a first reply.

${CHATS_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'How many **Mobile** chats should the code divide by?',
      answer: C.mobile,
      unit: 'chats',
      hint: 'Count the rows whose product is Mobile.',
      explain: `${C.mobile}: ${mobile.map((c) => c.chat).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`,
    },
    {
      q: 'What share of the Mobile chats got a late first reply, in percent?',
      answer: C.share,
      unit: '%',
      hint: 'Two Mobile chats waited more than 30 minutes.',
      explain: `${C.share}%: ${C.mobileLate} late (${mobileLate.map((c) => `${c.chat} at ${c.minutes} minutes`).join(', ')}) out of ${C.mobile}.`,
    },
    {
      q: 'Which product area has the **lowest** share of late replies?',
      answer: C.lowest,
      accept: [`${C.lowest} area`, `the ${C.lowest} area`, `${C.lowest} product area`],
      hint: 'Work out the share for Billing and Reports the same way.',
      explain: `${C.lowest}: ${ofProduct(C.lowest)} late, about ${C.rates[C.lowest]}%. Mobile is ${C.share}% and Billing ${C.rates.Billing}%. C-10, at exactly 30 minutes, is not late: "more than 30" means 31 or more.`,
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: two totals that don\'t match',
  minutes: 7,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **solutions engineer** is the technical person on a sales team; a **demo** is a session where they show the product to a possible customer.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, solutions engineering manager at ${DATA_CO} (a made-up data software company)\n\n"The AI tool says our team completed **${T.aiTotal}** product demos in the third quarter. Our monthly reports add up to **${T.total}**. Which number goes in tomorrow's report to the leadership team?"`,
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
      text: 'The tool shows its query:\n\n`SELECT COUNT(*) FROM demos WHERE status = \'completed\' AND demo_date >= \'2026-07-01\' AND demo_date < \'2026-09-01\'`\n\nThe third quarter is July, August and September. What do you notice?',
      choices: [
        { label: 'It looks technical, so it is probably right', explain: 'Looking technical says nothing about which rows it counts. Read the dates.' },
        { label: 'The status filter is wrong', explain: 'The monthly reports count completed demos too, so that condition matches the question. Look at the dates.' },
        { label: 'The dates stop before September 1: September is missing', to: 'check', explain: 'The query covers July and August only. A date range that ends a month early is a range that misses rows.' },
      ],
    },
    check: {
      text: `September's monthly report says **${T.september}**. ${T.aiTotal} + ${T.september} = ${T.total}, the same as the reports. What goes in the leadership report?`,
      choices: [
        { label: `${T.aiTotal}, with a footnote: "AI-generated, may contain errors"`, to: 'disclaimer' },
        { label: `${T.total}, and a line on how you checked it`, to: 'tell', explain: 'The figure that covers the whole quarter, and the check that backs it.' },
      ],
    },
    disclaimer: {
      text: `A warning label doesn't make a wrong number right: the leadership team would read ${T.aiTotal} and plan with it. You already know the right figure. Start the ticket again and use it.`,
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
      text: `The leadership report says ${T.total}, and ${MANAGER} knows why the first figure was low. **What made it work:** you didn't pick whichever number looked more official. You asked for the work, read the dates against the question, and checked the result against a figure you could trust.`,
      end: true,
    },
  },
};

const knowTheSubject = {
  ...coreStep('know-the-subject'),
  body: swapText(coreStep('know-the-subject').body, [
    ['- that "the share of North invoices" divides by North invoices.', '- that "the share of Mobile chats" divides by Mobile chats.'],
  ]),
};

const coreCards = coreStep('cards');
const cards = {
  ...coreCards,
  cards: coreCards.cards.map((c) => (c.id !== 'wa4-denominator' ? c : {
    ...c,
    back: swapText(c.back, [['the share of North invoices divides by North invoices.', 'the share of Mobile chats divides by Mobile chats.']]),
  })),
};

const buildIt = {
  id: 'build-it',
  kind: 'build',
  title: 'Build it: get a figure and the work behind it, then check both',
  minutes: 25,
  body: `Do this in **the AI tool your employer approved**, with **made-up data only**. The file below is ${CLOUD}'s list of support chats from this tutorial (the company and every figure in it are made up), so you already know the right answer. If your tool can't take a file, paste the rows as text instead. Never use a real export of tickets, chats or logs for this: they hold customer details.

1. **Download the file** below and open it in your spreadsheet, so you can see every row.
2. **Give it to the AI tool** and ask: *"What share of the Mobile chats got a late first reply? Late means the customer waited more than 30 minutes."*
3. **Ask for the work** with the follow-up you wrote in this tutorial: the formula, query or code, which rows it included, what it divided by, in plain words, and what it assumed.
4. **Read the work with the four questions.** Which data? Which rows? What does it do with them? Divided by what? Write one line for each.
5. **Check the figure yourself.** In your spreadsheet, filter the product column to Mobile: count the rows, then count those with more than 30 minutes. Divide. You should get ${C.share}%. Did the tool?
6. **Try one change.** Ask: *"Now do the same for all three product areas, and tell me which is lowest."* Read the new work the same way. (The answer is ${C.lowest}, at about ${C.rates[C.lowest]}%.)
7. **Then once with your own kind of work.** Make up a small table like one you use in your job (ten rows: invented tickets, products and figures, nothing about real customers or colleagues), ask one question, and check the work the same way.

Keep your notes: the question, the work, your four answers, your own figure, and whether they matched. With your note from Tutorial 1, it is evidence that you check what AI produces, and it feeds the use case you build in Tutorial 7. Reading the work is your check; before a query or code is used on real data or in real systems, the engineers who own them review it too.

**Learn what the AI just did.** The formulas, sums, counts and shares in this tutorial are taught from the start in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com). To read and write code like the AI's Python, take [Python for AWS](https://python.aws-study-flashcards-app.com). For how data, files and databases work, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
  downloads: [{ filename: 'made-up-support-chats.csv', label: 'made-up-support-chats.csv', content: () => CHATS_CSV }],
  checklist: [
    'I gave the made-up list of support chats to the AI tool my employer approved',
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
