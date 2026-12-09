// Start here (free): this course's own setup, not the shared one (that one sets up
// an AWS account and a terminal, which this course doesn't use). How the course
// works, the sample files, what a CSV is, and opening one in a spreadsheet.
//
// Facts read on 2026-12-08 (cited in each step's sources):
// - Google Docs Editors Help, "Import data sets & spreadsheets": File ► Import, file
//   types include .csv; import options "Create new spreadsheet", "Insert new sheets",
//   "Replace spreadsheet", "Replace current sheet", "Append rows to current sheet",
//   "Replace data starting at selected cell"; "Separator character": Detect
//   automatically, Tab, Comma, Custom; then Import.
// - Microsoft Support, "Import or export text (.txt or .csv) files": File ► Open,
//   choose Text Files in the file type list, double-click the file; "If the file is a
//   .csv file, Excel automatically opens the text file and displays the data in a new
//   workbook"; "When Excel opens a .csv file, it uses the current default data format
//   settings to interpret how to import each column of data"; Data ► From Text/CSV is
//   the other way; saving as CSV keeps only the current sheet, and features a text file
//   can't hold are lost.
// - RFC 4180 (Informational): "Each record is located on a separate line"; fields
//   "separated by commas"; an optional header line as the first line.
// - libreoffice.org: "LibreOffice is a free office suite"; Calc is its spreadsheet.
// Re-read them when editing this tutorial: menus move.
import { SALES_CSV, TICKETS_CSV, SAMPLE_DOWNLOADS, previewTable } from '../data';

const READ = '2026-12-08';
const SRC = {
  rfc: { title: 'RFC 4180: Common Format and MIME Type for CSV Files', url: 'https://www.rfc-editor.org/rfc/rfc4180', checked: READ },
  excel: { title: 'Microsoft Support: Import or export text (.txt or .csv) files', url: 'https://support.microsoft.com/en-us/excel/get-started/import-or-export-text-txt-or-csv-files', checked: READ },
  sheets: { title: 'Google Docs Editors Help: Import data sets & spreadsheets', url: 'https://support.google.com/docs/answer/40608?hl=en', checked: READ },
  libre: { title: 'LibreOffice', url: 'https://www.libreoffice.org/', checked: READ },
};

const startHere = {
  slug: 'start-here',
  number: 0,
  title: 'Start here: the sample files and your spreadsheet',
  situation: 'Before your first question, you need the practice data and a spreadsheet to open it in. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['CSV files', 'opening data in a spreadsheet'],
  aws: [],
  overview: 'How the course works, the sample files, and opening a CSV in Excel, Google Sheets or LibreOffice Calc.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 4,
      body: `Someone at work asks *"can you pull the numbers on…?"* This course is about what happens next: turning that request into a clear answer your manager can act on, and **checking the answer**, including the one an AI tool gives you.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | The real task: ask the question, check the data, summarise it, chart it | Here in the browser, then in your own spreadsheet |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Something you could hand to a manager | Your own spreadsheet |

**About the AI answers here:** the AI answers in the practice steps were **written in advance** for this course, with mistakes we planted on purpose. No live AI runs on this site, and nothing you type is sent to one. You'll use your own AI tool only in some *Build it* steps, on the sample data.

**What you need:**
- A web browser for the practice steps. That's all for most steps.
- A spreadsheet for the *Build it* steps: **Microsoft Excel**, **Google Sheets** (in a web browser, with a Google account) or **LibreOffice Calc** (part of LibreOffice, a free office suite). The steps give the menus for Excel and Google Sheets.
- **No code.** Nothing in this course asks you to program.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
      sources: [SRC.libre],
    },
    {
      id: 'sample-files',
      kind: 'read',
      title: 'The sample files',
      minutes: 6,
      body: `The whole course uses the data of **Sample Co.**, a small company that sells office supplies from two stores (**North** and **South**) and a website (**Online**). Sample Co. is made up, and so is every number in its files.

Download both files now with the buttons below and keep them in one folder, for example \`data-course\`.

**sales.csv**: one row per order, January to June 2026.

${previewTable(SALES_CSV, 5)}

| Column | What it holds |
|---|---|
| \`order_id\` | The order's number |
| \`order_date\` | The day of the order, written year-month-day |
| \`region\` | Where it was sold: North, South or Online |
| \`product\` | What was sold |
| \`units\` | How many |
| \`unit_price\` | The price of one, in dollars |
| \`revenue\` | The money the order brought in: units × unit price |

**tickets.csv**: one row per customer support ticket, April to June 2026.

${previewTable(TICKETS_CSV, 5)}

A blank in \`satisfied\` means the customer didn't answer the survey.

**One warning:** like most real files, \`sales.csv\` isn't perfect. A few rows have problems. Don't fix them yet: finding them is Tutorials 2 and 3.`,
      downloads: SAMPLE_DOWNLOADS,
    },
    {
      id: 'csv-check',
      kind: 'quiz',
      title: 'Check: what a CSV is',
      minutes: 4,
      questions: [
        {
          q: 'What is a CSV file?',
          options: ['A spreadsheet file that only Excel can open', 'Plain text: one row per line, with commas between the values', 'A picture of a table', 'A database that needs special software'],
          answer: 1,
          explain: 'CSV means *comma-separated values*. The file is plain text: the CSV format\'s description (RFC 4180) says each record is on a separate line and the fields are separated by commas. Because it is plain text, a text editor can open it too.',
        },
        {
          q: 'The first line of `sales.csv` is `order_id,order_date,region,...`. What is that line?',
          options: ['The first order', 'The header: the names of the columns', 'A comment that spreadsheets ignore', 'A formula'],
          answer: 1,
          explain: 'A CSV can start with a header line, in the same format as the rows, naming each column. Our files always have one.',
        },
        {
          q: 'You add a formula and a bold title to a sheet, then save it as CSV. What happens?',
          options: ['Everything is kept', 'Only the values of the current sheet are saved; the formula, the bold and any other tabs are lost', 'The file can no longer be opened', 'Excel turns it into a database'],
          answer: 1,
          explain: 'A CSV holds text only. Microsoft\'s help says saving as CSV keeps only the current sheet and warns that features a text file can\'t hold are lost. That\'s why you keep your work in a spreadsheet file (.xlsx, or Google Sheets itself) and treat the CSV as the raw data.',
        },
        {
          q: 'Excel opens a CSV and one column of dates looks wrong. Why can that happen?',
          options: ['The file is broken', 'Excel reads each column with your computer\'s default date and number settings, which may not match how the file wrote them', 'CSV files can\'t hold dates', 'Dates only work in Google Sheets'],
          answer: 1,
          explain: 'Microsoft\'s help says that when Excel opens a .csv file it uses the current default data format settings to read each column. A date written month/day/year can be read differently on a computer set to day/month/year. Always look at what the spreadsheet did to your data.',
        },
      ],
      sources: [SRC.rfc, SRC.excel],
    },
    {
      id: 'open-it',
      kind: 'build',
      title: 'Build it: open the files in your spreadsheet',
      minutes: 15,
      body: `Open \`sales.csv\` in the spreadsheet you'll use for the course. Pick one.

**Google Sheets**
1. Open [Google Sheets](https://docs.google.com/spreadsheets/) and create a blank spreadsheet. Name it *Sample Co. analysis*.
2. Click **File ► Import**, then upload \`sales.csv\`.
3. For the import option, choose **Replace spreadsheet**. Under *Separator character*, **Detect automatically** or **Comma** both work.
4. Click **Import**.

**Microsoft Excel**
1. Go to **File ► Open** and find your \`data-course\` folder.
2. If you can't see the file, choose **Text Files** in the file type list.
3. Double-click \`sales.csv\`. Excel opens it straight away.
4. Excel's title bar still shows \`.csv\`: the file is still a CSV, which can't keep your work. Use **File ► Save As** and, in the file type box, choose an Excel workbook (**.xlsx**). Name it *Sample Co. analysis*.

**LibreOffice Calc** (or another spreadsheet)
Open \`sales.csv\`, check that each value landed in its own column (the file uses commas between values), and save it as a spreadsheet file named *Sample Co. analysis*.

**Then, in any of them:**
- Rename the sheet tab to **raw**. This tab stays exactly as the file came. You'll never edit it.
- Look at the \`order_date\` column. Did your spreadsheet turn the dates into dates, or leave them as text? Write down what you see. It matters in Tutorial 3.
- Import \`tickets.csv\` as a second tab, named **tickets** (Google Sheets: **File ► Import**, then **Insert new sheets**; Excel: open it, then copy its data into a new tab of your workbook).`,
      checklist: [
        'sales.csv is open in my spreadsheet, one column per field',
        'The spreadsheet is saved as Sample Co. analysis (not as a CSV)',
        'The sales tab is named raw',
        'I wrote down how the order_date column looks',
        'tickets.csv is in a second tab named tickets',
      ],
      downloads: SAMPLE_DOWNLOADS,
      sources: [SRC.sheets, SRC.excel],
    },
  ],
};

export default startHere;
