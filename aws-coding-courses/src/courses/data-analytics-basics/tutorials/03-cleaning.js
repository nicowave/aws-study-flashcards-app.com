// Tutorial 3: cleaning. The problems planted in disbursements.csv (data.js): a duplicate
// row, a blank country, Côte d'Ivoire spelled three ways, a date written another way and
// an amount typed in thousands. What to delete (only the duplicate), what to fix, what to
// flag, and a change log; then a check of an AI's cleanup report that deleted a real
// payment, merged two different ones, left the unit slip and claimed nothing changed.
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
import { DISBURSEMENTS_CSV, parseCsv, cleanDisbursements, usd, SAMPLE_DOWNLOADS, MADE_UP } from '../data';

const READ = '2026-12-09';
const SRC = {
  sheetsCleanup: { title: 'Google Docs Editors Help: Split text, remove duplicates, or trim whitespace', url: 'https://support.google.com/docs/answer/6325535?hl=en', checked: READ },
  sheetsReplace: { title: 'Google Docs Editors Help: Search and use find and replace', url: 'https://support.google.com/docs/answer/62754?hl=en', checked: READ },
  excelDuplicates: { title: 'Microsoft Support: Filter for unique values or remove duplicate values', url: 'https://support.microsoft.com/en-us/excel/get-started/filter-for-unique-values-or-remove-duplicate-values', checked: READ },
  excelReplace: { title: 'Microsoft Support: Find or replace text and numbers on a worksheet', url: 'https://support.microsoft.com/en-us/excel/get-started/find-or-replace-text-and-numbers-on-a-worksheet', checked: READ },
};

// Every figure the lesson quotes, computed from the file so the text can't drift from it
const RAW = parseCsv(DISBURSEMENTS_CSV);
const COUNTRIES = ['Peru', 'Kenya', "Côte d'Ivoire"];
const seen = new Set();
const duplicateRows = RAW.filter((r) => {
  const key = JSON.stringify(r);
  if (seen.has(key)) return true;
  seen.add(key);
  return false;
});
const total = (rows) => rows.reduce((sum, r) => sum + Number(r.amount_usd), 0);
const row = (id) => RAW.find((r) => r.disbursement_id === id);
export const FACTS = {
  rows: RAW.length,
  duplicates: duplicateRows.length,
  duplicateAmount: total(duplicateRows),
  badCountries: RAW.filter((r) => !COUNTRIES.includes(r.country)).length,
  spellings: new Set(RAW.filter((r) => r.iso3 === 'CIV').map((r) => r.country)).size,
  oddDates: RAW.filter((r) => !/^\d{4}-\d{2}-\d{2}$/.test(r.date)).length,
  unitRows: RAW.filter((r) => Number(r.amount_usd) < 1000).length,
  unitTyped: Number(row('D1023').amount_usd),
  unitShortfall: Number(row('D1023').amount_usd) * 1000 - Number(row('D1023').amount_usd),
  blankAmount: Number(row('D1017').amount_usd),
  paymentsAfter: new Set(RAW.map((r) => r.disbursement_id)).size,
  totalBefore: total(RAW),
  totalAfter: cleanDisbursements().reduce((sum, r) => sum + r.amount_usd, 0),
};

const COLS = ['disbursement_id', 'date', 'country', 'iso3', 'sector', 'amount_usd'];
const asLine = (r) => `| ${COLS.map((c) => r[c] || ' ').join(' | ')} |`;
const table = (...ids) => [`| ${COLS.join(' | ')} |`, `|${COLS.map(() => '---').join('|')}|`, ...ids.map((id) => asLine(row(id)))].join('\n');
const PROBLEM_ROWS = [
  table('D1017', 'D1029', 'D1036', 'D1049', 'D1023', 'D1052'),
  asLine(row('D1052')),
].join('\n');

const cleaning = {
  slug: 'cleaning',
  number: 3,
  title: 'Cleaning: duplicates, blanks, country names, dates and units',
  situation: 'Before Thursday\'s review you want one total you can stand behind. disbursements.csv has a few problems in it, like most real exports and most country lists: a country spelled three ways, a date written another way, an amount typed in thousands. Clean too little and the numbers are wrong; clean too much and you quietly delete real payments. This tutorial is about cleaning exactly enough, and writing down what you changed.',
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['duplicates', 'blanks', 'one name per country code', 'consistent dates', 'units', 'a change log', 'checking an AI cleanup'],
  aws: [],
  overview: 'Find the problems in disbursements.csv, decide for each one whether to delete, fix or flag it, keep the raw data untouched, and check an AI\'s cleanup report.',
  steps: [
    {
      id: 'four-problems',
      kind: 'read',
      title: 'Five problems, four ways to handle them',
      minutes: 8,
      body: `\`disbursements.csv\` has ${FACTS.rows} rows. A careful look finds these:

${PROBLEM_ROWS}

${MADE_UP}

| Problem | Rows | What it does to the numbers |
|---|---|---|
| **A duplicate**: D1052 appears twice, every value the same | D1052 | Counts one payment twice: the total is ${usd(FACTS.duplicateAmount)} too high |
| **A blank**: D1017 has no country and no code | D1017 | Its ${usd(FACTS.blankAmount)} belongs to no country, so the countries don't add up to the total |
| **One country, ${FACTS.spellings} spellings**: "Côte d'Ivoire", "Cote d'Ivoire" and "Ivory Coast" | D1036, D1049 | A spreadsheet treats each spelling as a separate country, so Côte d'Ivoire comes up short |
| **A different date format**: 03/15/2026 | D1029 | Where dates are written day first, it is read as text (there is no month 15), and drops out of March |
| **A different unit**: 270, in a column of whole dollars | D1023 | Typed in thousands: the payment was $270,000, so the total is ${usd(FACTS.unitShortfall)} short |

Each problem gets one of three treatments:

- **Delete** only what is certainly not real. The second copy of D1052 is the same payment twice, so one copy goes.
- **Fix** what you can fix for sure. All three spellings carry the same code, CIV, so they are one country: write the name the way most rows do, *Côte d'Ivoire*. That is why codes matter: a name can be spelled many ways, a code one way. And 03/15/2026 can only be the 15th of March, since there is no month 15: write it 2026-03-15, like the rest. (D1029 sits between payments dated the 21st and the 24th, so the 15th is out of order. Exports are not always sorted by date, so that alone is no reason to change it: note it in the log, and change only what you are sure of.)
- **Fix after a check** what is almost certainly a slip. A $270 project payment, among payments of tens or hundreds of thousands, is almost surely 270 thousand. Confirm with the finance team before you change it (in this course, take it as confirmed: $270,000), then fix it and log who confirmed it.
- **Flag** what you can't fix for sure. D1017 is a real payment of ${usd(FACTS.blankAmount)}. Don't delete it and don't guess a country. Find out from whoever owns the data, or mark it "Unknown" and say so in your summary.

**Two habits make cleaning safe:**

1. **Never clean the raw data.** Work on a copy. If a step goes wrong, you start again from the original.
2. **Keep a change log**: one line per change, with the reference, the column, the value before, the value after, and why. When someone asks "why is your total different from Finance's?", the log answers in a minute.`,
    },
    {
      id: 'count-it',
      kind: 'answer',
      title: 'Count what the cleanup should change',
      minutes: 6,
      body: 'Use the table above, and the rule: delete only what is certainly not real.',
      questions: [
        {
          q: 'How many rows should the cleanup **delete**?',
          answer: FACTS.duplicates,
          hint: 'Only rows that are certainly not real payments. A blank country is still a real payment.',
          explain: 'Just one: the second copy of D1052. D1017 stays (flagged), and the spellings, the date and the unit are fixed in place.',
        },
        {
          q: 'How many payments are left after a correct cleanup?',
          answer: FACTS.paymentsAfter,
          unit: 'payments',
          hint: `The file has ${FACTS.rows} rows. Take away the deleted ones.`,
          explain: `${FACTS.rows} rows minus the one duplicate: ${FACTS.paymentsAfter} payments, each with its own reference.`,
        },
        {
          q: 'How many rows have a country name that a summary by country can\'t use as written?',
          answer: FACTS.badCountries,
          hint: 'Look for names that aren\'t exactly Peru, Kenya or Côte d\'Ivoire, blanks included.',
          explain: `${FACTS.badCountries}: the blank in D1017, "Cote d'Ivoire" in D1036 and "Ivory Coast" in D1049. Two get fixed from their code, one gets flagged.`,
        },
        {
          q: 'While the duplicate is still in, the total is too high by how many dollars?',
          answer: FACTS.duplicateAmount,
          unit: 'dollars',
          hint: 'It\'s the amount of the payment that appears twice.',
          explain: `${usd(FACTS.duplicateAmount)}: D1052's amount, counted a second time.`,
        },
        {
          q: 'While D1023 still says 270, the total is too low by how many dollars?',
          answer: FACTS.unitShortfall,
          unit: 'dollars',
          hint: 'The payment was $270,000. Take away the $270 the file counts.',
          explain: `$270,000 − $270 = ${usd(FACTS.unitShortfall)}. One slip in the unit moves the total far more than the duplicate does.`,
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
          q: 'Two rows have the same reference and every value the same. What do you do?',
          options: ['Keep both: they are both in the file', 'Delete one copy, keep the other, and log it', 'Delete both', 'Add their amounts together'],
          answer: 1,
          explain: 'It is one payment exported twice. Keep one copy. Excel\'s Remove Duplicates keeps the first one it finds.',
        },
        {
          q: 'Two **different** references, same country, same day, same sector and amount. Are they duplicates?',
          options: ['Yes: delete one', 'Not necessarily: two projects can receive the same amount on the same day. Ask before deleting.', 'Yes, if the amount is the same', 'Merge them into one row'],
          answer: 1,
          explain: 'Different references mean the system recorded two payments. Look alike is not the same as the same. Check with whoever owns the data before you remove anything.',
        },
        {
          q: 'A beneficiary list has "Côte d\'Ivoire", "Cote d\'Ivoire" and "Ivory Coast", all with the code CIV. What do you do?',
          options: ['Leave them: they are different names', 'Write one name for all three, because the code says they are the same country, and log it', 'Delete the rows with unusual spellings', 'Count them as three countries'],
          answer: 1,
          explain: 'The code is the reliable part. Pick one spelling (the one most rows use, or your organization\'s house style), apply it to every row with that code, and group by the code where you can.',
        },
        {
          q: 'A payment has a blank country. What is the safest treatment?',
          options: ['Delete the row', 'Guess the country that receives the most', 'Keep it, find out the country or mark it Unknown, and say so in the summary', 'Leave it and don\'t mention it'],
          answer: 2,
          explain: 'It is a real payment. Deleting it lowers the total; guessing puts it in the wrong country. Flag it and be open about it.',
        },
        {
          q: 'Google Sheets\' Remove duplicates treats "Kenya" and "kenya" as…',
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
      task: `A colleague uploaded \`disbursements.csv\` to an AI tool and asked it to "clean this file". It sent back a cleaned file and this report. **Four lines are wrong.** Mark them and choose why. The problem rows are in the first step; D1005 and D1006 are:

${table('D1005', 'D1006')}

${MADE_UP}`,
      reasons: ['Deletes a real payment', 'Joins payments that are different', 'Leaves a unit problem in', 'Says something the numbers contradict'],
      lines: [
        { text: 'I kept your original data untouched and did the cleanup on a copy.' },
        { text: 'I removed one exact duplicate: D1052 appeared twice with every value the same.' },
        { text: 'I deleted D1017 because its country was blank.', wrong: true, reason: 0, explain: `D1017 is a real payment of ${usd(FACTS.blankAmount)}. A blank country is a reason to ask or to flag "Unknown", not to delete.` },
        { text: 'I wrote "Cote d\'Ivoire" and "Ivory Coast" as "Côte d\'Ivoire": all three have the code CIV.' },
        { text: 'I rewrote D1029\'s date, 03/15/2026, as 2026-03-15, like the other dates.' },
        { text: 'D1005 and D1006 are both Peru payments three days apart, so I merged them into one.', wrong: true, reason: 1, explain: 'They have different references, different sectors (water and health) and different dates. Two real payments became one, and one of them disappeared from the count.' },
        { text: 'D1023 is $270, probably a bank fee, so I left it as it is.', wrong: true, reason: 2, explain: `Every other payment is in the tens or hundreds of thousands. 270 is $270,000 typed in thousands: left as it is, the total is ${usd(FACTS.unitShortfall)} short. Flag a value that is out of scale with its column; don't explain it away.` },
        { text: 'The total disbursed is the same as before cleaning, so nothing real was lost.', wrong: true, reason: 3, explain: `Removing the duplicate must lower the total by ${usd(FACTS.duplicateAmount)}; that is the point of removing it. And deleting D1017 lowered it by ${usd(FACTS.blankAmount)} more. An unchanged total would mean the duplicate was never removed. Always compare the totals before and after, and explain the difference.` },
      ],
      success: 'An AI cleanup can be tidy and still wrong. The quick test: compare the row count and the total before and after, scan each amount column for values out of scale, and make sure every difference is explained by a line in the change log.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da3-three', front: 'Three ways to handle a data problem', back: 'Delete (only what is certainly not real), fix (only what you can fix for sure, after a check if needed), flag (everything else).', tags: ['cleaning'], difficulty: 'easy' },
        { id: 'da3-dup', front: 'An exact duplicate row', back: 'The same record twice. Keep one copy, delete the other, and log it.', tags: ['duplicates'], difficulty: 'easy' },
        { id: 'da3-lookalike', front: 'Two rows that look alike but have different references', back: 'Not duplicates until someone who owns the data says so.', tags: ['duplicates'], difficulty: 'medium' },
        { id: 'da3-blank', front: 'A real row with a blank field', back: 'Keep it. Find the value or mark it Unknown, and say so in the summary.', tags: ['blanks'], difficulty: 'medium' },
        { id: 'da3-names', front: 'One country spelled three ways', back: 'Trust the code (CIV): write one name for every row with it, log the change, and group by the code where you can.', tags: ['country names'], difficulty: 'easy' },
        { id: 'da3-dates', front: 'One date written 03/15/2026, the rest 2026-03-15', back: 'Rewrite it like the others, after checking it can only mean one day.', tags: ['dates'], difficulty: 'easy' },
        { id: 'da3-units', front: 'A $270 payment among payments of $100,000', back: 'Probably typed in thousands. Confirm with the owner, fix it, and log who confirmed.', tags: ['units'], difficulty: 'medium' },
        { id: 'da3-log', front: 'A change log line', back: 'Reference, column, value before, value after, why.', tags: ['habits'], difficulty: 'easy' },
        { id: 'da3-ai', front: 'Quick test of any cleanup (yours or an AI\'s)', back: 'Compare row count and total before and after; every difference must match a line in the change log.', tags: ['check the AI'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: a clean tab and a change log',
      minutes: 25,
      body: `Open your *Meridian analysis* spreadsheet. The **raw** tab stays exactly as it is.

**1. Make the copy.** Add a tab named **clean**. On the raw tab, select every cell with data, copy, and paste into cell A1 of **clean**. Before you change anything, note two numbers for the log: the number of payments, ${FACTS.rows} (the last row is row ${FACTS.rows + 1}, because row 1 is the header), and the total: in an empty cell, type \`=SUM(F2:F${FACTS.rows + 1})\`, since \`amount_usd\` is column F. It should read ${usd(FACTS.totalBefore)}.

**2. Remove the duplicate** on the clean tab.
- **Google Sheets:** select the data, then **Data ► Data cleanup ► Remove duplicates**. Say the data has a header row, keep every column selected, and click **Remove duplicates**.
- **Excel:** select the data, then on the **Data** tab, in the **Data Tools** group, choose **Remove Duplicates**. Keep every column selected and click **OK**.

The message should say **one** duplicate was removed. If it says more, undo and look at what it found.

**3. One name for Côte d'Ivoire.** Replace "Cote d'Ivoire" and then "Ivory Coast" with **Côte d'Ivoire** (copy it from a cell that has it, to get the ô).
- **Google Sheets:** **Edit ► Find and replace**, tick **Match entire cell contents**, then **Replace all**.
- **Excel:** **Ctrl+H** (or **Home ► Editing ► Find & Select ► Replace**), then **Replace All**.

If the dialog lets you choose where to search, choose this sheet only. Afterwards, look at the raw tab: D1049 should still say "Ivory Coast" there.

**4. Fix the date.** In D1029's row, type the date as **2026-03-15**. Your spreadsheet may show every date in its own style (Excel set up for the US shows 3/15/2026): that's fine, as long as the cell is a real date like the others. If you aren't sure, give the column a date format, as in Tutorial 2, and check that D1029 changes along with the rest.

**5. Fix the unit.** In D1023's row, type the amount as **270000** (confirmed with the finance team, in this course).

**6. Flag the blank.** In D1017's country, type **Unknown**.

**7. Write the change log.** Add a tab named **changes** with the columns *Reference, Column, Before, After, Why*. Write one line for each change (six rows changed). Under it, write the row count and the total before and after, and check the difference: the total should now read ${usd(FACTS.totalAfter)}, which is ${usd(FACTS.totalBefore)} plus ${usd(FACTS.unitShortfall)} (the unit) minus ${usd(FACTS.duplicateAmount)} (the duplicate).

**Optional, with your own AI tool:** give it the made-up \`disbursements.csv\` and ask it to clean the file and report what it changed. Check its report the way you did in the Check the AI step: did it delete a real payment, merge two, leave the 270, or claim the total didn't change?`,
      checklist: [
        'The raw tab is unchanged',
        `The clean tab has ${FACTS.paymentsAfter} payments: one duplicate removed`,
        'Every CIV row says Côte d\'Ivoire on the clean tab (and the raw tab still has the three spellings)',
        'D1029\'s date is a real date, 15 March 2026, like the others',
        'D1023 is 270000, and the log says who confirmed it',
        'D1017 is still there, with its country marked Unknown',
        `The changes tab logs every change, with totals before and after (${usd(FACTS.totalAfter)} after)`,
      ],
      downloads: SAMPLE_DOWNLOADS.slice(0, 1),
      sources: [SRC.sheetsCleanup, SRC.excelDuplicates, SRC.sheetsReplace, SRC.excelReplace],
    },
  ],
};

export default cleaning;
