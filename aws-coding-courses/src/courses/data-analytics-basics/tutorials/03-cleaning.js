// Tutorial 3: cleaning. The four problems planted in sales.csv (data.js): a duplicate
// row, a blank region, a typo, a date written another way. What to delete (only the
// duplicate), what to fix, what to flag, and a change log; then a check of an AI's
// cleanup report that deleted a real order and merged two different ones.
//
// Facts read on 2026-12-09 (cited in the steps' sources):
// - Google Docs Editors Help, "Split text, remove duplicates, or trim whitespace": select
//   the range, Data ► Data cleanup ► Remove duplicates, choose the columns and whether
//   the data has headers; "Cells with identical values but different letter cases,
//   formatting, or formulas are considered to be duplicates"; Data ► Data cleanup ►
//   Trim whitespace removes leading, trailing or excessive spaces.
// - Google Docs Editors Help, "Search and use find and replace": Edit ► Find and replace;
//   "Match entire cell contents"; Replace all.
// - Microsoft Support, "Filter for unique values or remove duplicate values": Data tab ►
//   Remove Duplicates (Data Tools group); "the first occurrence of the value in the list
//   is kept"; "Because you are permanently deleting data, it's a good idea to copy the
//   original range of cells or table to another worksheet or workbook before removing
//   duplicate values"; a message says how many duplicates were removed.
// - Microsoft Support, "Find or replace text and numbers on a worksheet": Ctrl+H, or
//   Home ► Editing ► Find & Select ► Replace; Replace All.
import { SALES_CSV, parseCsv, SAMPLE_DOWNLOADS } from '../data';

const READ = '2026-12-09';
const SRC = {
  sheetsCleanup: { title: 'Google Docs Editors Help: Split text, remove duplicates, or trim whitespace', url: 'https://support.google.com/docs/answer/6325535?hl=en', checked: READ },
  sheetsReplace: { title: 'Google Docs Editors Help: Search and use find and replace', url: 'https://support.google.com/docs/answer/62754?hl=en', checked: READ },
  excelDuplicates: { title: 'Microsoft Support: Filter for unique values or remove duplicate values', url: 'https://support.microsoft.com/en-us/excel/get-started/filter-for-unique-values-or-remove-duplicate-values', checked: READ },
  excelReplace: { title: 'Microsoft Support: Find or replace text and numbers on a worksheet', url: 'https://support.microsoft.com/en-us/excel/get-started/find-or-replace-text-and-numbers-on-a-worksheet', checked: READ },
};

// Every figure the lesson quotes, computed from the file so the text can't drift from it
const SALES = parseCsv(SALES_CSV);
const REGIONS = ['North', 'South', 'Online'];
const seen = new Set();
const duplicateRows = SALES.filter((r) => {
  const key = JSON.stringify(r);
  if (seen.has(key)) return true;
  seen.add(key);
  return false;
});
export const FACTS = {
  rows: SALES.length,
  duplicates: duplicateRows.length,
  duplicateRevenue: duplicateRows.reduce((sum, r) => sum + Number(r.revenue), 0),
  badRegions: SALES.filter((r) => !REGIONS.includes(r.region)).length,
  oddDates: SALES.filter((r) => !/^\d{4}-\d{2}-\d{2}$/.test(r.order_date)).length,
  ordersAfter: new Set(SALES.map((r) => r.order_id)).size,
};

const row = (id) => SALES.find((r) => r.order_id === id);
const asLine = (r) => `| ${['order_id', 'order_date', 'region', 'product', 'units', 'unit_price', 'revenue'].map((c) => r[c] || ' ').join(' | ')} |`;
const PROBLEM_ROWS = [
  '| order_id | order_date | region | product | units | unit_price | revenue |',
  '|---|---|---|---|---|---|---|',
  asLine(row('1017')),
  asLine(row('1029')),
  asLine(row('1041')),
  asLine(row('1052')),
  asLine(row('1052')),
].join('\n');

const cleaning = {
  slug: 'cleaning',
  number: 3,
  title: 'Cleaning: duplicates, blanks, dates and typos',
  situation: 'Before Thursday you want one total for revenue you can stand behind. sales.csv has a few problems in it, like most real exports. Clean too little and the numbers are wrong; clean too much and you quietly delete real sales. This tutorial is about cleaning exactly enough, and writing down what you changed.',
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['duplicates', 'blanks', 'consistent dates', 'typos in labels', 'a change log', 'checking an AI cleanup'],
  aws: [],
  overview: 'Find the four problems in sales.csv, decide for each one whether to delete, fix or flag it, keep the raw data untouched, and check an AI\'s cleanup report.',
  steps: [
    {
      id: 'four-problems',
      kind: 'read',
      title: 'Four problems, three ways to handle them',
      minutes: 7,
      body: `\`sales.csv\` has ${FACTS.rows} rows. A careful look finds these:

${PROBLEM_ROWS}

| Problem | Rows | What it does to the numbers |
|---|---|---|
| **A duplicate**: order 1052 appears twice, every value the same | 1052 | Counts one sale twice: revenue is $${FACTS.duplicateRevenue} too high |
| **A blank**: order 1017 has no region | 1017 | Its revenue belongs to no region, so the regions don't add up to the total |
| **A typo**: "Nroth" | 1041 | A spreadsheet treats "Nroth" as a fourth region, so North is $36 short |
| **A different date format**: 03/15/2026 | 1029 | Where dates are written day first, it is read as text (there is no month 15), and drops out of March |

Each problem gets one of three treatments:

- **Delete** only what is certainly not real. The second copy of order 1052 is the same order twice, so one copy goes.
- **Fix** what you can fix for sure. "Nroth" can only be North, and 03/15/2026 can only be the 15th of March, since there is no month 15. Write them the way the rest of the file does: North, and 2026-03-15. (Order 1029 also sits between orders from the 21st and the 24th of March, which is odd. That's worth a note in the log, not a change: you can't know the 15th is wrong.)
- **Flag** what you can't fix for sure. Order 1017 is a real sale of $92. Don't delete it and don't guess a region. Find out from whoever owns the data, or mark it "Unknown" and say so in your summary.

**Two habits make cleaning safe:**

1. **Never clean the raw data.** Work on a copy. If a step goes wrong, you start again from the original.
2. **Keep a change log**: one line per change, with the order, the column, the value before, the value after, and why. When someone asks "why is your total different from Finance's?", the log answers in a minute.`,
    },
    {
      id: 'count-it',
      kind: 'answer',
      title: 'Count what the cleanup should change',
      minutes: 5,
      body: `Use the table above, and the rule: delete only what is certainly not real.`,
      questions: [
        {
          q: 'How many rows should the cleanup **delete**?',
          answer: FACTS.duplicates,
          hint: 'Only rows that are certainly not real sales. A blank region is still a real sale.',
          explain: 'Just one: the second copy of order 1052. Order 1017 stays (flagged), and the typo and the date are fixed in place.',
        },
        {
          q: 'How many orders are left after a correct cleanup?',
          answer: FACTS.ordersAfter,
          unit: 'orders',
          hint: `The file has ${FACTS.rows} rows. Take away the deleted ones.`,
          explain: `${FACTS.rows} rows minus the one duplicate: ${FACTS.ordersAfter} orders, each with its own order_id.`,
        },
        {
          q: 'How many rows have a region that a summary by region can\'t use as written?',
          answer: FACTS.badRegions,
          hint: 'Look for regions that aren\'t exactly North, South or Online.',
          explain: 'Two: the blank in 1017 and "Nroth" in 1041. One gets fixed, one gets flagged.',
        },
        {
          q: 'While the duplicate is still in, total revenue is too high by how many dollars?',
          answer: FACTS.duplicateRevenue,
          unit: 'dollars',
          hint: 'It\'s the revenue of the order that appears twice.',
          explain: `$${FACTS.duplicateRevenue}: order 1052's revenue, counted a second time.`,
        },
      ],
    },
    {
      id: 'right-fix',
      kind: 'quiz',
      title: 'Check: the right treatment for each problem',
      minutes: 5,
      questions: [
        {
          q: 'Two rows have the same order_id and every value the same. What do you do?',
          options: ['Keep both: they are both in the file', 'Delete one copy, keep the other, and log it', 'Delete both', 'Add their revenue together'],
          answer: 1,
          explain: 'It is one order exported twice. Keep one copy. Excel\'s Remove Duplicates keeps the first one it finds.',
        },
        {
          q: 'Two **different** order_ids, same region, same day, same product and units. Are they duplicates?',
          options: ['Yes: delete one', 'Not necessarily: two customers can buy the same thing on the same day. Ask before deleting.', 'Yes, if the revenue is the same', 'Merge them into one row'],
          answer: 1,
          explain: 'Different order numbers mean the system recorded two orders. Look alike is not the same as the same. Check with whoever owns the data before you remove anything.',
        },
        {
          q: 'An order has a blank region. What is the safest treatment?',
          options: ['Delete the row', 'Guess the most common region', 'Keep it, find out the region or mark it Unknown, and say so in the summary', 'Leave it and don\'t mention it'],
          answer: 2,
          explain: 'It is a real sale. Deleting it lowers revenue; guessing puts it in the wrong region. Flag it and be open about it.',
        },
        {
          q: 'Google Sheets\' Remove duplicates treats "North" and "north" as…',
          options: ['Different values', 'Duplicates', 'An error', 'Blanks'],
          answer: 1,
          explain: 'Google\'s help says cells with identical values but different letter cases are considered duplicates. Good to know before you trust its count.',
        },
        {
          q: 'Why clean a copy instead of the raw tab?',
          options: ['Copies are faster', 'Removing duplicates deletes data for good, so the original lets you check or start again', 'Spreadsheets require it', 'It isn\'t needed'],
          answer: 1,
          explain: 'Microsoft\'s help says the same: because you are permanently deleting data, copy the original first.',
        },
      ],
      sources: [SRC.sheetsCleanup, SRC.excelDuplicates],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: its cleanup report',
      minutes: 8,
      task: `A colleague uploaded \`sales.csv\` to an AI tool and asked it to "clean this file". It sent back a cleaned file and this report. **Three lines are wrong.** Mark them and choose why. The problem rows are below; orders 1005 and 1006 are:

${[
  '| order_id | order_date | region | product | units | unit_price | revenue |',
  '|---|---|---|---|---|---|---|',
  asLine(row('1005')),
  asLine(row('1006')),
].join('\n')}`,
      reasons: ['Deletes a real order', 'Joins orders that are different', 'Says something the numbers contradict'],
      lines: [
        { text: 'I kept your original data untouched and did the cleanup on a copy.' },
        { text: 'I removed one exact duplicate: order 1052 appeared twice with every value the same.' },
        { text: 'I deleted order 1017 because its region was blank.', wrong: true, reason: 0, explain: 'Order 1017 is a real $92 sale. A blank region is a reason to ask or to flag "Unknown", not to delete.' },
        { text: 'I changed the region of order 1041 from "Nroth" to "North".' },
        { text: 'I rewrote order 1029\'s date, 03/15/2026, as 2026-03-15, like the other dates.' },
        { text: 'Orders 1005 and 1006 are both North sales three days apart, so I merged them into one order.', wrong: true, reason: 1, explain: 'They have different order numbers, different products (pens and ink) and different dates. Two real orders became one, and one of them disappeared from the count.' },
        { text: 'Total revenue is the same as before cleaning, so nothing real was lost.', wrong: true, reason: 2, explain: `Removing the duplicate must lower total revenue by $${FACTS.duplicateRevenue}; that is the point of removing it. And deleting order 1017 lowered it by $92 more. Unchanged totals would mean the duplicate was never removed. Always compare the totals before and after, and explain the difference.` },
      ],
      success: 'An AI cleanup can be tidy and still wrong. The quick test: compare the row count and total revenue before and after, and make sure every difference is explained by a line in the change log.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da3-three', front: 'Three ways to handle a data problem', back: 'Delete (only what is certainly not real), fix (only what you can fix for sure), flag (everything else).', tags: ['cleaning'], difficulty: 'easy' },
        { id: 'da3-dup', front: 'An exact duplicate row', back: 'The same record twice. Keep one copy, delete the other, and log it.', tags: ['duplicates'], difficulty: 'easy' },
        { id: 'da3-lookalike', front: 'Two rows that look alike but have different IDs', back: 'Not duplicates until someone who owns the data says so.', tags: ['duplicates'], difficulty: 'medium' },
        { id: 'da3-blank', front: 'A real row with a blank field', back: 'Keep it. Find the value or mark it Unknown, and say so in the summary.', tags: ['blanks'], difficulty: 'medium' },
        { id: 'da3-typo', front: '"Nroth" in a region column', back: 'Fix it to North (it can only be North), and log the change.', tags: ['typos'], difficulty: 'easy' },
        { id: 'da3-dates', front: 'One date written 03/15/2026, the rest 2026-03-15', back: 'Rewrite it like the others, after checking it can only mean one day.', tags: ['dates'], difficulty: 'easy' },
        { id: 'da3-raw', front: 'Why clean a copy', back: 'Removing duplicates deletes data for good. The untouched raw tab lets you check and start again.', tags: ['habits'], difficulty: 'easy' },
        { id: 'da3-log', front: 'A change log line', back: 'Order, column, value before, value after, why.', tags: ['habits'], difficulty: 'easy' },
        { id: 'da3-ai', front: 'Quick test of any cleanup (yours or an AI\'s)', back: 'Compare row count and total before and after; every difference must match a line in the change log.', tags: ['check the AI'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: a clean tab and a change log',
      minutes: 25,
      body: `Open your *Sample Co. analysis* spreadsheet. The **raw** tab stays exactly as it is.

**1. Make the copy.** Add a tab named **clean**. On the raw tab, select every cell with data, copy, and paste into cell A1 of **clean**. Before you change anything, note two numbers for the log: the number of orders, ${FACTS.rows} (the last row is row ${FACTS.rows + 1}, because row 1 is the header), and the total revenue: in an empty cell, type \`=SUM(G2:G${FACTS.rows + 1})\`, since revenue is column G.

**2. Remove the duplicate** on the clean tab.
- **Google Sheets:** select the data, then **Data ► Data cleanup ► Remove duplicates**. Say the data has a header row, keep every column selected, and click **Remove duplicates**.
- **Excel:** select the data, then on the **Data** tab, in the **Data Tools** group, choose **Remove Duplicates**. Keep every column selected and click **OK**.

The message should say **one** duplicate was removed. If it says more, undo and look at what it found.

**3. Fix the typo.** Replace "Nroth" with "North".
- **Google Sheets:** **Edit ► Find and replace**, tick **Match entire cell contents**, then **Replace all**.
- **Excel:** **Ctrl+H** (or **Home ► Editing ► Find & Select ► Replace**), then **Replace All**.

If the dialog lets you choose where to search, choose this sheet only. Afterwards, look at the raw tab: order 1041 should still say "Nroth" there.

**4. Fix the date.** In order 1029's row, type the date as **2026-03-15**. Your spreadsheet may show every date in its own style (Excel set up for the US shows 3/15/2026): that's fine, as long as the cell is a real date like the others. If you aren't sure, give the column a date format, as in Tutorial 2, and check that 1029 changes along with the rest.

**5. Flag the blank.** In order 1017's region, type **Unknown**.

**6. Write the change log.** Add a tab named **changes** with the columns *Order, Column, Before, After, Why*. Write one line for each of the four changes. Under it, write the row count and total revenue before and after, and check that the difference in revenue is exactly the duplicate's $${FACTS.duplicateRevenue}.

**Optional, with your own AI tool:** give it the made-up \`sales.csv\` and ask it to clean the file and report what it changed. Check its report the way you did in the Check the AI step: did it delete a real order, merge two, or claim the total didn't change?`,
      checklist: [
        'The raw tab is unchanged',
        `The clean tab has ${FACTS.ordersAfter} orders: one duplicate removed`,
        '"Nroth" is now North on the clean tab (and still Nroth on the raw tab)',
        'Order 1029\'s date is a real date, 15 March 2026, like the others',
        'Order 1017 is still there, with its region marked Unknown',
        'The changes tab logs all four changes, with totals before and after',
      ],
      downloads: SAMPLE_DOWNLOADS.slice(0, 1),
      sources: [SRC.sheetsCleanup, SRC.excelDuplicates, SRC.sheetsReplace, SRC.excelReplace],
    },
  ],
};

export default cleaning;
