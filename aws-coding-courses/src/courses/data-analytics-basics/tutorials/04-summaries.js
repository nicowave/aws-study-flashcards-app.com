// Tutorial 4: summaries. Counts, totals, averages and percentages on the cleaned
// sales (Tutorial 3's result), percentage change and its denominator, the median
// against the average on skewed reply times, and the answer to Dana's question at
// last: revenue is up overall, while two regions fell. Then a check of an AI
// summary with wrong denominators, a contradiction and an average that hides the
// typical case, and a rewrite of the corrected summary.
//
// Facts read on 2026-12-09 (cited in the steps' sources):
// - Microsoft Support, SUMIFS function: SUMIFS(sum_range, criteria_range1, criteria1,
//   [criteria_range2, criteria2], ...); COUNTIFS function: COUNTIFS(criteria_range1,
//   criteria1, [criteria_range2, criteria2]…); MEDIAN function: "The median is the number
//   in the middle of a set of numbers"; with an even count, "MEDIAN calculates the average
//   of the two numbers in the middle".
// - Microsoft Support, "Create a PivotTable to analyze worksheet data": select the cells,
//   Insert ► PivotTable, New Worksheet, OK; tick fields in the PivotTable Fields pane:
//   "non-numeric fields are added to Rows ... numeric fields are added to Values".
// - Google Docs Editors Help: SUMIFS(sum_range, criteria_range1, criterion1, ...);
//   COUNTIFS(criteria_range1, criterion1, ...); MEDIAN "returns the center value"; with
//   an even count it interpolates between the two center values. "Create & use pivot
//   tables": select the cells, Insert ► Pivot table, then Rows ► Add and Values ► Add in
//   the side panel.
import { SALES_CSV, TICKETS_CSV, parseCsv } from '../data';
import { svgChart } from '../../../engine/svgChart';

const READ = '2026-12-09';
const SRC = {
  excelSumifs: { title: 'Microsoft Support: SUMIFS function', url: 'https://support.microsoft.com/en-us/excel/functions/sumifs-function', checked: READ },
  excelCountifs: { title: 'Microsoft Support: COUNTIFS function', url: 'https://support.microsoft.com/en-us/excel/functions/countifs-function', checked: READ },
  excelMedian: { title: 'Microsoft Support: MEDIAN function', url: 'https://support.microsoft.com/en-us/excel/functions/median-function', checked: READ },
  excelPivot: { title: 'Microsoft Support: Create a PivotTable to analyze worksheet data', url: 'https://support.microsoft.com/en-us/excel/get-started/create-a-pivottable-to-analyze-worksheet-data', checked: READ },
  sheetsSumifs: { title: 'Google Docs Editors Help: SUMIFS function', url: 'https://support.google.com/docs/answer/3238496?hl=en', checked: READ },
  sheetsCountifs: { title: 'Google Docs Editors Help: COUNTIFS', url: 'https://support.google.com/docs/answer/3256550?hl=en', checked: READ },
  sheetsMedian: { title: 'Google Docs Editors Help: MEDIAN', url: 'https://support.google.com/docs/answer/3094025?hl=en', checked: READ },
  sheetsPivot: { title: 'Google Docs Editors Help: Create & use pivot tables', url: 'https://support.google.com/docs/answer/1272900?hl=en', checked: READ },
};

// ---------- the cleaned data, as Tutorial 3 leaves it ----------
const seen = new Set();
export const CLEAN = parseCsv(SALES_CSV).filter((r) => {
  const key = JSON.stringify(r);
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}).map((r) => ({
  ...r,
  region: r.region === 'Nroth' ? 'North' : r.region || 'Unknown',
  order_date: r.order_date === '03/15/2026' ? '2026-03-15' : r.order_date,
}));

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const MONTHS = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const REGIONS = ['North', 'South', 'Online', 'Unknown'];
const revenue = (month, region) => round(CLEAN
  .filter((r) => r.order_date.startsWith(month) && (!region || r.region === region))
  .reduce((s, r) => s + Number(r.revenue), 0), 2);

const minutes = parseCsv(TICKETS_CSV).map((r) => Number(r.minutes_to_first_reply));
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const tickets = parseCsv(TICKETS_CSV);
const yes = tickets.filter((r) => r.satisfied === 'Yes').length;
const no = tickets.filter((r) => r.satisfied === 'No').length;

// A short list for doing the median by hand
export const SEVEN = [5, 7, 8, 9, 12, 14, 95];

// Every figure the lesson quotes (course.test.js pins them)
export const FACTS = {
  orders: CLEAN.length,
  may: revenue('2026-05'),
  june: revenue('2026-06'),
  change: round(((revenue('2026-06') - revenue('2026-05')) / revenue('2026-05')) * 100),
  wrongChange: round(((revenue('2026-06') - revenue('2026-05')) / revenue('2026-06')) * 100),
  northMay: revenue('2026-05', 'North'),
  northJune: revenue('2026-06', 'North'),
  southMay: revenue('2026-05', 'South'),
  southJune: revenue('2026-06', 'South'),
  onlineMay: revenue('2026-05', 'Online'),
  onlineJune: revenue('2026-06', 'Online'),
  onlineShareJune: round((revenue('2026-06', 'Online') / revenue('2026-06')) * 100),
  replyMean: round(mean(minutes)),
  replyMedian: median(minutes),
  tickets: tickets.length,
  yes,
  answered: yes + no,
  satisfiedOfAnswers: round((yes / (yes + no)) * 100),
  satisfiedOfAll: round((yes / tickets.length) * 100),
  sevenMean: round(mean(SEVEN)),
  sevenMedian: median(SEVEN),
};

const F = FACTS;
const cell = (month, region) => {
  const v = revenue(month, region);
  return v ? money(v) : '-';
};
const MONTH_TABLE = [
  `| Month | ${REGIONS.join(' | ')} | Total |`,
  `|---|${REGIONS.map(() => '--:').join('|')}|--:|`,
  ...MONTHS.map((m, i) => `| ${MONTH_NAMES[i]} | ${REGIONS.map((r) => cell(m, r)).join(' | ')} | **${money(revenue(m))}** |`),
].join('\n');

const CHART = svgChart({
  type: 'bar',
  title: 'Sample Co. revenue by month, January to June 2026 (cleaned)',
  labels: MONTH_NAMES,
  values: MONTHS.map((m) => revenue(m)),
  prefix: '$',
});

const summaries = {
  slug: 'summaries',
  number: 4,
  title: 'Summaries: totals, averages, percentages, and what an average hides',
  situation: 'The data is clean. Now Dana\'s question gets its answer: is revenue down? A summary turns 64 rows into a few numbers someone can act on. Done well, it answers the question. Done carelessly (the wrong denominator, an average that hides the typical case) it answers it wrong, with confidence.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['totals and counts', 'percentage change', 'the denominator', 'median and average', 'checking an AI summary'],
  aws: [],
  overview: 'Answer "are sales down?" with totals and a percentage change, learn why the denominator decides the answer, see what an average hides, and correct an AI\'s summary.',
  steps: [
    {
      id: 'four-summaries',
      kind: 'read',
      title: 'Four numbers that summarise, and the one that compares',
      minutes: 7,
      body: `After Tutorial 3, \`sales.csv\` holds ${F.orders} clean orders. Four kinds of number summarise them:

| Summary | Answers | Example |
|---|---|---|
| **Count** | How many? | ${F.orders} orders |
| **Total** (sum) | How much altogether? | Revenue in June: ${money(F.june)} |
| **Average** (mean) | How much per item, if shared out evenly? | Total ÷ count |
| **Percentage** | What share, or how big a change? | Online's share of June revenue: ${F.onlineShareJune}% |

Here is the cleaned revenue by month and region (order 1017's region is Unknown, as flagged in Tutorial 3):

${MONTH_TABLE}

${CHART}

**Percentage change** compares two periods:

> change = (new − old) ÷ old × 100

The number you divide by is the **denominator**: the base you compare against. For "June compared with May", the base is May: (${money(F.june)} − ${money(F.may)}) ÷ ${money(F.may)} × 100 = **+${F.change}%**.

So, Dana: **revenue is not down overall; June is up ${F.change}% on May.** But the total hides the regions. North fell from ${money(F.northMay)} to ${money(F.northJune)}, and South from ${money(F.southMay)} to ${money(F.southJune)}. The rise came from Online, at ${F.onlineShareJune}% of June's revenue. For a stock decision, that split matters more than the total.

**A habit:** before you divide, say the denominator out loud. "Up ${F.change}% *on May*." "${F.onlineShareJune}% *of June's revenue*."`,
    },
    {
      id: 'work-it-out',
      kind: 'answer',
      title: 'Work it out: totals and a percentage change',
      minutes: 8,
      body: `Use the table above. A calculator is fine. Round percentages to one decimal place.

${MONTH_TABLE}`,
      questions: [
        {
          q: 'What was total revenue in **May**, in dollars?',
          answer: F.may,
          tolerance: 0.5,
          hint: 'Read it from the Total column.',
          explain: `${money(F.may)}, from the Total column for May (the duplicate is already gone).`,
        },
        {
          q: 'By what percentage did total revenue change from May to June?',
          answer: F.change,
          tolerance: 0.15,
          unit: '%',
          hint: '(June − May) ÷ May × 100. The base is May.',
          explain: `(${money(F.june)} − ${money(F.may)}) ÷ ${money(F.may)} × 100 = ${F.change}%. Up, not down.`,
        },
        {
          q: 'By how many dollars did **North\'s** revenue fall from May to June? Type the size of the fall, with no minus sign.',
          answer: round(F.northMay - F.northJune, 2),
          tolerance: 0.5,
          hint: 'North in May minus North in June.',
          explain: `${money(F.northMay)} − ${money(F.northJune)} = ${money(round(F.northMay - F.northJune, 2))}. The total rose while North fell.`,
        },
        {
          q: 'What share of June\'s revenue came from Online, as a percentage?',
          answer: F.onlineShareJune,
          tolerance: 0.15,
          unit: '%',
          hint: 'Online in June ÷ June\'s total × 100.',
          explain: `${money(F.onlineJune)} ÷ ${money(F.june)} × 100 = ${F.onlineShareJune}%.`,
        },
      ],
    },
    {
      id: 'average-hides',
      kind: 'read',
      title: 'What an average hides',
      minutes: 5,
      body: `Seven customers waited this many minutes for a first reply:

> ${SEVEN.join(', ')}

- The **average** (mean) is the total shared out evenly: ${SEVEN.join(' + ')} = ${SEVEN.reduce((a, b) => a + b, 0)}, divided by ${SEVEN.length} = **${F.sevenMean} minutes**.
- The **median** is the middle value once the numbers are in order. With seven numbers it is the 4th: **${F.sevenMedian} minutes**. With an even count, it is halfway between the two middle numbers.

Six of the seven waited 14 minutes or less, yet the average says about 21. One long wait (95 minutes) pulls the average up and barely moves the median. Data like this, with a few very large values, is called **skewed**. Waiting times, prices and salaries often are.

All ${F.tickets} tickets in \`tickets.csv\` show the same pattern: the average first reply is **${F.replyMean} minutes**, but the median is **${F.replyMedian} minutes**.

**Which to report?**
- For "what does a typical customer experience?", the **median**.
- For "how much in total?", or when values are spread evenly, the **average**.
- Often both, plus the worst case: "a median of ${F.replyMedian} minutes; the average is ${F.replyMean} because of a few long waits, the longest ${Math.max(...minutes)} minutes."`,
      sources: [SRC.excelMedian, SRC.sheetsMedian],
    },
    {
      id: 'median-by-hand',
      kind: 'answer',
      title: 'Average and median by hand',
      minutes: 4,
      body: `The same seven waits, in minutes: **${SEVEN.join(', ')}**. Then the last one is fixed: it was a data error, and the real wait was 15 minutes.`,
      questions: [
        {
          q: 'With the 95, what is the average, to one decimal place?',
          answer: F.sevenMean,
          tolerance: 0.1,
          unit: 'minutes',
          hint: `Add all seven, then divide by ${SEVEN.length}.`,
          explain: `${SEVEN.reduce((a, b) => a + b, 0)} ÷ ${SEVEN.length} = ${F.sevenMean}.`,
        },
        {
          q: 'With the 95, what is the median?',
          answer: F.sevenMedian,
          unit: 'minutes',
          hint: 'The numbers are already in order. Take the middle one.',
          explain: `The 4th of 7 is ${F.sevenMedian}.`,
        },
        {
          q: 'With 15 instead of 95, what is the median now?',
          answer: median([...SEVEN.slice(0, -1), 15]),
          unit: 'minutes',
          hint: 'Put the seven numbers in order again and take the middle one.',
          explain: `Still ${median([...SEVEN.slice(0, -1), 15])}. The median ignored the error, while the average dropped from ${F.sevenMean} to ${round(mean([...SEVEN.slice(0, -1), 15]))}.`,
        },
      ],
    },
    {
      id: 'denominator-check',
      kind: 'quiz',
      title: 'Check: the denominator decides',
      minutes: 5,
      questions: [
        {
          q: `${F.yes} customers said they were satisfied, ${F.answered - F.yes} said they were not, and ${F.tickets - F.answered} didn't answer. What share of the customers **who answered** were satisfied?`,
          options: [`${F.satisfiedOfAll}% (${F.yes} ÷ ${F.tickets})`, `${F.satisfiedOfAnswers}% (${F.yes} ÷ ${F.answered})`, `${round((F.answered / F.tickets) * 100)}% (${F.answered} ÷ ${F.tickets})`, 'It can\'t be worked out'],
          answer: 1,
          explain: `The question is about the customers who answered, so the denominator is ${F.answered}. Dividing by ${F.tickets} counts the ${F.tickets - F.answered} blanks as unhappy (Tutorial 2: a blank is "no answer").`,
        },
        {
          q: 'Sales went from 100 to 150, then back from 150 to 100. What are the two changes?',
          options: ['+50%, then −50%', '+50%, then −33.3%', '+33.3%, then −50%', '+50%, then −66.7%'],
          answer: 1,
          explain: 'The base changes: 50 ÷ 100 = +50%, then 50 ÷ 150 = −33.3%. The same 50 is a different percentage of a different base.',
        },
        {
          q: `Someone says June was "${F.wrongChange}% higher than May". What did they divide by?`,
          options: ['May', 'June', 'The total for the year', 'The number of orders'],
          answer: 1,
          explain: `(June − May) ÷ June gives ${F.wrongChange}%: the right difference over the wrong base. Compared with May, the base is May: ${F.change}%.`,
        },
        {
          q: `Reply times: average ${F.replyMean} minutes, median ${F.replyMedian}. What does that tell you?`,
          options: ['The data has an error', `A few long waits pull the average up; the typical customer waited about ${F.replyMedian} minutes`, 'Most customers waited over 20 minutes', 'Median and average should always match'],
          answer: 1,
          explain: 'When the average is well above the median, a few large values are pulling it. Report the median for the typical case, and say why the average is higher.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: its summary for Dana',
      minutes: 8,
      task: `A colleague gave an AI tool the cleaned sales and tickets and asked for "a short summary for my manager". **Four lines are wrong.** Mark them and choose why. Use the month table and the figures from this tutorial.`,
      reasons: ['Wrong denominator', 'Says something the numbers contradict', 'An average that hides the typical case'],
      lines: [
        { text: `Revenue in June was ${money(F.june)}, up from ${money(F.may)} in May.` },
        { text: `That is a rise of ${F.wrongChange}%.`, wrong: true, reason: 0, explain: `It divided by June. Compared with May, the base is May: (${money(F.june)} − ${money(F.may)}) ÷ ${money(F.may)} = ${F.change}%.` },
        { text: `North's revenue fell from ${money(F.northMay)} to ${money(F.northJune)}.` },
        { text: 'Every region grew in June, led by Online.', wrong: true, reason: 1, explain: 'North and South both fell. Only Online grew. A line like this, after the line about North, should make you stop and check.' },
        { text: `${F.satisfiedOfAll}% of the customers who answered the survey were satisfied (${F.yes} of ${F.tickets}).`, wrong: true, reason: 0, explain: `${F.tickets} is every ticket, including the ${F.tickets - F.answered} that didn't answer. Of those who answered, ${F.yes} of ${F.answered}: ${F.satisfiedOfAnswers}%.` },
        { text: `A typical customer waited ${Math.round(F.replyMean)} minutes for a first reply (the average).`, wrong: true, reason: 2, explain: `The average is pulled up by a few long waits. The typical customer, the median, waited ${F.replyMedian} minutes.` },
        { text: `Online brought in ${F.onlineShareJune}% of June's revenue.` },
      ],
      success: 'The AI wasn\'t lazy with the arithmetic. It chose the wrong base twice and the wrong kind of average once, and it said something its own previous line contradicts. Every one of those lines sounded reasonable. That is why "what did you divide by?" is the first question to ask any summary.',
    },
    {
      id: 'write-the-answer',
      kind: 'rewrite',
      title: 'Write the answer for Dana',
      minutes: 6,
      target: 'en',
      source: '**Dana:** Quick one: are sales down?',
      task: `Write Dana a two- or three-sentence answer with the right numbers. Say whether revenue is down overall, give the percentage change from May to June, and say what happened to North. Leave out the AI's ${F.wrongChange}% and its "every region grew".`,
      minWords: 20,
      mustUse: [
        { any: ['revenue', 'sales'], label: 'what is measured (revenue)' },
        { any: [`${F.change}*`, `${String(F.change).replace('.', ',')}*`, `${Math.round(F.change)}%`, `${Math.round(F.change)} percent`], label: `the change from May to June (${F.change}%)` },
        { any: ['up', 'rose', 'rise*', 'grew', 'grow*', 'higher', 'increase*', 'more', 'not down', "isn't down", "aren't down"], label: 'that revenue rose overall' },
        { any: ['north'], label: 'what happened to North' },
        { any: ['fell', 'fall*', 'down', 'drop*', 'lower', 'decline*', 'less'], label: 'that North fell' },
      ],
      avoid: [
        { any: [`${F.wrongChange}*`], why: 'That figure divides by June. Compared with May, divide by May.' },
        { any: ['down 65*', 'down by 65*', 'fell 65*', 'fell by 65*', 'drop* 65*', 'drop* by 65*', 'decrease* 65*', 'decrease* by 65*', 'decline* 65*', 'decline* by 65*'], why: `Revenue rose by ${F.change}% overall; it was North and South that fell.` },
        { any: ['every region', 'all regions grew', 'all regions rose'], why: 'North and South fell; only Online grew.' },
      ],
      model: `No, revenue is not down overall: June brought in ${money(F.june)}, up ${F.change}% on May's ${money(F.may)}. But North fell from ${money(F.northMay)} to ${money(F.northJune)} and South also fell; the rise came from Online, so the July order should follow the regions, not the total.`,
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da4-change', front: 'Percentage change', back: '(new − old) ÷ old × 100. The base is the period you compare against.', tags: ['percentages'], difficulty: 'easy' },
        { id: 'da4-denominator', front: 'The denominator', back: `The number you divide by: the base of a percentage. Say it out loud: "up ${F.change}% on May".`, tags: ['percentages'], difficulty: 'easy' },
        { id: 'da4-updown', front: '100 → 150 → 100', back: '+50%, then −33.3%. Same difference, different base.', tags: ['percentages'], difficulty: 'medium' },
        { id: 'da4-mean', front: 'Average (mean)', back: 'The total shared out evenly: sum ÷ count. Pulled by very large or small values.', tags: ['averages'], difficulty: 'easy' },
        { id: 'da4-median', front: 'Median', back: 'The middle value in order; with an even count, halfway between the two middle ones. Barely moved by a few extreme values.', tags: ['averages'], difficulty: 'easy' },
        { id: 'da4-skewed', front: 'Average well above the median', back: 'A few large values pull the average. Report the median for the typical case, and say why the average is higher.', tags: ['averages'], difficulty: 'medium' },
        { id: 'da4-total-hides', front: 'What a total can hide', back: 'Opposite moves underneath it: revenue up overall while two regions fell.', tags: ['summaries'], difficulty: 'medium' },
        { id: 'da4-blanks', front: 'Share of survey answers', back: 'Divide by the people who answered, not by everyone. Blanks are "no answer".', tags: ['percentages'], difficulty: 'medium' },
        { id: 'da4-ai', front: 'First question for any summary, yours or an AI\'s', back: '"What did you divide by?"', tags: ['check the AI'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: a summary tab',
      minutes: 30,
      body: `Open *Sample Co. analysis*. You'll summarise the **clean** tab from Tutorial 3 (order date in column B, region in C, revenue in G) and the **tickets** tab (minutes to first reply in F, satisfied in G). Make a new tab named **summary**. The formulas work the same in Excel and Google Sheets. (If your spreadsheet uses a comma for decimals, as in much of Europe and Latin America, it separates a formula's parts with \`;\` instead of \`,\`.)

**1. Revenue by month.** In A1 type *Month*, and in A2 and A3 type *May* and *June*. In B2, May's revenue:

\`\`\`text
=SUMIFS(clean!G:G, clean!B:B, ">="&DATE(2026,5,1), clean!B:B, "<"&DATE(2026,6,1))
\`\`\`

SUMIFS adds the first column (revenue) for the rows where every condition is met: here, a date on or after 1 May and before 1 June. \`DATE(2026,5,1)\` makes the date 1 May 2026, and \`">="&\` glues "on or after" to the front of it. In B3, June: the same with \`DATE(2026,6,1)\` and \`DATE(2026,7,1)\`. You should get ${money(F.may)} and ${money(F.june)}. If you get 0, check that column B holds real dates: \`=ISNUMBER(clean!B2)\` should say TRUE. FALSE means the dates came in as text, which SUMIFS can't compare with a date: import \`sales.csv\` again as in Start here, so the spreadsheet reads them as dates, and redo Tutorial 3's fixes.

**2. The change.** In B4: \`=(B3-B2)/B2\`, formatted as a percentage with one decimal place (a percentage format may show no decimals, or two, until you set one). It should read ${F.change}%.

**3. By region.** Add a condition pair for the region, for example North in May:

\`\`\`text
=SUMIFS(clean!G:G, clean!B:B, ">="&DATE(2026,5,1), clean!B:B, "<"&DATE(2026,6,1), clean!C:C, "North")
\`\`\`

Fill in North, South and Online for May and June. Count orders the same way, with **COUNTIFS** (the same conditions, with no column to add).

**4. Reply times.** \`=MEDIAN(tickets!F:F)\` and \`=AVERAGE(tickets!F:F)\`: ${F.replyMedian} and about ${F.replyMean}. Write next to them which one you'd report, and why.

**5. Satisfaction, with the right denominator.** \`=COUNTIFS(tickets!G:G, "Yes") / (COUNTIFS(tickets!G:G, "Yes") + COUNTIFS(tickets!G:G, "No"))\`: ${F.satisfiedOfAnswers}% of those who answered, with one decimal place.

**Optional, a pivot table:** a pivot table builds the same kind of summary for you: you pick a column to group by and a column to add up, and it makes the table. Select the clean data, then **Insert ► PivotTable** in Excel or **Insert ► Pivot table** in Google Sheets. Put *region* in Rows and *revenue* in Values. It adds up all six months, so the totals per region should read ${REGIONS.map((r) => `${r} ${money(MONTHS.reduce((t, m) => t + revenue(m, r), 0))}`).join(', ')} (${money(MONTHS.reduce((t, m) => t + revenue(m), 0))} in all). Unknown is order 1017, flagged in Tutorial 3.`,
      checklist: [
        `My summary tab shows May ${money(F.may)} and June ${money(F.june)}`,
        `It shows the change as +${F.change}%, with May as the base`,
        'It shows North, South and Online for May and June',
        `It reports the reply-time median (${F.replyMedian} minutes) and says why it beats the average here`,
        `It shows satisfaction as ${F.satisfiedOfAnswers}% of the customers who answered`,
      ],
      sources: [SRC.excelSumifs, SRC.sheetsSumifs, SRC.excelCountifs, SRC.sheetsCountifs, SRC.excelMedian, SRC.sheetsMedian, SRC.excelPivot, SRC.sheetsPivot],
    },
  ],
};

export default summaries;
