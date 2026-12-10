// Tutorial 2: data you can trust. What one row stands for, each column's type and
// unit, IDs that look like numbers, a column that mixes an amount and its currency,
// groupings that overlap, and where a file comes from; then a check of an AI-written
// data dictionary for survey.csv.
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
import { SURVEY_CSV, parseCsv, previewTable, SAMPLE_DOWNLOADS, MADE_UP } from '../data';

// How many households didn't answer the satisfaction question (quoted in the quiz; computed so it can't drift)
export const blankSatisfied = parseCsv(SURVEY_CSV).filter((r) => r.satisfied === '').length;
// Every value of the survey's text columns, so the AI dictionary can be checked against the whole file
const valuesOf = (col) => [...new Set(parseCsv(SURVEY_CSV).map((r) => r[col]).filter(Boolean))].sort();
const SURVEY_VALUES = ['mode', 'service', 'area', 'satisfied'].map((c) => `- \`${c}\`: ${valuesOf(c).join(', ')}`).join('\n');

const READ = '2026-12-09';
const SRC = {
  sheetsFreeze: { title: 'Google Docs Editors Help: Freeze, group, hide, or merge rows & columns', url: 'https://support.google.com/docs/answer/9060449?hl=en', checked: READ },
  sheetsFormat: { title: 'Google Docs Editors Help: Format numbers in a spreadsheet', url: 'https://support.google.com/docs/answer/56470?hl=en', checked: READ },
  excelFreeze: { title: 'Microsoft Support: Freeze panes to lock rows and columns', url: 'https://support.microsoft.com/en-us/excel/get-started/freeze-panes-to-lock-rows-and-columns', checked: READ },
  excelFormats: { title: 'Microsoft Support: Available number formats in Excel', url: 'https://support.microsoft.com/en-us/excel/get-started/available-number-formats-in-excel', checked: READ },
  excelCsv: { title: 'Microsoft Support: Import or export text (.txt or .csv) files', url: 'https://support.microsoft.com/en-us/excel/get-started/import-or-export-text-txt-or-csv-files', checked: READ },
};

// A field office's budget lines, shown in the page only (made up, like everything here)
export const BUDGET_LINES = `| line | budget |
|---|---|
| Vehicle fuel | KES 1,200,000 |
| Community meetings | USD 8,500 |
| Water-point repairs | KES 4,500,000 |
| Survey printing | USD 2,000 |`;

const dataYouCanTrust = {
  slug: 'data-you-can-trust',
  number: 2,
  title: 'Data you can trust: rows, columns and types',
  situation: 'Before you add anything up, you need to know what you are adding. Fundación Horizonte\'s field coordinator sends survey.csv and says "it\'s all in there". What does one row stand for? Which columns are numbers, in which unit? Which ones only look like numbers? Ten minutes of reading the file saves a wrong figure in a donor report.',
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['what a row stands for', 'column types', 'units and currencies', 'IDs and codes', 'data dictionary', 'checking an AI data dictionary'],
  aws: [],
  overview: 'Read a data file the way an analyst does: what each row is, each column\'s type and unit, the column that mixes an amount with its currency, groups that overlap, and a data dictionary you can trust.',
  steps: [
    {
      id: 'rows-and-columns',
      kind: 'read',
      title: 'One row, one thing. One column, one fact.',
      minutes: 6,
      body: `A well-made data file follows two rules:

- **Each row stands for one thing.** In \`disbursements.csv\` one row is one **payment**. In \`survey.csv\` one row is one **household** interviewed. Before anything else, say out loud what one row is. Analysts call it the file's *grain*, but the plain question is enough: *one row is one what?*
- **Each column holds one fact about that thing**, the same kind of fact all the way down.

Here are the first rows of \`survey.csv\`:

${previewTable(SURVEY_CSV, 4)}

${MADE_UP}

Every column has a **type**, the kind of value it holds:

| Type | What you can do with it | In survey.csv |
|---|---|---|
| **Number** | Add, average, compare | \`minutes_to_water\` |
| **Text** (a label) | Count, group, filter | \`mode\`, \`service\`, \`area\` |
| **Date** | Sort, group by month, count days between | \`interview_date\` |
| **Yes / No** | Count the yeses | \`satisfied\` |

And every number has a **unit**. \`minutes_to_water\` is in minutes, \`amount_usd\` in US dollars. A number without its unit is half a fact: a 40-minute walk to water is long, a 40-metre one is not. Money needs its currency *and* its scale: a budget "in USD thousands" and one in US dollars differ by a thousand times.

**The trap: an ID or a code that looks like a number.** \`household_id\` and \`disbursement_id\` name things; they are not amounts. Adding them up, or averaging them, gives a number that means nothing. Treat them as text. The same goes for postal codes, phone numbers and project numbers. A code like 02134 can even lose its first zero when a spreadsheet reads it as a number: Excel's help explains how to bring such a column in as text to keep the leading zeros. Country codes such as PER, KEN and CIV are text too, and they are the safest way to group by country, because a country's *name* can be spelled several ways.

**And the blanks.** In \`satisfied\`, a blank doesn't mean "No". It means the household didn't answer that question. Before you count, decide what a blank means, and write it down.`,
      sources: [SRC.excelCsv],
    },
    {
      id: 'name-the-types',
      kind: 'answer',
      title: 'Read the file: rows, IDs and units',
      minutes: 5,
      body: 'Answer from the sample files. A word or a number is enough.',
      questions: [
        {
          q: 'In `survey.csv`, one row stands for one what?',
          answer: 'household',
          accept: ['a household', 'one household', 'households', 'household interviewed', 'a household interviewed', 'interview', 'an interview', 'one interview'],
          hint: 'Look at the file\'s first column.',
          explain: 'One row is one household interviewed, named by `household_id`. Counting rows counts households.',
        },
        {
          q: 'Which column of `disbursements.csv` is a code that must never be added up? (One name is enough.)',
          answer: 'disbursement_id',
          accept: ['disbursement id', 'the disbursement_id column', 'disbursement_id column', 'iso3', 'the iso3 column', 'iso3 column'],
          hint: 'It names each payment.',
          explain: '`disbursement_id` names a payment (and `iso3` names a country). Neither is an amount, so treat both as text.',
        },
        {
          q: 'What is the unit of `minutes_to_water`?',
          answer: 'minutes',
          accept: ['minute', 'mins', 'min'],
          hint: 'It\'s in the column\'s name.',
          explain: 'Minutes of walking to the nearest safe water point. Always carry the unit into your summary: "about 15 minutes", not "15".',
        },
        {
          q: 'In `disbursements.csv`, what currency is `amount_usd` in?',
          answer: 'us dollars',
          accept: ['dollars', 'dollar', 'usd', '$', 'us$', 'us dollar'],
          hint: 'Start here describes every column, and so does its name.',
          explain: 'US dollars, whole dollars (not thousands). Tutorial 3 finds one row where someone forgot that.',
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
          q: 'A beneficiary list has a `postcode` column. One value is 02134. Which type should the column be?',
          options: ['Number, so it can be added up', 'Text, so it keeps its leading zero and is never added up', 'Date', 'Yes / No'],
          answer: 1,
          explain: 'A postal code is a label made of digits. Read as a number it can lose its leading zero (02134 becomes 2134), and nobody needs its total. Excel\'s help explains importing such a column as text "so you can preserve the leading zeros", and its **Text** format "displays the content exactly as you type it, even when you type numbers."',
        },
        {
          q: `In \`satisfied\`, ${blankSatisfied} households are blank. How should a summary treat them?`,
          options: ['As No', 'As Yes', 'As "no answer", counted apart and said in the summary', 'Delete those households'],
          answer: 2,
          explain: 'A blank means the household didn\'t answer. Counting it as No makes the programme look worse than any household said; deleting the rows loses households who were really interviewed. Count blanks separately and say how many there were.',
        },
        {
          q: 'Which of these can you sensibly **average**?',
          options: ['household_id', 'area', 'minutes_to_water', 'mode'],
          answer: 2,
          explain: 'Only `minutes_to_water` is an amount. `household_id` is a name; `area` and `mode` are labels you count or group by.',
        },
        {
          q: 'One report gives a budget "in USD thousands", another in US dollars. Why does that matter?',
          options: ['It doesn\'t: the numbers look alike', 'The same 4,500 is $4,500 in one and $4,500,000 in the other: put both in one unit before comparing', 'Thousands are only for big organizations', 'Spreadsheets convert units by themselves'],
          answer: 1,
          explain: 'The scale is part of the unit. Write it in the header or the data dictionary, convert before you add or compare, and say the unit in every summary.',
        },
      ],
      sources: [SRC.excelFormats, SRC.excelCsv],
    },
    {
      id: 'mixed-column',
      kind: 'read',
      title: 'Mixed columns, overlapping groups, and where data comes from',
      minutes: 6,
      body: `A field office sends its budget lines:

${BUDGET_LINES}

${MADE_UP}

\`line\` is text. But \`budget\` holds **two facts in one cell**: a currency (KES, Kenyan shillings, or USD) and an amount. A spreadsheet reads "KES 1,200,000" as text, so it can't add the column, and if someone strips the letters to make it add, shillings and dollars get summed as if they were the same money. The fix is to **split it into two columns**: \`amount\` (a number) and \`currency\` (text), then convert to one currency with a stated rate before adding. One column, one fact.

**Groups that overlap.** Reports often group countries: by region, by income level, by which office manages them. A country can sit in two groups at once, say a sub-region and the wider region around it, or in groups that changed membership over the years. Add up the groups and that country is counted twice. Before you total by group, check that each country appears in exactly one, and write down which grouping you used.

**Where does this data come from?** Before you trust a file, find out:

- **Who made it, and how?** Typed by an enumerator on a tablet, exported from a finance system, copied from a partner's report?
- **When?** A file exported on June 20 doesn't have the rest of June.
- **What is left out?** Cancelled payments? Households who refused the interview? Projects managed by another office?

**A data dictionary** writes all of this down: one row per column, with its meaning, type, unit, an example, and where it comes from. Here are two rows for \`disbursements.csv\`:

| Column | Meaning | Type | Unit | Example |
|---|---|---|---|---|
| \`disbursement_id\` | The payment's reference | Text (an ID) | none | D1001 |
| \`amount_usd\` | The amount paid to the project | Number | US dollars | 156000 |

It takes ten minutes to write and saves every later question. In the next step, an AI wrote one for you.`,
    },
    {
      id: 'mixed-check',
      kind: 'quiz',
      title: 'Check: one column, one fact',
      minutes: 3,
      questions: [
        {
          q: 'In the field office\'s budget lines, which column mixes two facts?',
          options: ['line', 'budget', 'Neither of them'],
          answer: 1,
          explain: '`budget` holds a currency and an amount, such as "KES 1,200,000".',
        },
        {
          q: 'What is the best fix?',
          options: ['Delete the letters so the column adds up', 'Split it into amount (a number) and currency (text), then convert to one currency before adding', 'Make the column wider', 'Add every line as it is: the total is close enough'],
          answer: 1,
          explain: 'Two columns, each with one fact and one type. Deleting the letters would add shillings to dollars as if they were the same money.',
        },
        {
          q: 'A report gives totals for "East Africa" and for "Sub-Saharan Africa", and someone adds them together. What is the problem?',
          options: ['None', 'The groups overlap: in the usual groupings East African countries are also in Sub-Saharan Africa, so they are counted twice', 'East Africa is too small to count', 'Regions can\'t be added'],
          answer: 1,
          explain: 'Before you total by group, check each country sits in exactly one group of the grouping you use.',
        },
        {
          q: 'A file was exported from the finance system on June 20. Your manager asks about all of June. What do you say?',
          options: ['Nothing: the file is the data', 'That the file stops on June 20, so the rest of June isn\'t in it', 'That June was a slow month', 'That exports are always complete'],
          answer: 1,
          explain: 'Knowing when a file was made tells you what it can\'t contain. Say it before anyone draws a conclusion about "June".',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: its data dictionary for survey.csv',
      minutes: 8,
      task: `A colleague asked an AI chat tool to "write a data dictionary for survey.csv" and pasted the file's first rows. The answer looks tidy, and **four lines are wrong**. Mark them and choose why. The real file is below.

${previewTable(SURVEY_CSV, 4)}

The values each text column takes in the whole file (blanks left out):

${SURVEY_VALUES}

${MADE_UP}`,
      reasons: ['Wrong type', 'Wrong unit', 'Changes what a value means', 'Describes a column the file doesn\'t have'],
      lines: [
        { text: '**household_id**: a number, an amount you can add up or average to compare months.', wrong: true, reason: 0, explain: '`household_id` names a household (H501, H502…); it is not an amount. Its average means nothing. It is text (an ID).' },
        { text: '**interview_date**: the day of the interview, written year-month-day (2026-04-03).' },
        { text: '**mode**: text, how the interview was done: In person, Phone or SMS.' },
        { text: '**service**: text, the programme service the household received: Water, Sanitation, Training or Credit.' },
        { text: '**area**: text, one of Rural, Peri-urban or Urban.' },
        { text: '**minutes_to_water**: a number, in hours, of walking to the nearest safe water point.', wrong: true, reason: 1, explain: 'The column\'s name says minutes. Read as hours, a 40-minute walk becomes 40 hours, and every summary is off by sixty times.' },
        { text: '**satisfied**: Yes or No from the survey. A blank means No.', wrong: true, reason: 2, explain: 'A blank means the household didn\'t answer. Counting it as No changes the data. Keep blanks as "no answer".' },
        { text: '**household_size**: the number of people living in the household.', wrong: true, reason: 3, explain: 'The file has no such column. The AI added a column that household surveys often have. Check every line against the file\'s real header.' },
      ],
      success: 'Each mistake is the kind that spreads: a wrong unit or a wrong meaning gets copied into every chart and every donor report after it. Check an AI\'s data dictionary column by column against the file\'s header and a few real rows, as you just did.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da2-grain', front: 'The first question about any data file', back: 'One row stands for one what? (A payment, a household, a country-year.) Analysts call it the grain.', tags: ['rows'], difficulty: 'easy' },
        { id: 'da2-column', front: 'The rule for columns', back: 'One column, one fact, of the same kind all the way down.', tags: ['columns'], difficulty: 'easy' },
        { id: 'da2-types', front: 'Four common column types', back: 'Number, text (a label), date, yes / no.', tags: ['types'], difficulty: 'easy' },
        { id: 'da2-id', front: 'An ID or a code made of digits: number or text?', back: 'Text. It names something; adding or averaging it means nothing. Same for postal codes and project numbers.', tags: ['types'], difficulty: 'medium' },
        { id: 'da2-unit', front: 'Why carry the unit, the currency and the scale', back: 'Minutes or hours, shillings or dollars, dollars or thousands of dollars: the same number means different things. Write it in every summary.', tags: ['units'], difficulty: 'easy' },
        { id: 'da2-blank', front: 'A blank in a survey column', back: '"No answer", not No. Count blanks separately and say how many.', tags: ['blanks'], difficulty: 'medium' },
        { id: 'da2-mixed', front: 'A column holds "KES 1,200,000"', back: 'Two facts in one cell. Split it into amount (number) and currency (text), and convert before adding.', tags: ['columns'], difficulty: 'medium' },
        { id: 'da2-overlap', front: 'Totals by group', back: 'Check each country sits in exactly one group. Overlapping groups count it twice.', tags: ['groups'], difficulty: 'medium' },
        { id: 'da2-dictionary', front: 'A data dictionary', back: 'One row per column: meaning, type, unit, example, where it comes from.', tags: ['documentation'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: a header that stays put, formats, and a Notes tab',
      minutes: 20,
      body: `Open your *Meridian analysis* spreadsheet (from Start here). Work on the **survey** tab, and leave the **raw** tab as it is.

**1. Keep the header in view.** With about 50 rows you'll scroll, and the column names should stay on screen.
- **Google Sheets:** select row 1, then **View ► Freeze**, and choose to freeze one row.
- **Excel:** select cell **A2** (the cell below the row to keep), then **View ► Freeze Panes ► Freeze Panes**. Excel freezes the rows above the selected cell.

**2. Make the dates dates.** Select the \`interview_date\` column and give it a date format.
- **Google Sheets:** **Format ► Number**, then choose a date format.
- **Excel:** on the **Home** tab, open the **Number** drop-down and choose a date format.

If the dates don't change at all, the spreadsheet read them as text: write that down for Tutorial 3. Leave \`household_id\` as it is, and never total it.

**3. Add a Notes tab.** Make a tab named **notes** with a data dictionary for \`survey.csv\`: one row per column, with **Column, Meaning, Type, Unit, Example**. Use the corrected version from the Check the AI step: \`minutes_to_water\` in minutes, a blank in \`satisfied\` means "no answer", and no \`household_size\`.

**4. Write where the file came from**, under the dictionary: *Made-up sample data for this course: Fundación Horizonte's household survey, April to June 2026.* At work, this line names the system, the team and the export date.`,
      checklist: [
        'The header row stays in place when I scroll the survey tab',
        'interview_date has a date format (or I noted that it stayed as text)',
        'My notes tab has a data dictionary with meaning, type, unit and example for every column of survey.csv',
        'It says what a blank in satisfied means, and where the file came from',
      ],
      downloads: SAMPLE_DOWNLOADS,
      sources: [SRC.sheetsFreeze, SRC.excelFreeze, SRC.sheetsFormat, SRC.excelFormats],
    },
  ],
};

export default dataYouCanTrust;
