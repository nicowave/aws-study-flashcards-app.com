// Tutorial 4: read what the AI did. When an AI tool works out a number, the number is
// only a claim: the spreadsheet formula, the database query or the code behind it is
// the evidence. Ask for it, read it like a sentence with four questions (which data,
// which rows, what it does, divided by what), and check it against the figures you can
// work out yourself. Practice: a quiz, a request for the work (rewrite), three
// check-the-AI steps over formula, query and code lines (a range that misses a row, a
// WHERE that drops a filter, a division by the wrong total), each followed by an answer
// step that recomputes the right figure from a small made-up table, a work ticket where
// two totals disagree, and flashcards. Why you need to know the subject the AI works
// in, with links to the courses that teach it. Build it: give your approved tool a
// made-up invoice list (a download), ask for a figure and the work behind it, and check
// both.
//
// Facts read on 2026-12-10 (cited in each step's sources):
// - Microsoft Support, SUM function: "The SUM function adds values. You can add
//   individual values, cell references or ranges or a mix of all three."; =SUM(A2:A10)
//   "Adds the values in cells A2:10" (as the page prints it). A row outside the range
//   is not added: the lesson's own reading of a first:last range.
// - Microsoft Support, AVERAGE function: "Returns the average (arithmetic mean) of the
//   arguments."; empty cells and text in a range "are ignored; however, cells with the
//   value zero are included."
// - Microsoft Support, Access SQL: basic concepts, vocabulary, and syntax: SELECT "Lists
//   the fields that contain data of interest."; FROM "Lists the tables that contain the
//   fields listed in the SELECT clause."; WHERE "Specifies field criteria that must be
//   met by each record to be included in the results."
// COUNT(*) counting rows is the lesson's own plain-words reading: the Access page uses
// COUNT in examples but doesn't define it, so no source is cited for it.
// Not reachable from this session on the day: genai.owasp.org, www.postgresql.org and
// docs.python.org, so nothing here relies on them. The plain-words reading of the
// Python lines (a list of the rows that pass a test, len() counts the items) is the
// lesson's own explanation and cites no page. Re-read the three pages above when
// editing this tutorial.
//
// Every organization, person and figure in the examples is made up and labelled so. The
// AI answers were written in advance for this lesson; no live AI runs on the site.
// Every figure the text quotes is computed below from the made-up tables (FACTS).

const READ = '2026-12-10';
const SRC = {
  sum: { title: 'Microsoft Support: SUM function', url: 'https://support.microsoft.com/en-us/office/sum-function-043e1c7d-7726-4e80-8f32-07b23e057f89', checked: READ },
  average: { title: 'Microsoft Support: AVERAGE function', url: 'https://support.microsoft.com/en-us/office/average-function-047bac88-d466-426c-a32b-8f33eb960cf6', checked: READ },
  sql: { title: 'Microsoft Support: Access SQL: basic concepts, vocabulary, and syntax', url: 'https://support.microsoft.com/en-us/office/access-sql-basic-concepts-vocabulary-and-syntax-444d0303-cde1-424e-9a74-e8dc3e460671', checked: READ },
};

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const usd = (n) => `$${n.toLocaleString('en-US')}`;
const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// Example 1, a spreadsheet: Bramblewick Animal Rescue (made up), donations by month.
// Column A is the month, column B the donations; the header is row 1, so January is
// row 2 and June is row 7.
const DONATIONS = [['January', 4180], ['February', 3960], ['March', 5240], ['April', 4410], ['May', 3870], ['June', 6060]];
const donationRows = DONATIONS.map(([month, amount], i) => ({ row: i + 2, month, amount }));
const sumRows = (from, to) => donationRows.filter((r) => r.row >= from && r.row <= to).reduce((n, r) => n + r.amount, 0);
const LAST_ROW = donationRows.at(-1).row;
const AI_LAST_ROW = LAST_ROW - 1; // the AI's range stops one row short

// Example 2, a database query: the Quellbrook County permit office (made up).
const PERMITS = [
  ['P-101', 'building', 'approved', '2026-03'],
  ['P-102', 'electrical', 'approved', '2026-03'],
  ['P-103', 'building', 'pending', '2026-03'],
  ['P-104', 'building', 'approved', '2026-02'],
  ['P-105', 'building', 'approved', '2026-03'],
  ['P-106', 'plumbing', 'approved', '2026-03'],
  ['P-107', 'building', 'rejected', '2026-03'],
  ['P-108', 'building', 'approved', '2026-04'],
  ['P-109', 'building', 'approved', '2026-03'],
  ['P-110', 'electrical', 'pending', '2026-04'],
].map(([id, type, status, month]) => ({ id, type, status, month }));
const approvedBuilding = PERMITS.filter((p) => p.type === 'building' && p.status === 'approved');

// Example 3, code: the accounts payable team at Thistlegate Supply (made up). Late
// means paid more than 30 days after the invoice arrived.
const INVOICES = [
  ['INV-01', 'North', 12], ['INV-02', 'South', 41], ['INV-03', 'North', 35], ['INV-04', 'East', 28],
  ['INV-05', 'North', 19], ['INV-06', 'South', 22], ['INV-07', 'North', 47], ['INV-08', 'East', 33],
  ['INV-09', 'North', 25], ['INV-10', 'South', 30], ['INV-11', 'East', 15], ['INV-12', 'South', 44],
].map(([invoice, region, days]) => ({ invoice, region, days }));
const LATE_AFTER = 30;
const REGIONS = ['North', 'South', 'East'];
const lateShare = (region) => {
  const rows = INVOICES.filter((r) => r.region === region);
  return (rows.filter((r) => r.days > LATE_AFTER).length / rows.length) * 100;
};
const round1 = (n) => Math.round(n * 10) / 10;

// The work ticket: Mirelock Family Clinics (made up), missed appointments by month
const MISSED = { July: 151, August: 161, September: 156 };

const north = INVOICES.filter((r) => r.region === 'North');
const northLate = north.filter((r) => r.days > LATE_AFTER);
const rates = Object.fromEntries(REGIONS.map((r) => [r, round1(lateShare(r))]));

export const FACTS = {
  donations: {
    rows: `B2:B${LAST_ROW}`,
    aiRows: `B2:B${AI_LAST_ROW}`,
    total: sumRows(2, LAST_ROW),
    aiTotal: sumRows(2, AI_LAST_ROW),
    leftOut: donationRows.at(-1).amount,
    leftOutMonth: donationRows.at(-1).month,
    missedRow: LAST_ROW,
    average: sumRows(2, LAST_ROW) / DONATIONS.length,
    roseEveryMonth: DONATIONS.every(([, a], i) => i === 0 || a > DONATIONS[i - 1][1]),
  },
  permits: {
    aiCount: approvedBuilding.length,
    count: approvedBuilding.filter((p) => p.month === '2026-03').length,
    otherMonths: approvedBuilding.filter((p) => p.month !== '2026-03').length,
    february: approvedBuilding.filter((p) => p.month === '2026-02').length,
  },
  invoices: {
    all: INVOICES.length,
    north: north.length,
    northLate: northLate.length,
    aiShare: Math.round((northLate.length / INVOICES.length) * 100),
    share: (northLate.length / north.length) * 100,
    rates,
    lowest: REGIONS.reduce((a, b) => (rates[b] < rates[a] ? b : a)),
  },
  ticket: {
    aiTotal: MISSED.July + MISSED.August,
    total: MISSED.July + MISSED.August + MISSED.September,
    september: MISSED.September,
  },
};
const D = FACTS.donations;
const P = FACTS.permits;
const I = FACTS.invoices;
const T = FACTS.ticket;

const DONATIONS_TABLE = mdTable(['Row', 'A: Month', 'B: Donations ($)'], [
  ['1', '*Month*', '*Donations*'],
  ...donationRows.map((r) => [String(r.row), r.month, r.amount.toLocaleString('en-US')]),
]);
const PERMITS_TABLE = mdTable(['id', 'type', 'status', 'month'], PERMITS.map((p) => [p.id, p.type, p.status, p.month]));
const INVOICES_TABLE = mdTable(['invoice', 'region', 'days_to_pay'], INVOICES.map((r) => [r.invoice, r.region, String(r.days)]));
const INVOICES_CSV = `invoice,region,days_to_pay\n${INVOICES.map((r) => `${r.invoice},${r.region},${r.days}`).join('\n')}\n`;

const readWhatTheAiDid = {
  slug: 'read-what-the-ai-did',
  number: 4,
  title: 'Read what the AI did: the formula, the query, the code',
  situation: 'Your AI tool hands you a total for this month\'s report. It looks right. Before your name goes on it, you open the work behind it and read it.',
  level: 'Beginner',
  hours: 2,
  free: false,
  skills: ['asking for the work', 'reading a spreadsheet formula', 'reading a database query', 'reading a few lines of code', 'recomputing a figure'],
  aws: [],
  overview: 'An AI tool\'s number is a claim; the formula, query or code behind it is the evidence. Ask for the work, read it in plain words with four questions, catch a range that misses a row, a filter that went missing and a division by the wrong total, and work out the right figure yourself.',
  steps: [
    {
      id: 'show-your-work',
      kind: 'read',
      title: 'The number is the claim, the work is the evidence',
      minutes: 5,
      body: `When you ask an AI tool for a figure ("total donations this half-year", "how many permits we approved in March", "what share of invoices were paid late"), the answer arrives as one confident number. You learned in Tutorial 1 that a confident answer can still be wrong. With numbers there is a better check than asking again: **look at how the number was made.**

A tool that works with your data usually produces the number in one of three ways:

- **A spreadsheet formula**: an instruction in a cell that calculates a value from other cells, such as \`=SUM(B2:B7)\`.
- **A database query**: a request, written in a language called **SQL**, that picks rows out of a table and counts or adds them.
- **Code**: a few lines in a programming language, often **Python**, that do the same work step by step.

The formula, query or code is the **work**. The number is only what the work produced. If the work reads the wrong rows, leaves out a condition or divides by the wrong total, the number is wrong, however neat it looks.

**So ask for the work.** When a tool gives you a figure, ask it to show the formula, query or code it used, which rows or cells it included, and what it divided by. If it can't show you how the number was made, treat the number as unchecked.

**Then read the work, not only the explanation.** The tool will often add a sentence such as "this adds up all six months". That sentence is predicted text too, and it can describe something the formula doesn't do. When the explanation and the formula disagree, **the formula is what produced the number.**

You don't need to write formulas, queries or code for this. You need to **read** them, the way you read a sentence, and ask whether they do what the question asked. The next two steps show how.`,
    },
    {
      id: 'read-it-like-a-sentence',
      kind: 'read',
      title: 'Read a formula, a query and a few lines of code in plain words',
      minutes: 8,
      body: `Each kind of work can be read aloud as a sentence. Here is one of each.

**A spreadsheet formula.** A **cell** is one box, named by its column letter and row number: B2 is column B, row 2. A **range** is a block of cells written first:last, so \`B2:B7\` means B2, B3, B4, B5, B6 and B7.

\`\`\`Formula
=SUM(B2:B7)
\`\`\`
*Read it as:* add the values in cells B2 to B7. A row outside the range is not added. \`=AVERAGE(B2:B7)\` gives the average (the mean) of the numbers in the range; empty cells and text are skipped, but zeros count.

**A database query.** A database keeps data in **tables** of rows and columns. A query names what to show (**SELECT**), the table it comes from (**FROM**), and the conditions a row must meet to be included (**WHERE**). Rows that don't meet them are left out.

\`\`\`SQL
SELECT COUNT(*)
FROM permits
WHERE type = 'building' AND status = 'approved'
\`\`\`
*Read it as:* count the rows in the permits table where the type is building **and** the status is approved. \`COUNT(*)\` counts rows. Every condition the question needs must be in the WHERE part; a condition that isn't there is not applied.

**A few lines of code.** Code runs one line at a time, and each line usually stores a result under a name.

\`\`\`Python
north = [r for r in invoices if r["region"] == "North"]
late = [r for r in north if r["days_to_pay"] > 30]
share = len(late) / len(north) * 100
\`\`\`
*Read it as:* line 1, keep the invoices whose region is North and call them **north**. Line 2, from those, keep the ones paid after more than 30 days and call them **late**. Line 3, count the late ones (\`len\` counts the items in a list), divide by the number of North invoices, and multiply by 100 to get a percentage.

Notice what you checked in each one: **which data**, **which rows**, **what it does with them** and, for a share, **what it divides by**. Those are the four questions in the next step.`,
      sources: [SRC.sum, SRC.average, SRC.sql],
    },
    {
      id: 'four-questions',
      kind: 'read',
      title: 'Four questions for any formula, query or code',
      minutes: 6,
      body: `Put these four questions to any work the AI shows you. Each one catches a common mistake.

1. **Which data?** Is it the right sheet, table or file, and the right column? A formula pointing at last year's tab, or at "amount requested" instead of "amount paid", gives a tidy wrong answer.
2. **Which rows?** Does the range cover every row it should, and no extra ones? Does the WHERE part or the "if" test include **every** condition in the question: the right month, the right region, the right status? A missing condition doesn't cause an error. It quietly lets in rows that don't belong.
3. **What does it do with them?** Add, count, average, find the largest? "How many invoices" is a count; "how much was invoiced" is a sum. Those are easy to swap.
4. **Divided by what?** For a share, a rate or an average, what is underneath the line? "The share of **North** invoices paid late" divides by the number of North invoices, not by every invoice in the company. The number underneath is called the **denominator**, and it decides what the figure means.

**Then do a quick check you don't need the AI for:**
- **Count the rows** yourself in a small table, or filter the column and look at the count your spreadsheet shows.
- **Rough it out.** Six months of about four or five thousand each can't add up to much less than twenty-four thousand.
- **Compare figures with each other.** If the tool says the average of six months is ${D.average.toLocaleString('en-US')}, the total must be six times that.
- **Recompute one figure by hand**, or with your own formula, on the same data.

If the work passes the four questions and your quick check agrees, you can use the number and say how you checked it. If you can't read the work at all, don't send the number: ask someone who can, or get the figure a way you can check.`,
      sources: [SRC.sum, SRC.average, SRC.sql],
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'The AI gives you a total and a sentence: "I added all twelve months." Its formula is `=SUM(C2:C12)`, and the months are in rows 2 to 13. Which do you trust?',
          options: [
            'The sentence: the tool knows what it meant to do',
            'The formula: it is what produced the number, and it stops at row 12, so one month is missing',
            'Both: they say the same thing',
            'Neither: ask the tool again until it gives a different total',
          ],
          answer: 1,
          explain: 'The explanation is predicted text; the formula is what ran. C2:C12 is eleven cells, so one month (row 13) is left out.',
        },
        {
          q: 'Your question: "How many **refund** requests did we close in **May**?" The query says `WHERE type = \'refund\' AND status = \'closed\'`. What is wrong?',
          options: [
            'Nothing: both conditions are there',
            'It should use OR instead of AND',
            'It counts columns instead of rows',
            'There is no condition for May, so closed refunds from every month are counted',
          ],
          answer: 3,
          explain: 'Every condition in the question must be in the WHERE part. Without the month, the count includes refunds closed in any month.',
        },
        {
          q: 'What is the **denominator** of "the share of the training budget spent on travel"?',
          options: [
            'The whole training budget',
            'The amount spent on travel',
            'The whole company budget',
            'The number of trips taken',
          ],
          answer: 0,
          explain: 'A share is a part divided by its whole. The part is travel spending; the whole, underneath the line, is the training budget.',
        },
        {
          q: 'Which question is a **count**, not a sum?',
          options: [
            'How much did we spend on printing in March?',
            'What was the total value of new pledges this quarter?',
            'How many volunteers signed up in June?',
            'How much overtime pay went out last month?',
          ],
          answer: 2,
          explain: '"How many" counts rows (people, invoices, requests). "How much" adds up an amount. A tool that sums where it should count, or the other way round, gives a confident wrong figure.',
        },
        {
          q: 'The AI\'s work is in a language you can\'t read at all. The figure is going into a report for your director. What do you do?',
          options: [
            'Send it: the tool is good at this language',
            'Send it with a note that the AI produced it',
            'Ask the tool whether its code is correct',
            'Get it checked by someone who can read it, or work out the figure a way you can check',
          ],
          answer: 3,
          explain: 'A note doesn\'t make a figure right, and the tool\'s "yes, it is correct" is just more predicted text. If nobody on the team can read the work, the figure is unchecked.',
        },
      ],
    },
    {
      id: 'ask-for-the-work',
      kind: 'rewrite',
      title: 'Write it: ask for the work behind a number',
      minutes: 6,
      body: `Your AI tool has just told you: *"${I.aiShare}% of the North region's invoices were paid late."* You want to use the figure in a report, so first you ask for the work.

${MADE_UP}`,
      target: 'en',
      source: 'Are you sure?',
      task: `Write a follow-up in the same conversation. Ask the tool to show the **formula, query or code** it used, **which rows** it included, what it **divided by**, and to **explain each part in plain words**. Also ask it to say anything it **assumed or left out** (for example, what it counted as "late").`,
      minWords: 20,
      mustUse: [
        { any: ['formula*', 'query', 'queries', 'code', 'calculat*', 'working*', 'show your work', 'show me your work', 'how you got', 'how did you get', 'how you worked', 'how you came', 'spreadsheet*', 'sql', 'python', 'script*'], label: 'the formula, query or code it used' },
        { any: ['row*', 'cell*', 'range*', 'record*', 'invoices it', 'invoices you', 'which invoices', 'filter*'], label: 'which rows it included' },
        { any: ['divid*', 'denominator', 'out of', 'underneath', 'what total', 'which total', 'total you used', 'total did you use', 'percentage of what', 'share of what'], label: 'what it divided by' },
        { any: ['plain*', 'explain*', 'step by step', 'line by line', 'in words', 'simple words', 'each part', 'each line', 'each step', 'walk me through', 'talk me through', 'describe*'], label: 'an explanation in plain words' },
        { any: ['assum*', 'left out', 'leave out', 'exclud*', 'skipp*', 'ignor*', 'counted as', 'count as', 'treat*', 'mean by late', 'meant by late', 'definition', 'defin*'], label: 'what it assumed or left out' },
      ],
      avoid: [
        { any: ['are you sure', 'is that right', 'is that correct', 'double check your answer', 'double-check your answer'], why: 'Asking the tool whether it is sure gets a calm yes. Ask for the work itself, so you can read it.' },
      ],
      model: 'Before I use this figure, show me the formula or code you used and exactly which rows you included. Tell me what you divided by to get the percentage, and explain each part in plain words. Also tell me anything you assumed or left out, such as what you counted as late.',
    },
    {
      id: 'check-the-formula',
      kind: 'spot',
      title: 'Check the AI: a spreadsheet formula',
      minutes: 7,
      body: `**The question:** Bramblewick Animal Rescue's fundraising lead asked the team's AI tool for the total donations from **January to June** and the average per month. This is the sheet the tool worked on:

${DONATIONS_TABLE}

${MADE_UP}`,
      task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each formula against the sheet. **Four lines are wrong.** Mark them and choose why each one is wrong.',
      reasons: ['Leaves out rows it should include', 'Says the formula does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
      lines: [
        { text: 'Here are the donation figures for January to June.' },
        { text: `For the total I used \`=SUM(${D.aiRows})\`.`, wrong: true, reason: 0, explain: `The months run from row 2 to row ${D.missedRow}. ${D.aiRows} stops at row ${D.missedRow - 1}, so ${D.leftOutMonth} (${usd(D.leftOut)}) is not added. The range should be ${D.rows}.` },
        { text: `\`${D.aiRows}\` covers the Donations column from January down to June.`, wrong: true, reason: 1, explain: `It covers January to May. The sentence describes the formula the tool should have written, not the one it did. When they disagree, the formula is what made the number.` },
        { text: `Total, January to June: **${usd(D.aiTotal)}**.`, wrong: true, reason: 0, explain: `${usd(D.aiTotal)} is what the short range adds up to. With ${D.leftOutMonth} included the total is ${usd(D.total)}.` },
        { text: `Average per month: \`=AVERAGE(${D.rows})\`, which gives **${usd(D.average)}**.` },
        { text: `${D.leftOutMonth} was the strongest month, at ${usd(D.leftOut)}.` },
        { text: 'Donations rose every month from January to June.', wrong: true, reason: 2, explain: 'They fell in February and again in May. A smooth story about the trend is easy to believe and easy to check: read down the column.' },
      ],
      success: `One quick check would have caught it without reading a single formula: the tool's own average, ${usd(D.average)} a month, times six months is ${usd(D.average * DONATIONS.length)}, not ${usd(D.aiTotal)}. When two of the tool's figures can't both be right, look at the work.`,
    },
    {
      id: 'fix-the-formula',
      kind: 'answer',
      title: 'Work it out: the right total',
      minutes: 4,
      body: `The same made-up sheet:

${DONATIONS_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'What range should the total use?',
          answer: D.rows,
          accept: [`=SUM(${D.rows})`, `SUM(${D.rows})`, 'B2 to B7', 'B2 through B7', 'B2-B7'],
          hint: 'January is in row 2. Which row is June in?',
          explain: `${D.rows}: from January in row 2 to ${D.leftOutMonth} in row ${D.missedRow}.`,
        },
        {
          q: 'What are the total donations, January to June, in dollars?',
          answer: D.total,
          unit: 'dollars',
          hint: 'Add all six months, or add June to the AI\'s total.',
          explain: `${usd(D.total)}: the AI's ${usd(D.aiTotal)} plus ${D.leftOutMonth}'s ${usd(D.leftOut)}. It also matches the average: ${usd(D.average)} × 6 = ${usd(D.total)}.`,
        },
        {
          q: 'By how many dollars was the AI\'s total too low?',
          answer: D.leftOut,
          unit: 'dollars',
          explain: `${usd(D.leftOut)}: all of ${D.leftOutMonth}, the month the range left out. That is the strongest month, missing from a report about how the half-year went.`,
        },
      ],
    },
    {
      id: 'check-the-query',
      kind: 'spot',
      title: 'Check the AI: a database query',
      minutes: 7,
      body: `**The question:** a team lead at the Quellbrook County permit office asked the AI tool: *"How many **building** permits did we **approve** in **March 2026**?"* The tool can query the permits table. Here it is (only ten rows, so you can check by eye):

${PERMITS_TABLE}

${MADE_UP}`,
      task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read the query against the question. **Four lines are wrong.** Mark them and choose why each one is wrong.',
      reasons: ['Leaves out a condition the question needs', 'Says the query does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
      lines: [
        { text: 'I ran this query on the `permits` table:' },
        { text: '`SELECT COUNT(*)`' },
        { text: '`FROM permits`' },
        { text: '`WHERE type = \'building\' AND status = \'approved\';`', wrong: true, reason: 0, explain: 'The question asks about March 2026, and there is no condition on the month. Approved building permits from February and April are counted too. The WHERE part needs `AND month = \'2026-03\'`.' },
        { text: 'This counts the building permits approved in March.', wrong: true, reason: 1, explain: 'It counts the approved building permits from every month in the table. The sentence says what the question asked, not what the query does.' },
        { text: `Result: **${P.aiCount}** building permits were approved in March.`, wrong: true, reason: 0, explain: `${P.aiCount} includes ${P.otherMonths} permits from other months (P-104 in February, P-108 in April). March alone has ${P.count}.` },
        { text: `In February, ${P.february} building permit was approved.` },
        { text: 'Building permits are usually approved within ten working days.', wrong: true, reason: 2, explain: 'The table has no dates of application or approval, so nothing in it says how long approvals take. A claim the data can\'t support doesn\'t belong next to the figures.' },
      ],
      success: 'A missing condition never causes an error message. The query runs, the number looks reasonable, and it answers a bigger question than the one you asked. That is why you read the WHERE part against every word of the question: building, approved, March.',
    },
    {
      id: 'fix-the-query',
      kind: 'answer',
      title: 'Work it out: the right count',
      minutes: 4,
      body: `The same made-up permits table:

${PERMITS_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'How many **building** permits were **approved** in **March 2026**?',
          answer: P.count,
          unit: 'permits',
          hint: 'Three conditions: type building, status approved, month 2026-03.',
          explain: `${P.count}: P-101, P-105 and P-109. P-103 is pending and P-107 was rejected.`,
        },
        {
          q: 'How many of the AI\'s permits came from other months?',
          answer: P.otherMonths,
          unit: 'permits',
          explain: `${P.otherMonths}: P-104 (February) and P-108 (April). ${P.count} + ${P.otherMonths} = ${P.aiCount}, the AI's figure.`,
        },
        {
          q: 'Which **column** does the missing condition need to test?',
          answer: 'month',
          accept: ['month column', 'the month column', 'months'],
          explain: 'The month column: `AND month = \'2026-03\'` keeps only the March rows.',
        },
      ],
    },
    {
      id: 'check-the-code',
      kind: 'spot',
      title: 'Check the AI: a few lines of code',
      minutes: 8,
      body: `**The question:** the accounts payable lead at Thistlegate Supply asked the AI tool: *"What share of the **North** region's invoices did we pay late?"* Late means paid more than ${LATE_AFTER} days after the invoice arrived. The tool wrote and ran a few lines of Python on this list:

${INVOICES_TABLE}

${MADE_UP}`,
      task: 'Here is the tool\'s answer, **written in advance for this lesson**. Read each line of code in plain words. **Four lines are wrong.** Mark them and choose why each one is wrong.',
      reasons: ['Divides by the wrong total', 'Says the code does something it doesn\'t', 'Adds a claim the data doesn\'t back up'],
      lines: [
        { text: 'Here is the code I ran on your invoice list:' },
        { text: '`north = [r for r in invoices if r["region"] == "North"]`' },
        { text: `\`late = [r for r in north if r["days_to_pay"] > ${LATE_AFTER}]\`` },
        { text: '`share = len(late) / len(invoices) * 100`', wrong: true, reason: 0, explain: `It divides the late North invoices (${I.northLate}) by every invoice in the list (${I.all}). The share of North invoices needs the number of North invoices underneath: \`len(north)\`, which is ${I.north}.` },
        { text: 'It divides the late North invoices by the number of North invoices.', wrong: true, reason: 1, explain: 'That is what it should do, but line 4 divides by `len(invoices)`, all the invoices. When the explanation and the code disagree, the code made the number.' },
        { text: `Result: **${I.aiShare}%** of the North region's invoices were paid late.`, wrong: true, reason: 0, explain: `${I.northLate} ÷ ${I.all} is about ${I.aiShare}%. The right figure is ${I.northLate} ÷ ${I.north} = ${I.share}%.` },
        { text: 'That is the lowest late-payment rate of any region.', wrong: true, reason: 2, explain: `With the right denominator, North is ${I.share}%. East is about ${I.rates.East}% (1 of 3) and South ${I.rates.South}% (2 of 4), so East is the lowest. The wrong total made North look best.` },
      ],
      success: `The code was almost right: two lines out of three were fine, and the mistake was one word, \`invoices\` where \`north\` belonged. That is typical. You don't need to write Python to catch it, only to ask the fourth question: divided by what?`,
    },
    {
      id: 'fix-the-code',
      kind: 'answer',
      title: 'Work it out: the right share',
      minutes: 5,
      body: `The same made-up invoice list. Late means more than ${LATE_AFTER} days.

${INVOICES_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'How many **North** invoices should the code divide by?',
          answer: I.north,
          unit: 'invoices',
          hint: 'Count the rows whose region is North.',
          explain: `${I.north}: INV-01, INV-03, INV-05, INV-07 and INV-09.`,
        },
        {
          q: 'What share of the North invoices were paid late, in percent?',
          answer: I.share,
          unit: '%',
          hint: 'Two North invoices took more than 30 days.',
          explain: `${I.share}%: ${I.northLate} late (INV-03 at 35 days, INV-07 at 47) out of ${I.north}.`,
        },
        {
          q: 'Which region has the **lowest** share of late invoices?',
          answer: I.lowest,
          accept: [`${I.lowest} region`],
          hint: 'Work out the share for South and East the same way.',
          explain: `${I.lowest}: 1 late out of 3, about ${I.rates.East}%. North is ${I.share}% and South ${I.rates.South}%. INV-10, at exactly 30 days, is not late: "more than 30" means 31 or more.`,
        },
      ],
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: two totals that don\'t match',
      minutes: 7,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: `**From:** Teodora, operations manager at Mirelock Family Clinics (a made-up company)\n\n"The AI tool says we had **${T.aiTotal}** missed appointments in the third quarter. Our monthly reports add up to **${T.total}**. Which number goes in tomorrow's board report?"`,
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
          text: 'The tool shows its query:\n\n`SELECT COUNT(*) FROM appointments WHERE status = \'no-show\' AND visit_date >= \'2026-07-01\' AND visit_date < \'2026-09-01\'`\n\nThe third quarter is July, August and September. What do you notice?',
          choices: [
            { label: 'It looks technical, so it is probably right', explain: 'Looking technical says nothing about which rows it counts. Read the dates.' },
            { label: 'The status filter is wrong', explain: 'The monthly reports count no-shows too, so that condition matches the question. Look at the dates.' },
            { label: 'The dates stop before September 1: September is missing', to: 'check', explain: 'The query covers July and August only. A date range that ends a month early is a range that misses rows.' },
          ],
        },
        check: {
          text: `September's monthly report says **${T.september}**. ${T.aiTotal} + ${T.september} = ${T.total}, the same as the reports. What goes in the board report?`,
          choices: [
            { label: `${T.aiTotal}, with a footnote: "AI-generated, may contain errors"`, to: 'disclaimer' },
            { label: `${T.total}, and a line on how you checked it`, to: 'tell', explain: 'The figure that covers the whole quarter, and the check that backs it.' },
          ],
        },
        disclaimer: {
          text: `A warning label doesn't make a wrong number right: the board would read ${T.aiTotal} and plan with it. You already know the right figure. Start the ticket again and use it.`,
          end: 'retry',
        },
        tell: {
          text: 'Teodora asks what happened. What do you tell her?',
          choices: [
            { label: 'Nothing: the number is fixed now', explain: 'The team will use the tool again next quarter. Teodora should know it can miss a month, so whoever runs it checks the dates.' },
            { label: `The tool's query stopped at August 31. With September it matches the monthly reports: ${T.total}. I checked the query's dates and the totals.`, to: 'done', explain: 'What went wrong, the right figure, and how you know.' },
          ],
        },
        done: {
          text: `The board report says ${T.total}, and Teodora knows why the first figure was low. **What made it work:** you didn't pick whichever number looked more official. You asked for the work, read the dates against the question, and checked the result against a figure you could trust.`,
          end: true,
        },
      },
    },
    {
      id: 'know-the-subject',
      kind: 'read',
      title: 'Why you need to know the subject the AI works in',
      minutes: 5,
      body: `In every example in this tutorial, the AI wrote work that looked fluent and ran without an error. What caught the mistakes was not knowing more about AI. It was knowing the **subject**:

- that a half-year has six months, so a range of five rows is short;
- that "approved in March" is a condition, and a condition that isn't in the query isn't applied;
- that "the share of North invoices" divides by North invoices.

The tool is fast at writing formulas, queries and code. Whether it wrote **the right one for your question** is a judgement about the work itself, and that judgement is yours. The more of the subject you know, the more mistakes you catch, and the more useful the tool becomes, because you can hand it bigger tasks and still check them.

Three things are worth learning, a little at a time:

1. **Your data.** What each column means, how it is kept, what counts as "late", "active" or "closed" where you work. The tool can't know your definitions unless you give them.
2. **The methods.** Sums and counts, averages and medians, shares and their denominators, filters. These are the same whatever tool does the arithmetic.
3. **Enough of the language to read it.** Spreadsheet formulas, a little SQL, a few lines of code. Reading comes long before writing.

This doesn't make you a programmer, and it doesn't replace the colleagues who are. It makes you someone who can tell when an AI's number is right, explain how you know, and ask a sharper question when it isn't. That is what your manager is hoping for when they let the team use AI with numbers.

The courses below teach each of these from the start, with practice in your browser:

- [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com): asking a clear question of data, cleaning it, summaries, shares and honest charts.
- [Python for AWS](https://python.aws-study-flashcards-app.com): reading and writing Python, line by line.
- [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com): files, data and databases, and the IT around the tools you use.`,
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'wa4-claim', front: 'An AI tool gives you a figure. What is the evidence for it?', back: 'The work behind it: the formula, query or code it used. The number is only what that work produced.', tags: ['checking'], difficulty: 'easy' },
        { id: 'wa4-explain', front: 'The explanation and the formula disagree. Which made the number?', back: 'The formula (or query, or code). The explanation is predicted text and can describe something the work doesn\'t do.', tags: ['checking'], difficulty: 'easy' },
        { id: 'wa4-range', front: 'Range', back: 'A block of cells written first:last. B2:B7 means B2, B3, B4, B5, B6 and B7. A row outside it is not included.', tags: ['spreadsheets'], difficulty: 'easy' },
        { id: 'wa4-where', front: 'WHERE (in a query)', back: 'The conditions a row must meet to be included. A condition the question needs but the WHERE part lacks is simply not applied.', tags: ['queries'], difficulty: 'medium' },
        { id: 'wa4-count', front: 'Count or sum?', back: '"How many" counts rows. "How much" adds up an amount.', tags: ['methods'], difficulty: 'easy' },
        { id: 'wa4-denominator', front: 'Denominator', back: 'The number underneath the line in a share, rate or average. It decides what the figure means: the share of North invoices divides by North invoices.', tags: ['methods'], difficulty: 'medium' },
        { id: 'wa4-four', front: 'The four questions for any formula, query or code', back: 'Which data? Which rows? What does it do with them? Divided by what?', tags: ['checking'], difficulty: 'easy' },
        { id: 'wa4-quick', front: 'Quick checks that don\'t need the AI', back: 'Count the rows yourself, rough out the total, compare the tool\'s figures with each other, recompute one figure.', tags: ['checking'], difficulty: 'medium' },
        { id: 'wa4-cant-read', front: 'You can\'t read the AI\'s work at all. Can the figure go out?', back: 'Not yet. Ask someone who can read it, or get the figure a way you can check.', tags: ['checking'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: get a figure and the work behind it, then check both',
      minutes: 25,
      body: `Do this in **the AI tool your employer approved**, with **made-up data only**. The file below is the Thistlegate Supply invoice list from this tutorial (the company and every figure in it are made up), so you already know the right answer. If your tool can't take a file, paste the rows as text instead.

1. **Download the file** below and open it in your spreadsheet, so you can see every row.
2. **Give it to the AI tool** and ask: *"What share of the North region's invoices were paid late? Late means more than 30 days."*
3. **Ask for the work** with the follow-up you wrote in this tutorial: the formula, query or code, which rows it included, what it divided by, in plain words, and what it assumed.
4. **Read the work with the four questions.** Which data? Which rows? What does it do with them? Divided by what? Write one line for each.
5. **Check the figure yourself.** In your spreadsheet, filter the region column to North: count the rows, then count those with more than 30 days. Divide. You should get ${I.share}%. Did the tool?
6. **Try one change.** Ask: *"Now do the same for all regions, and tell me which is lowest."* Read the new work the same way. (The answer is ${I.lowest}, at about ${I.rates.East}%.)
7. **Then once with your own kind of work.** Make up a small table like one you use in your job (ten rows, invented names and figures, nothing real), ask one question, and check the work the same way.

Keep your notes: the question, the work, your four answers, your own figure, and whether they matched. With your note from Tutorial 1, it is evidence that you check what AI produces, and it feeds the use case you build in Tutorial 6.

**Learn what the AI just did.** The formulas, sums, counts and shares in this tutorial are taught from the start in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com). To read and write code like the AI's Python, take [Python for AWS](https://python.aws-study-flashcards-app.com). For how data, files and databases work, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
      downloads: [{ filename: 'made-up-invoices.csv', label: 'made-up-invoices.csv', content: () => INVOICES_CSV }],
      checklist: [
        'I gave the made-up invoice list to the AI tool my employer approved',
        'I asked for the formula, query or code behind its figure',
        'I answered the four questions about its work',
        'I worked out the share myself and compared it with the tool\'s',
        'I tried the same check on a small made-up table from my own kind of work',
      ],
    },
  ],
};

export default readWhatTheAiDid;
