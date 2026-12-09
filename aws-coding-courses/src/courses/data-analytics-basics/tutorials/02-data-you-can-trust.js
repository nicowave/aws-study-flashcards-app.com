// Tutorial 2: data you can trust. What one row stands for, each column's type and
// unit, IDs that look like numbers, a column that mixes two things, and where a file
// comes from; then a check of an AI-written data dictionary for tickets.csv.
//
// Facts read on 2026-12-09 (cited in the steps' sources):
// - Google Docs Editors Help, "Freeze, group, hide, or merge rows & columns": select a
//   row or column, then View ► Freeze, and select how many rows or columns to freeze.
// - Google Docs Editors Help, "Format numbers in a spreadsheet": select the cells, then
//   Format ► Number, and select the format.
// - Microsoft Support, "Freeze panes to lock rows and columns": Freeze Panes freezes the
//   rows above and the columns left of the selected cell; View ► Freeze Panes ► Freeze
//   Panes.
// - Microsoft Support, "Available number formats in Excel": Home tab, Number drop-down
//   (or Ctrl+1, or right-click ► Format Cells); "Text: Treats the content of a cell as
//   text and displays the content exactly as you type it, even when you type numbers."
// - Microsoft Support, "Import or export text (.txt or .csv) files" (re-read 2026-12-09):
//   when Excel opens a .csv it uses the default data format settings; the Import Text
//   Wizard lets you "convert a column of numbers that contains leading zeros to text so
//   you can preserve the leading zeros".
import { TICKETS_CSV, parseCsv, previewTable, SAMPLE_DOWNLOADS } from '../data';

// How many customers didn't answer the survey (quoted in the quiz; computed so it can't drift)
export const blankSatisfied = parseCsv(TICKETS_CSV).filter((r) => r.satisfied === '').length;

const READ = '2026-12-09';
const SRC = {
  sheetsFreeze: { title: 'Google Docs Editors Help: Freeze, group, hide, or merge rows & columns', url: 'https://support.google.com/docs/answer/9060449?hl=en', checked: READ },
  sheetsFormat: { title: 'Google Docs Editors Help: Format numbers in a spreadsheet', url: 'https://support.google.com/docs/answer/56470?hl=en', checked: READ },
  excelFreeze: { title: 'Microsoft Support: Freeze panes to lock rows and columns', url: 'https://support.microsoft.com/en-us/excel/get-started/freeze-panes-to-lock-rows-and-columns', checked: READ },
  excelFormats: { title: 'Microsoft Support: Available number formats in Excel', url: 'https://support.microsoft.com/en-us/excel/get-started/available-number-formats-in-excel', checked: READ },
  excelCsv: { title: 'Microsoft Support: Import or export text (.txt or .csv) files', url: 'https://support.microsoft.com/en-us/excel/get-started/import-or-export-text-txt-or-csv-files', checked: READ },
};

// A supplier's price list, shown in the page only (made up, like everything here)
export const PRICE_LIST = `| item | pack | price |
|---|---|---|
| Pens, blue | 12 pens | 4.00 |
| Copy paper | 500 sheets | 6.50 |
| Ink, black | 1 cartridge | 18.00 |
| Office chair | 1 chair | 95.00 |`;

const dataYouCanTrust = {
  slug: 'data-you-can-trust',
  number: 2,
  title: 'Data you can trust: rows, columns and types',
  situation: 'Before you add anything up, you need to know what you are adding. A colleague sends tickets.csv and says "it\'s all in there". What does one row stand for? Which columns are numbers, in which unit? Which ones only look like numbers? Ten minutes of reading the file saves a wrong answer in front of the team.',
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['what a row stands for', 'column types', 'units', 'IDs', 'data dictionary', 'checking an AI data dictionary'],
  aws: [],
  overview: 'Read a data file the way an analyst does: what each row is, each column\'s type and unit, the column that mixes two things, and a data dictionary you can trust.',
  steps: [
    {
      id: 'rows-and-columns',
      kind: 'read',
      title: 'One row, one thing. One column, one fact.',
      minutes: 6,
      body: `A well-made data file follows two rules:

- **Each row stands for one thing.** In \`sales.csv\` one row is one **order**. In \`tickets.csv\` one row is one support **ticket**. Before anything else, say out loud what one row is. Analysts call it the file's *grain*, but the plain question is enough: *one row is one what?*
- **Each column holds one fact about that thing**, the same kind of fact all the way down.

Here are the first rows of \`tickets.csv\`:

${previewTable(TICKETS_CSV, 4)}

Every column has a **type**, the kind of value it holds:

| Type | What you can do with it | In tickets.csv |
|---|---|---|
| **Number** | Add, average, compare | \`minutes_to_first_reply\` |
| **Text** (a label) | Count, group, filter | \`channel\`, \`category\`, \`priority\` |
| **Date** | Sort, group by month, count days between | \`opened\` |
| **Yes / No** | Count the yeses | \`satisfied\` |

And every number has a **unit**. \`minutes_to_first_reply\` is in minutes, \`revenue\` in dollars, \`units\` in items. A number without its unit is half a fact: a reply in 40 minutes is quick, one in 40 hours is not.

**The trap: an ID that looks like a number.** \`ticket_id\` and \`order_id\` are made of digits, but they are names, not amounts. Adding them up, or averaging them, gives a number that means nothing. Treat them as text. The same goes for ZIP codes, phone numbers and employee numbers. A ZIP code like 02134 can even lose its first zero when a spreadsheet reads it as a number: Excel's help explains how to bring such a column in as text to keep the leading zeros.

**And the blanks.** In \`satisfied\`, a blank doesn't mean "No". It means the customer didn't answer the survey. Before you count, decide what a blank means, and write it down.`,
      sources: [SRC.excelCsv],
    },
    {
      id: 'name-the-types',
      kind: 'answer',
      title: 'Read the file: rows, IDs and units',
      minutes: 5,
      body: 'Answer from the two sample files. A word or a number is enough.',
      questions: [
        {
          q: 'In `tickets.csv`, one row stands for one what?',
          answer: 'ticket',
          accept: ['a ticket', 'one ticket', 'support ticket', 'a support ticket', 'one support ticket', 'tickets', 'customer support ticket', 'a customer support ticket'],
          hint: 'Look at the file\'s name and its first column.',
          explain: 'One row is one support ticket, named by `ticket_id`. Counting rows counts tickets.',
        },
        {
          q: 'Which column of `sales.csv` is made of digits but must never be added up?',
          answer: 'order_id',
          accept: ['order id', 'the order_id column', 'order_id column', 'orderid', 'order number', 'the order number'],
          hint: 'It names each order.',
          explain: '`order_id` names an order. 1001 + 1002 means nothing, so treat it as text.',
        },
        {
          q: 'What is the unit of `minutes_to_first_reply`?',
          answer: 'minutes',
          accept: ['minute', 'mins', 'min'],
          hint: 'It\'s in the column\'s name.',
          explain: 'Minutes, from the moment the ticket was opened to the first reply. Always carry the unit into your summary: "about 20 minutes", not "20".',
        },
        {
          q: 'In `sales.csv`, what unit is `revenue` in?',
          answer: 'dollars',
          accept: ['dollar', 'usd', 'us dollars', '$', 'us$'],
          hint: 'Start here describes every column.',
          explain: 'Dollars: units × unit price, for each order.',
        },
      ],
    },
    {
      id: 'type-check',
      kind: 'quiz',
      title: 'Check: types, IDs and blanks',
      minutes: 5,
      questions: [
        {
          q: 'A file has a `zip` column. One value is 02134. Which type should the column be?',
          options: ['Number, so it can be added up', 'Text, so it keeps its leading zero and is never added up', 'Date', 'Yes / No'],
          answer: 1,
          explain: 'A ZIP code is a label made of digits. Read as a number it can lose its leading zero (02134 becomes 2134), and nobody needs its total. Excel\'s help explains importing such a column as text "so you can preserve the leading zeros", and its **Text** format "displays the content exactly as you type it, even when you type numbers."',
        },
        {
          q: `In \`satisfied\`, ${blankSatisfied} tickets are blank. How should a summary treat them?`,
          options: ['As No', 'As Yes', 'As "no answer", counted apart and said in the summary', 'Delete those tickets'],
          answer: 2,
          explain: 'A blank means the customer didn\'t answer. Counting it as No makes satisfaction look worse than any customer said; deleting the tickets loses real tickets. Count blanks separately and say how many there were.',
        },
        {
          q: 'Which of these can you sensibly **average**?',
          options: ['ticket_id', 'priority', 'minutes_to_first_reply', 'channel'],
          answer: 2,
          explain: 'Only `minutes_to_first_reply` is an amount. `ticket_id` is a name; `priority` and `channel` are labels you count or group by.',
        },
        {
          q: 'Why does a number need its unit?',
          options: ['It doesn\'t: the number is enough', 'Because the same number means different things: a reply in 40 minutes is quick, in 40 hours it is not', 'Units are only for scientists', 'Spreadsheets need units to calculate'],
          answer: 1,
          explain: 'Without the unit, nobody can judge the number. Write the unit in the header or the data dictionary, and in every summary.',
        },
      ],
      sources: [SRC.excelFormats, SRC.excelCsv],
    },
    {
      id: 'mixed-column',
      kind: 'read',
      title: 'The column that mixes two things, and where data comes from',
      minutes: 5,
      body: `Sample Co.'s buyer pastes a supplier's price list into a sheet:

${PRICE_LIST}

\`item\` is text and \`price\` is a number in dollars. But \`pack\` holds **two facts in one cell**: a count (12, 500, 1) and what is counted (pens, sheets, a cartridge). A spreadsheet reads "12 pens" as text, so it can't work out a price per pen. The fix is to **split it into two columns**: \`pack_size\` (a number) and \`pack_unit\` (text). One column, one fact.

**Where does this data come from?** Before you trust a file, find out:

- **Who made it, and how?** Typed by a person (typos happen), exported from a system, or copied from somewhere else?
- **When?** A file exported last Tuesday doesn't have this week's orders.
- **What is left out?** Cancelled orders? Refunds? Tickets closed by a bot?

**A data dictionary** writes all of this down: one row per column, with its meaning, type, unit, an example, and where it comes from. Here are two rows for \`sales.csv\`:

| Column | Meaning | Type | Unit | Example |
|---|---|---|---|---|
| \`order_id\` | The order's number | Text (an ID) | none | 1001 |
| \`revenue\` | Money the order brought in: units × unit price | Number | dollars | 156.00 |

It takes ten minutes to write and saves every later question. In the next step, an AI wrote one for you.`,
    },
    {
      id: 'mixed-check',
      kind: 'quiz',
      title: 'Check: one column, one fact',
      minutes: 3,
      questions: [
        {
          q: 'In the supplier\'s price list, which column mixes two facts?',
          options: ['item', 'pack', 'price', 'None of them'],
          answer: 1,
          explain: '`pack` holds a count and what is counted, such as "12 pens".',
        },
        {
          q: 'What is the best fix?',
          options: ['Delete the column', 'Split it into pack_size (a number) and pack_unit (text)', 'Make the column wider', 'Add the word "pack" to every price'],
          answer: 1,
          explain: 'Two columns, each with one fact and one type. Then price ÷ pack_size gives a price per item.',
        },
        {
          q: 'A file was exported from the shop\'s system on June 20. Your manager asks about all of June. What do you say?',
          options: ['Nothing: the file is the data', 'That the file stops on June 20, so the rest of June isn\'t in it', 'That June was a bad month', 'That exports are always complete'],
          answer: 1,
          explain: 'Knowing when a file was made tells you what it can\'t contain. Say it before anyone draws a conclusion about "June".',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: its data dictionary for tickets.csv',
      minutes: 8,
      task: `A colleague asked an AI chat tool to "write a data dictionary for tickets.csv" and pasted the file's first rows. The answer looks tidy, and **four lines are wrong**. Mark them and choose why. The real file is below.

${previewTable(TICKETS_CSV, 4)}`,
      reasons: ['Wrong type', 'Wrong unit', 'Changes what a value means', 'Describes a column the file doesn\'t have'],
      lines: [
        { text: '**ticket_id**: a number, an amount you can add up or average to compare months.', wrong: true, reason: 0, explain: '`ticket_id` is a name made of digits, not an amount. Its average means nothing. It is text (an ID).' },
        { text: '**opened**: the day the ticket was opened, written year-month-day (2026-04-03).' },
        { text: '**channel**: text, how the customer got in touch: Email, Phone or Chat.' },
        { text: '**category**: text, what the ticket is about: Billing, Delivery, Product or Account.' },
        { text: '**priority**: text, one of Low, Normal or High.' },
        { text: '**minutes_to_first_reply**: a number, in hours, from opening to the first reply.', wrong: true, reason: 1, explain: 'The column\'s name says minutes. Read as hours, a 40-minute reply becomes 40 hours, and every summary is off by sixty times.' },
        { text: '**satisfied**: Yes or No from the survey. A blank means No.', wrong: true, reason: 2, explain: 'A blank means the customer didn\'t answer. Counting it as No changes the data. Keep blanks as "no answer".' },
        { text: '**resolved_on**: the date the ticket was closed.', wrong: true, reason: 3, explain: 'The file has no such column. The AI added a column that data dictionaries often have. Check every line against the file\'s real header.' },
      ],
      success: 'Each mistake is the kind that spreads: a wrong unit or a wrong meaning gets copied into every chart after it. Check an AI\'s data dictionary column by column against the file\'s header and a few real rows, as you just did.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da2-grain', front: 'The first question about any data file', back: 'One row stands for one what? (An order, a ticket, a day.) Analysts call it the grain.', tags: ['rows'], difficulty: 'easy' },
        { id: 'da2-column', front: 'The rule for columns', back: 'One column, one fact, of the same kind all the way down.', tags: ['columns'], difficulty: 'easy' },
        { id: 'da2-types', front: 'Four common column types', back: 'Number, text (a label), date, yes / no.', tags: ['types'], difficulty: 'easy' },
        { id: 'da2-id', front: 'An ID made of digits: number or text?', back: 'Text. It names something; adding or averaging it means nothing. Same for ZIP codes and phone numbers.', tags: ['types'], difficulty: 'medium' },
        { id: 'da2-unit', front: 'Why carry the unit', back: 'The same number means different things in minutes and hours, dollars and items. Write it in every summary.', tags: ['units'], difficulty: 'easy' },
        { id: 'da2-blank', front: 'A blank in a survey column', back: '"No answer", not No. Count blanks separately and say how many.', tags: ['blanks'], difficulty: 'medium' },
        { id: 'da2-mixed', front: 'A column holds "12 pens"', back: 'Two facts in one cell. Split it into pack_size (number) and pack_unit (text).', tags: ['columns'], difficulty: 'medium' },
        { id: 'da2-dictionary', front: 'A data dictionary', back: 'One row per column: meaning, type, unit, example, where it comes from.', tags: ['documentation'], difficulty: 'easy' },
        { id: 'da2-ai', front: 'Checking an AI\'s data dictionary', back: 'Line by line against the real header and a few real rows: the type, the unit, what a blank means, and columns that don\'t exist.', tags: ['check the AI'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: a header that stays put, formats, and a Notes tab',
      minutes: 20,
      body: `Open your *Sample Co. analysis* spreadsheet (from Start here). Work on the **tickets** tab, and leave the **raw** tab as it is.

**1. Keep the header in view.** With about 50 rows you'll scroll, and the column names should stay on screen.
- **Google Sheets:** select row 1, then **View ► Freeze**, and choose to freeze one row.
- **Excel:** select cell **A2** (the cell below the row to keep), then **View ► Freeze Panes ► Freeze Panes**. Excel freezes the rows above the selected cell.

**2. Make the dates dates.** Select the \`opened\` column and give it a date format.
- **Google Sheets:** **Format ► Number**, then choose a date format.
- **Excel:** on the **Home** tab, open the **Number** drop-down and choose a date format.

If the dates don't change at all, the spreadsheet read them as text: write that down for Tutorial 3. Leave \`ticket_id\` as it is, and never total it.

**3. Add a Notes tab.** Make a tab named **notes** with a data dictionary for \`tickets.csv\`: one row per column, with **Column, Meaning, Type, Unit, Example**. Use the corrected version from the Check the AI step: \`minutes_to_first_reply\` in minutes, a blank in \`satisfied\` means "no answer", and no \`resolved_on\`.

**4. Write where the file came from**, under the dictionary: *Made-up sample data for this course: Sample Co.'s support tickets, April to June 2026.* At work, this line names the system, the person and the export date.`,
      checklist: [
        'The header row stays in place when I scroll the tickets tab',
        'opened has a date format (or I noted that it stayed as text)',
        'My notes tab has a data dictionary with meaning, type, unit and example for every column of tickets.csv',
        'It says what a blank in satisfied means, and where the file came from',
      ],
      downloads: SAMPLE_DOWNLOADS,
      sources: [SRC.sheetsFreeze, SRC.excelFreeze, SRC.sheetsFormat, SRC.excelFormats],
    },
  ],
};

export default dataYouCanTrust;
