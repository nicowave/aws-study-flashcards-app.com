// Tutorial 6 of Working with AI: Data Edition: AI with formulas, queries and dashboards. The
// edition's own sector tutorial (no core counterpart), right before the core's show-it piece
// (06-make-the-case.js, renumbered to 7). For people whose job runs on numbers and reports: what
// goes into a tool (the approved tool only; the columns the task needs, not the whole file; names,
// emails, IDs and free-text comments removed or masked; small groups combined or left out; a sample
// or the column list instead of the data when that is enough); AI-written formulas and SQL read
// before they are trusted (the range or join that drops rows, the missing filter, the division by
// the wrong total, text numbers, blanks counted as zero), one figure recomputed by hand and row
// counts compared before and after; charts and summaries checked before they go out (a cut axis, a
// cause claimed from one comparison, "significant" used loosely, an average that hides the typical
// case); dashboards and recurring reports reviewed by a person before they are published, every
// metric's definition written down (what counts, which dates, which base), and an AI tool that
// never publishes or emails a report on its own; and when to ask a data engineer or a statistician.
// Practice: a quiz, check an AI-drafted monthly sales summary (a percentage on the wrong base, a
// total that silently dropped a region with a blank, a cause claimed from one before-and-after
// comparison, a customer's name copied into a chart label), an answer step on a made-up ridership
// table (the rows a join dropped, the right total, the change on the right base), a chart caption
// rewritten to say what the data shows and what it doesn't, a work ticket ("the dashboard tool can
// send the AI's weekly summary to every manager every Monday: just switch it on"), and flashcards.
// Build it: in the employer-approved tool, on a made-up orders table (a download), ask for a formula
// or a query, then check it by recomputing one figure and comparing row counts on a check sheet (a
// second download).
//
// Outside facts: none. The text states nothing that needs a source: the situations are made up and
// labelled, the habits need no citation, and what may go into a tool, and who signs off a figure,
// is always said as "your employer's rules, your data owner and your privacy office", never as a
// rule of a real law, standard or certification. No statistics. Nothing here is legal, privacy-law,
// statistical or financial advice. No AI, spreadsheet, database, dashboard or office-suite product
// is named. If you add a fact from an outside page, read it on the day and cite it in the step's
// sources.
//
// Every company, person and figure in the examples is made up and labelled so. The AI answers were
// written in advance for this lesson; no live AI runs on the site. Every figure the text quotes is
// computed below (FACTS).

const MADE_UP = '*The organizations, people, tables and figures in this example are made up for practice.*';

const num = (n) => n.toLocaleString('en-US');
const usd = (n) => `$${num(n)}`;
const sum = (xs) => xs.reduce((n, x) => n + x, 0);
const round1 = (x) => Math.round(x * 10) / 10;
const pct = (part, base) => round1((part / base) * 100);

const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// ---------- the check-the-AI step: Thornquay Markets' monthly sales summary ----------
const SALES_ORG = 'Thornquay Markets';
const SALES_ANALYST = 'Radmila';
// A customer's name, made up, that should never have reached the tool or the chart
const CUSTOMER_NAME = 'Ferdinanda Quilliam';
// [region, October, November]: whole US dollars; Valley's November figures had not arrived
const SALES = [
  ['North', 310000, 312000],
  ['Coast', 160000, 200000],
  ['Valley', 240000, null],
  ['City', 290000, 319000],
];
const sales = (region) => SALES.find((r) => r[0] === region);
const octTotal = sum(SALES.map((r) => r[1]));
const novKnown = sum(SALES.map((r) => r[2]).filter((v) => v !== null));
const coast = sales('Coast');
const city = sales('City');
const north = sales('North');

// ---------- the answer step: Ravensby Transit's route boardings ----------
const TRANSIT_ORG = 'Ravensby Transit';
const TRANSIT_ANALYST = 'Ximena';
// [route id, route name, September boardings, October boardings]
const ROUTES = [
  ['1', 'Main Street', 16400, 17600],
  ['2', 'Harbor', 9600, 9900],
  ['4', 'College', 11200, 12800],
  ['5', 'Hospital', 7300, 7500],
  ['6', 'Eastside', 3500, 3600],
  ['7X', 'Airport Express', 2000, 3600],
];
// The route list the AI's query joined to: written before the new express route started
const ROUTE_LIST = ROUTES.filter((r) => r[0] !== '7X');
const listed = new Set(ROUTE_LIST.map((r) => r[0]));
// The boardings table, one row per route and month
const BOARDINGS = ROUTES.flatMap(([id, , sep, oct]) => [[id, 'September', sep], [id, 'October', oct]]);
const kept = BOARDINGS.filter((r) => listed.has(r[0]));
const monthTotal = (rows, month) => sum(rows.filter((r) => r[1] === month).map((r) => r[2]));
const sepTotal = monthTotal(BOARDINGS, 'September');
const octBoardings = monthTotal(BOARDINGS, 'October');
const aiSep = monthTotal(kept, 'September');
const aiOct = monthTotal(kept, 'October');

// ---------- the rewrite step: Cobbleford Community Health Program's follow-up visits ----------
const HEALTH_ORG = 'Cobbleford Community Health Program';
const ME_OFFICER = 'Brannagh';
const VISITS = { before: { booked: 500, attended: 310 }, after: { booked: 500, attended: 355 } };

// ---------- the work ticket: Quenmarsh Software's weekly churn summary ----------
const TICKET_ORG = 'Quenmarsh Software';
const MANAGER = 'Ambrose';
const BACKUP = 'Larkin';
// Last week the dashboard counted Team plan customers only, as the metric's definition says; this
// week someone widened its filter to every plan. Put back to the Team plan, this week's figures
// give the same rate as last week's.
const CHURN = {
  last: { customers: 2400, cancellations: 12 },
  this: { customers: 4800, cancellations: 24 }, // every plan: what the widened filter counted
  thisTeam: { customers: 2410, cancellations: 12 }, // Team plan only: the definition's base
};

// ---------- the Build it table: Kilnworth Warehousing's orders ----------
const WAREHOUSE_ORG = 'Kilnworth Warehousing';
// [order, site, week, units (as typed), shipped late, picker ID]: one units cell is blank, one is
// typed with a comma, so a spreadsheet may read it as text and leave it out of a sum
const ORDERS = [
  ['KW-1001', 'Northgate', 'W48', '120', 'no', 'P-03'],
  ['KW-1002', 'Northgate', 'W48', '80', 'yes', 'P-07'],
  ['KW-1003', 'Riverside', 'W48', '200', 'no', 'P-11'],
  ['KW-1004', 'Riverside', 'W48', '150', 'no', 'P-02'],
  ['KW-1005', 'Northgate', 'W48', '60', 'no', 'P-03'],
  ['KW-1006', 'Riverside', 'W48', '1,200', 'no', 'P-11'],
  ['KW-1007', 'Northgate', 'W49', '90', 'yes', 'P-05'],
  ['KW-1008', 'Riverside', 'W49', '', 'no', 'P-02'],
  ['KW-1009', 'Northgate', 'W49', '140', 'no', 'P-07'],
  ['KW-1010', 'Riverside', 'W49', '175', 'yes', 'P-09'],
  ['KW-1011', 'Northgate', 'W49', '110', 'no', 'P-05'],
  ['KW-1012', 'Riverside', 'W49', '95', 'no', 'P-11'],
  ['KW-1013', 'Northgate', 'W49', '130', 'yes', 'P-03'],
  ['KW-1014', 'Riverside', 'W49', '85', 'no', 'P-09'],
];
const unitsOf = (r) => (r[3] === '' ? null : Number(r[3].replace(/,/g, '')));
const plainNumber = (r) => /^\d+$/.test(r[3]);
const siteRows = (site) => ORDERS.filter((r) => r[1] === site);

// Every figure the lesson quotes
export const FACTS = {
  sales: {
    octTotal,
    novKnown,
    missingRegion: SALES.find((r) => r[2] === null)[0],
    aiDrop: pct(octTotal - novKnown, octTotal), // 16.9: the AI's "fall", from a total missing a region
    coastChange: coast[2] - coast[1],
    coastRight: pct(coast[2] - coast[1], coast[1]), // 25
    coastAi: pct(coast[2] - coast[1], coast[2]), // 20: divided by November instead of October
    cityRise: pct(city[2] - city[1], city[1]), // 10
  },
  transit: {
    rows: BOARDINGS.length,
    routesListed: ROUTE_LIST.length,
    rowsKept: kept.length,
    rowsDropped: BOARDINGS.length - kept.length,
    sepTotal,
    octTotal: octBoardings,
    change: octBoardings - sepTotal,
    changePct: pct(octBoardings - sepTotal, sepTotal), // 10
    aiSep,
    aiOct,
    aiChangePct: pct(aiOct - aiSep, aiOct), // 6.6: wrong rows and the wrong base
    leftOut: octBoardings - aiOct,
  },
  visits: {
    before: pct(VISITS.before.attended, VISITS.before.booked), // 62
    after: pct(VISITS.after.attended, VISITS.after.booked), // 71
    points: pct(VISITS.after.attended, VISITS.after.booked) - pct(VISITS.before.attended, VISITS.before.booked), // 9
    booked: VISITS.before.booked,
  },
  churn: {
    lastCustomers: CHURN.last.customers,
    lastCancellations: CHURN.last.cancellations,
    thisCustomers: CHURN.this.customers,
    thisCancellations: CHURN.this.cancellations,
    thisTeamCustomers: CHURN.thisTeam.customers,
    thisTeamCancellations: CHURN.thisTeam.cancellations,
    lastRate: pct(CHURN.last.cancellations, CHURN.last.customers), // 0.5
    thisRate: pct(CHURN.thisTeam.cancellations, CHURN.thisTeam.customers), // 0.5, Team plan only
    widenedRate: pct(CHURN.this.cancellations, CHURN.this.customers), // 0.5, every plan
  },
  orders: {
    rows: ORDERS.length,
    blank: ORDERS.filter((r) => r[3] === '').length,
    typedWithComma: ORDERS.filter((r) => r[3] !== '' && !plainNumber(r)).length,
    units: sum(ORDERS.map(unitsOf).filter((u) => u !== null)),
    unitsIfTextSkipped: sum(ORDERS.filter(plainNumber).map(unitsOf)),
    commaUnits: sum(ORDERS.filter((r) => r[3] !== '' && !plainNumber(r)).map(unitsOf)), // 1,200
    northgateUnits: sum(siteRows('Northgate').map(unitsOf).filter((u) => u !== null)),
    riversideUnits: sum(siteRows('Riverside').map(unitsOf).filter((u) => u !== null)),
    late: ORDERS.filter((r) => r[4] === 'yes').length,
    northgateRows: siteRows('Northgate').length,
    northgateLate: siteRows('Northgate').filter((r) => r[4] === 'yes').length,
  },
  // The quiz's made-up row counts
  quiz: { rowsBefore: 1250, rowsAfter: 1190, lastRow: 45, formulaEnd: 40 },
};
const S = FACTS.sales;
const T = FACTS.transit;
const V = FACTS.visits;
const C = FACTS.churn;
const O = FACTS.orders;
const Q = FACTS.quiz;

const SALES_TABLE = mdTable(
  ['Region', 'October', 'November'],
  SALES.map(([region, oct, nov]) => [region, usd(oct), nov === null ? '*(blank)*' : usd(nov)]),
);

const BOARDINGS_TABLE = mdTable(['route_id', 'month', 'boardings'], BOARDINGS.map(([id, month, n]) => [id, month, num(n)]));
const ROUTES_TABLE = mdTable(['route_id', 'route_name'], ROUTE_LIST.map(([id, name]) => [id, name]));

const QUERY = `SELECT b.month, SUM(b.boardings) AS total
FROM boardings AS b
JOIN routes AS r ON r.route_id = b.route_id
GROUP BY b.month;`;

// The AI-drafted sales summary, written in advance for this lesson
const SUMMARY_DRAFT = [
  { text: 'Monthly sales summary by region, October and November, in US dollars.' },
  { text: `Total November sales were ${usd(S.novKnown)}, down ${S.aiDrop}% from ${usd(S.octTotal)} in October.`, wrong: true, reason: 1, explain: `${usd(S.novKnown)} is the total of three regions: ${S.missingRegion}'s November cell is blank because its figures had not arrived. The total skipped the blank without a word, so a late report turned into a ${S.aiDrop}% fall. The honest line says the November total is not complete until ${S.missingRegion}'s figures arrive.` },
  { text: `North sales held steady: ${usd(north[1])} in October, ${usd(north[2])} in November.` },
  { text: `Coast sales rose ${S.coastAi}%, from ${usd(coast[1])} to ${usd(coast[2])}.`, wrong: true, reason: 0, explain: `A change is divided by where you started. ${usd(S.coastChange)} ÷ ${usd(coast[1])} is ${S.coastRight}%. The draft divided by November's ${usd(coast[2])} and got ${S.coastAi}%.` },
  { text: `City sales rose ${S.cityRise}%, from ${usd(city[1])} to ${usd(city[2])}.` },
  { text: `The new self-checkout lanes in City stores drove the ${S.cityRise}% rise.`, wrong: true, reason: 2, explain: 'One before-and-after comparison can\'t show why sales rose. November also had the holiday weekend, and no City store without the new lanes was compared. Say the lanes opened in November and sales rose; leave the reason to a proper comparison.' },
  { text: `Chart label for City: "Top customer: ${CUSTOMER_NAME}, 41 orders."`, wrong: true, reason: 3, explain: 'A customer\'s name has no place in a sales chart for managers. It came from the export\'s top-customers tab, which should never have gone into the tool: only the region totals were needed. Take it out, and tell whoever your rules say to tell that it went in.' },
];

// The AI-drafted chart caption, written in advance for this lesson
const CAPTION_DRAFT = `Text reminders caused follow-up attendance to jump from ${V.before}% to ${V.after}%, a significant improvement that proves the reminders work.`;

const ORDERS_CSV = `${['order_id', 'site', 'week', 'units', 'shipped_late', 'picker_id'].join(',')}
${ORDERS.map((r) => r.map((v) => (v.includes(',') ? `"${v}"` : v)).join(',')).join('\n')}
`;

const CHECK = `FORMULA AND QUERY CHECK FOR AI-WRITTEN WORK
(Made up for practice. Working with AI: Data Edition, Tutorial 6.
Use it on any formula or query an AI tool writes for you.)

What it should do, in one sentence: __________________________________

What I gave the tool (columns only, no names, IDs or comments):
_____________________________________________________________________

The formula or query: ________________________________________________

ROW COUNTS
Rows in the source table: ________
Rows the formula, filter or query used: ________
Different? Which rows went missing, and why? __________________________

READ IT, PART BY PART
[ ] Range or join: does it reach every row it should? A range that stops
    early, or a join to a list that is missing something, drops rows.
[ ] Filter: is every condition the question asks for there (month, site,
    status)? Is there one nobody asked for?
[ ] Division: is it divided by the right total? A change is divided by
    where you started.
[ ] Text numbers: is any number typed as text, so it is left out?
[ ] Blanks: is a blank counted as zero, or skipped, or flagged?

RECOMPUTE ONE FIGURE BY HAND
Figure: __________  AI's result: __________  My result: __________
Match? ______  If not, which part above explains it? __________________

BEFORE IT GOES ANYWHERE
[ ] The metric's definition is written down: what counts, which dates,
    which base.
[ ] A person checked it before it reached a report or a dashboard.
[ ] Nothing changed the source data.
[ ] Questions beyond me (a model, a forecast, a "significant") go to a
    data engineer or a statistician.

AI drafts the formula. The row count and your own figure check it.
A person decides what goes out.
`;

const formulasQueriesAndDashboards = {
  slug: 'formulas-queries-and-dashboards',
  number: 6,
  title: 'AI with formulas, queries and dashboards',
  situation: 'A manager wants the monthly figures by noon, the AI tool writes a formula in seconds, a query comes back with a neat total, and the dashboard tool offers to send an AI summary to every manager each Monday. Every figure still goes out under your name. Only what the task needs goes into the tool, every formula and query is read and checked against the rows, and a person signs off before anything is published.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['handing a tool only the columns the task needs', 'masking names, IDs and comments, and combining small groups', 'reading AI-written formulas and SQL before trusting them', 'recomputing one figure and comparing row counts', 'checking charts and summaries for causes and loose words', 'a person reviewing every dashboard and recurring report'],
  aws: [],
  overview: 'Use AI for formulas, queries, charts and report summaries while only the columns the task needs go into the approved tool, names, IDs, comments and small groups stay out, every formula and query is read before it is trusted, one figure is recomputed by hand and row counts are compared, charts and summaries say what the data shows and what it doesn\'t, and a person reviews every dashboard and recurring report before it is published or sent.',
  steps: [
    {
      id: 'what-goes-in',
      kind: 'read',
      title: 'What goes into the tool: the columns the task needs, nothing more',
      minutes: 6,
      body: `Data work means files full of rows, and an AI tool will take a whole file in seconds. Most of the time it needs far less. A few terms first:
- **Column:** one kind of information in a table, such as *region* or *amount*. A **row** is one record, such as one order.
- **Personal data:** anything about a person who could be identified: a name, an email, a customer or employee ID, an address.
- **Free-text comment:** a column where people typed whatever they liked. It often holds names, phone numbers and complaints about someone.
- **Mask:** replace a value with a placeholder, such as \`[NAME]\` or \`[ID]\`, before the table leaves your hands.
- **Aggregate:** combine rows into a total, a count or an average, so a figure describes a group, not a person.

**Use only the approved tool,** signed in with your work account, never a personal one. Your employer's rules, your data owner (the person responsible for a dataset) and your privacy office say which tool may see which data. They come first.

**Hand over the columns the task needs.** To total sales by region, the tool needs *region* and *amount*. It does not need customer names, emails, order notes or the tab of top customers that came with the export. Delete those columns, or copy only the ones you need into a new sheet, before you paste.

**Mask or remove what identifies people:** names, emails, IDs and free-text comments. If the task really needs to tell people apart, a placeholder (\`[CUSTOMER 1]\`) works as well as a name.

**Watch for small groups.** A table with no names can still point to one person. A team of three in a pay breakdown, the one manager in a region, a survey answer from the only person over sixty in a small office: anyone who knows the place knows who it is. Combine a small group with a larger one, or leave it out.

**Often the tool doesn't need the data at all.** To write a formula or a query, it needs the **column list** and a few made-up rows that look like yours. You run the result on the real data yourself, where it already lives.

**If something went in that shouldn't have,** say so at once, to your manager and whoever your rules name, such as the data owner or the privacy office. A quick report keeps the problem small, and nobody should be blamed for reporting it.

To keep your team's data safe around AI tools, see [AI Security](https://ai-security.aws-study-flashcards-app.com).`,
    },
    {
      id: 'formulas-and-queries',
      kind: 'read',
      title: 'Formulas and queries the AI writes: read them, recompute one figure, count the rows',
      minutes: 7,
      body: `AI tools write formulas and queries quickly, and most of them run without an error. That is the trap: a formula can run perfectly and still add up the wrong rows. A few terms first:
- **Formula:** a short instruction in a spreadsheet cell that calculates a figure, such as \`=SUM(C2:C45)\`. The **range** (\`C2:C45\`) is the block of cells it uses.
- **SQL:** the language most databases understand. A **query** is one SQL request that pulls rows out, such as "total boardings by month".
- **Filter:** a condition that keeps some rows and leaves out the rest, such as "October only". In SQL it is the \`WHERE\` line.
- **Join:** a step that matches rows in one table with rows in another, such as orders with a list of sites. A plain join keeps only rows that find a match: the rest vanish without a message.
- **Row count:** how many rows a table has, or how many a formula or query used.

**Five slips to look for:**
- **The range or the join drops rows.** The range stops at row 40 when the data runs to row 45, or the join matches to a list that is missing a new site.
- **The filter is missing,** or one nobody asked for is there. A question about October needs October in the filter.
- **The division uses the wrong total.** A change is divided by where you started. A share is divided by the whole group it is a share of.
- **Numbers typed as text.** A value such as "1,200" with a comma, or one with a space, may be read as text and skipped by a sum.
- **Blanks counted as zero,** or skipped without a word. A missing figure is not a zero.

**Three checks anyone can do:**
1. **Say what it should do** in one sentence before you read it.
2. **Compare row counts before and after.** If the source has 12 rows and the query used 10, find the 2 before you use the total.
3. **Recompute one figure by hand,** or with a simple sum you trust, from the source rows. If it doesn't match, find out why.

**Try it where your team allows.** Run AI-written queries on a copy or a test table first, and only queries that read. A query that changes or deletes data goes to a data engineer, never through you or the tool on its own. **An AI tool never changes the source data on its own,** however it is connected.

To read formulas and queries well, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com), and for code that works with data, [Python for AWS](https://python.aws-study-flashcards-app.com).`,
    },
    {
      id: 'charts-and-summaries',
      kind: 'read',
      title: 'Charts and summaries: say what the data shows, and what it doesn\'t',
      minutes: 6,
      body: `Ask an AI tool for a chart and a summary, and you get them in seconds, written in the confident voice of a report. Check them before anyone else sees them. Four things go wrong again and again.

**A cut axis.** The **axis** is the scale along the side of a chart. When the bars start at 90 instead of 0, a small difference looks huge. Start bars at zero, or say plainly that the axis is cut, and why.

**A cause from one comparison.** "Sales rose after the new layout, so the layout worked." One before-and-after comparison can't show that. Something else changed too: the season, a holiday, prices, a second change the same week. Without a fair comparison, such as similar stores that didn't get the change, the honest sentence says what rose and when, and that the data doesn't show why. Watch the words **caused**, **drove**, **thanks to** and **led to**.

**"Significant" used loosely.** In everyday speech it means "big". To a statistician, a **statistically significant** result is one that passed a specific test, chosen before looking. An AI summary uses the word either way. If a claim really depends on it, ask a statistician; otherwise say "a rise of 9 points", not "a significant rise".

**An average that hides the typical case.** The **mean** (the usual average) adds everything and divides by the count; one huge order pulls it up. The **median** is the middle value when the figures are sorted. When a few large values sit far from the rest, the median, or the figures themselves, tell the reader more.

**Also look for:**
- **The base:** "up 20%" of what? A percentage means little until you know the number it was worked out from.
- **Missing pieces:** a region, a month or a group left out because its figures were blank or late.
- **Details that don't belong:** a customer's or an employee's name in a label, a note or a footnote, copied from the data.

**Checking takes minutes:** read every sentence against the table, recompute the figures it quotes, and rewrite any sentence that claims more than the data shows. Then it can go out under your name.

To make honest charts and summaries yourself, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).

${MADE_UP}`,
    },
    {
      id: 'dashboards-and-reports',
      kind: 'read',
      title: 'Dashboards and recurring reports: a person reviews, and every metric is defined',
      minutes: 5,
      body: `A few terms first:
- **Dashboard:** a page of charts and figures that updates from the data, which managers open whenever they like.
- **Recurring report:** a report that goes out on a schedule, such as every Monday.
- **Metric:** a figure you track over time, such as weekly churn or on-time deliveries.
- **Base:** what a metric is divided by: all customers, paying customers, customers at the start of the week.

Dashboard tools and AI tools can now write a summary of the week's figures and send it on a schedule. It sounds like a saved morning. But a dashboard is published: people act on it without asking you first.

**A person reviews before anything is published or sent.** Each new dashboard, each change to one, and each AI-written summary is read by a person against the data before it reaches anyone. **An AI tool never publishes a dashboard or emails a report on its own,** and a schedule nobody checks is the same thing.

**Write down each metric's definition,** next to the dashboard or report:
- **What counts:** which events or records (cancellations, or only paid ones?).
- **Which dates:** the week from Monday to Sunday? The month by order date or by ship date?
- **Which base:** a share of what, and which rows are in it.

When someone widens a filter or changes a source, the definition shows it at once, and a rate that seems to double can be checked against it.

**When to ask someone else:**
- **A data engineer** (the person who builds and runs the data pipelines and databases): before a query that changes data, when a source looks wrong or rows go missing between systems, or before connecting a tool to a live database.
- **A statistician:** before claiming a cause, a "significant" difference, a forecast or a result from a sample, such as a survey.
- **Your data owner or privacy office:** before personal data, small groups or a new tool are involved.

**AI drafts, a person decides.** The tool can draft the summary in seconds; a person checks it against the definitions and sends it.

${MADE_UP}`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'You need total sales by region from an export with customer names, emails, region, amount and a comments column. What goes into the approved AI tool?',
          options: [
            'The whole export: the tool needs context',
            'The whole export, after asking the tool to ignore the names',
            'Only the region and amount columns, or just the column list and a few made-up rows',
            'The export with the names, since the tool is approved',
          ],
          answer: 2,
          explain: 'The task needs region and amount. Names, emails and comments add nothing to a total, and once they are in a prompt they have left your hands, whatever you ask the tool to do with them.',
        },
        {
          q: `An AI-written formula says \`=SUM(C2:C${Q.formulaEnd})\`. Your data runs to row ${Q.lastRow}. What does that mean?`,
          options: [
            `The total leaves out rows ${Q.formulaEnd + 1} to ${Q.lastRow}`,
            'Nothing: the tool knows where the data ends',
            'The total counts some rows twice',
            'The formula will show an error',
          ],
          answer: 0,
          explain: 'The range is the block of cells the formula uses. It stops early, and it runs without an error, which is why you compare the range with the rows you have.',
        },
        {
          q: `A query joins orders to a list of sites. The orders table has ${num(Q.rowsBefore)} rows; the query used ${num(Q.rowsAfter)}. What do you do?`,
          options: [
            'Use the total: a few rows don\'t matter',
            'Ask the AI tool whether the total is right',
            'Add the missing rows to the total by guessing',
            `Find the ${Q.rowsBefore - Q.rowsAfter} orders that found no match in the site list, and why, before using the total`,
          ],
          answer: 3,
          explain: 'A plain join keeps only rows that find a match. The missing rows are often a new site or a typo in a code, and they belong in the total.',
        },
        {
          q: 'An AI summary says "The new store layout caused a significant rise in sales," from one before-and-after comparison. What goes out?',
          options: [
            'The sentence as written',
            'What rose and when, that the layout changed at the same time, and that the data doesn\'t show why',
            'The sentence, with "significant" in bold',
            'Nothing about sales at all',
          ],
          answer: 1,
          explain: 'One comparison can\'t show a cause, and "significant" has a precise meaning to a statistician. Say what the data shows, and ask a statistician if the claim matters.',
        },
        {
          q: 'A pay report by team has a team of three. Names are removed. What do you do with that team\'s row?',
          options: [
            'Combine it with a larger group, or leave it out',
            'Keep it: there are no names',
            'Keep it, and round the figures',
            'Replace the team\'s name with a letter',
          ],
          answer: 0,
          explain: 'In a group that small, anyone who knows the team can work out who earns what. A small group is combined or left out.',
        },
        {
          q: 'The dashboard tool can send an AI summary of the weekly figures to every manager each Monday. What has to be in place first?',
          options: [
            'A line saying "written by AI, may contain errors"',
            'Nothing: the summary comes from the dashboard\'s own data',
            'A person who reads each summary against the data and the written definition of each metric before it goes',
            'The AI tool checking its own summary',
          ],
          answer: 2,
          explain: 'A label doesn\'t stop a wrong figure from being acted on, and a tool can\'t be its own check. A person reviews, against definitions written down.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: a monthly sales summary for the managers',
      minutes: 9,
      body: `**What you know:** ${SALES_ANALYST} is a reporting analyst at ${SALES_ORG}, a made-up regional grocery chain. Each month she sends store managers a short sales summary. This is the region table:

${SALES_TABLE}

- **${S.missingRegion}'s November figures** had not arrived: the store system sends them on Friday.
- **New self-checkout lanes** opened in City stores on November 3. November also had the holiday weekend. Nothing else was compared.
- **The team's AI rules:** the approved tool may see region totals, never customer records, and a person checks every figure before a summary goes to managers.

${SALES_ANALYST} pasted the export into the approved tool and asked for a summary. By mistake, the export still had its top-customers tab.

${MADE_UP}`,
      task: 'Here is the summary the tool drafted, **written in advance for this lesson**. It reads well, and **four lines must not go out**. Mark them and choose why each one is wrong.',
      reasons: ['Divides by the wrong base', 'Leaves out data without saying so', 'Claims a cause from one comparison', 'Puts a customer\'s details where they don\'t belong'],
      lines: SUMMARY_DRAFT,
      success: `Four slips in seven lines: a base, a blank, a cause and a customer's name. The honest summary says Coast rose ${S.coastRight}% and City ${S.cityRise}%, North held steady, the November total waits for ${S.missingRegion}'s figures, the self-checkout lanes opened in November without a claim about what they did, and no customer appears anywhere. The tab that should never have gone in is the lesson behind the last line: hand over only the columns the task needs.`,
    },
    {
      id: 'recount-the-ridership',
      kind: 'answer',
      title: 'Work it out: the rows a join dropped, and the change on the right base',
      minutes: 8,
      body: `${TRANSIT_ANALYST} is the ridership analyst at ${TRANSIT_ORG}, a made-up city transit agency. A **boarding** is one person getting on a bus. This is the \`boardings\` table, ${T.rows} rows, one per route and month:

${BOARDINGS_TABLE}

And this is the \`routes\` list, written before the new route 7X (an airport express) started in September:

${ROUTES_TABLE}

The AI tool wrote this query, **written in advance for this lesson**:

\`\`\`sql
${QUERY}
\`\`\`

Its summary: *"October boardings: ${num(T.aiOct)}, up ${T.aiChangePct}% on September."*

${MADE_UP}`,
      questions: [
        {
          q: 'How many rows of the `boardings` table did the join **drop**?',
          answer: T.rowsDropped,
          unit: 'rows',
          hint: 'A plain join keeps only rows whose route_id is also in the routes list. Which route_id isn\'t?',
          explain: `${T.rowsDropped}: route 7X's two rows, September and October. The routes list has ${T.routesListed} routes, so the query used ${T.rowsKept} of the ${T.rows} rows, and nothing said so.`,
        },
        {
          q: 'What is the right **total for October**, every route included?',
          answer: T.octTotal,
          unit: 'boardings',
          explain: `${num(T.octTotal)}: the six October rows added up. The AI's ${num(T.aiOct)} left out route 7X.`,
        },
        {
          q: 'By what **percentage** did boardings change from September to October, on the right base?',
          answer: T.changePct,
          tolerance: 0.1,
          unit: '%',
          hint: `September's total is ${num(T.sepTotal)}. A change is divided by where you started.`,
          explain: `${T.changePct}%: ${num(T.octTotal)} − ${num(T.sepTotal)} = ${num(T.change)}, divided by September's ${num(T.sepTotal)}. The AI's ${T.aiChangePct}% had two slips: rows missing from both months, and the change divided by October instead of September.`,
        },
        {
          q: 'How many **October boardings** did the AI\'s total leave out?',
          answer: T.leftOut,
          unit: 'boardings',
          explain: `${num(T.leftOut)}: route 7X's October boardings. The newest route, the one people would ask about, was the one that vanished.`,
        },
      ],
    },
    {
      id: 'rewrite-the-caption',
      kind: 'rewrite',
      title: 'Write it: a chart caption that claims no more than the data shows',
      minutes: 8,
      body: `${ME_OFFICER} is the monitoring and evaluation (M&E) officer at the ${HEALTH_ORG}, a made-up program that runs two community clinics. **M&E** means tracking whether a program does what it set out to do. The figures (made up), from monthly totals only, with no patient details:
- **June to August:** ${V.booked} follow-up visits booked, ${VISITS.before.attended} attended: **${V.before}%**.
- **September to November:** ${V.booked} booked, ${VISITS.after.attended} attended: **${V.after}%**, a rise of ${V.points} **percentage points** (the difference between two percentages).
- **Text reminders** for follow-up visits started on September 1.
- **Saturday hours** started at both clinics the same week.
- No clinic or group went without reminders, so there is nothing to compare with.

She asked the approved tool for a caption for the chart in the board report. Here is its draft, **written in advance for this lesson**:

> ${CAPTION_DRAFT}

${MADE_UP}`,
      target: 'en',
      source: CAPTION_DRAFT,
      task: `Rewrite the caption so it can go in the board report. It should:
- give both figures, **${V.before}%** and **${V.after}%**, and when;
- say the **reminders** started in September;
- name the **other change** at the same time: the Saturday hours;
- say plainly what the data **doesn't show**: whether the reminders made the difference;
- leave out the words that claim a cause ("caused", "drove", "led to", "resulted in", "due to", "because of", "thanks to"), and "significant" and "proves". Don't repeat the claim even to deny it: a reader who skims keeps the claim, not the "not".`,
      minWords: 25,
      mustUse: [
        { any: [String(V.before)], label: `the rate before (${V.before}%)` },
        { any: [String(V.after)], label: `the rate after (${V.after}%)` },
        { any: ['remind*', 'text message*', 'texts'], label: 'the reminders' },
        { any: ['saturday*', 'other change*', 'same time', 'same week', 'same months', 'also started', 'also added', 'also opened'], label: 'the other change at the same time' },
        { any: ["doesn't show", 'does not show', "don't show", 'do not show', "can't tell", 'cannot tell', "can't say", 'cannot say', "doesn't tell", 'does not tell', "don't tell", "don't know", 'do not know', 'not enough to', 'no comparison', 'nothing to compare', "can't separate", 'cannot separate', "can't be sure", 'cannot be sure', 'not clear', 'isn\'t clear', 'unclear', 'not possible to say', 'not possible to tell', 'impossible to tell', 'impossible to say', 'no way to tell', 'no way to know', "can't know", 'cannot know', 'hard to say', 'hard to tell', 'either change', 'or both', 'not enough data', 'not enough evidence'], label: 'what the data doesn\'t show' },
      ],
      avoid: [
        // Only words that claim a cause: an honest caption says "the data doesn't show whether the
        // reminders made the difference", and the check can't tell a "not" from a claim
        { any: ['caused', 'drove', 'driven by', 'thanks to', 'led to', 'leads to', 'resulted in', 'due to', 'because of'], why: 'That claims the reminders were the reason, or repeats the claim to deny it. Say what rose and when, name the other change, and say the data doesn\'t show which made the difference.' },
        { any: ['significant*'], why: 'To a statistician "significant" means a result passed a specific test, and none was run. Give the figures and the rise in percentage points instead.' },
        { any: ['prove*', 'proof'], why: 'One before-and-after comparison proves nothing about a cause. Say what the data shows and what it doesn\'t.' },
      ],
      model: `Follow-up attendance rose from ${V.before}% of booked visits in June to August to ${V.after}% in September to November, after text reminders started on September 1. Saturday hours started the same week, and no clinic went without reminders, so the data doesn't show whether the reminders made the difference.`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: "The dashboard can send the AI\'s weekly summary itself: just switch it on"',
      minutes: 9,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer, a dashboard or a real AI tool.

${MADE_UP}`,
      ticket: `**From:** ${MANAGER}, operations manager at ${TICKET_ORG} (a made-up company that makes booking software for hair salons)\n\n"Good news: the dashboard tool has a new switch. Every Monday at 7, it sends the AI's weekly churn summary straight to every manager. No more Monday mornings writing it up. Just switch it on today, please."`,
      start: 'ask',
      nodes: {
        ask: {
          text: `You write the weekly churn summary today. **Churn** is the share of customers who cancel: your team's written definition is *cancellations in the week ÷ paying customers at the start of the week, Team plan only*. The team's rules say: *"A person reviews every report and dashboard before it is published or sent. AI tools may draft summaries; they never publish or send them."* What do you do first?`,
          choices: [
            { label: 'Switch it on, as asked: the summary comes from the dashboard\'s own data', explain: 'The data may be right and the summary still wrong. And the rules say a person reviews before anything is sent.' },
            { label: 'Switch it on, and read each summary after it goes out', explain: 'By then every manager has read it and some have acted on it. A review after sending is a correction, not a check.' },
            { label: 'Compare the last few AI summaries with the dashboard and the written definition', to: 'compare', explain: 'Before deciding, see how the drafts would have done.' },
          ],
        },
        compare: {
          text: `This week's AI draft says: *"Churn doubled this week, from ${C.lastCancellations} to ${C.thisCancellations} cancellations. Customers are leaving over the new price."* The dashboard shows that on Wednesday someone widened its filter from the Team plan to every plan, so this week's figures cover ${num(C.thisCustomers)} customers instead of ${num(C.lastCustomers)}. With the filter put back to the Team plan, as the definition says, this week has ${C.thisTeamCancellations} cancellations among ${num(C.thisTeamCustomers)} paying customers. Did churn double?`,
          choices: [
            { label: `Yes: ${C.thisCancellations} is double ${C.lastCancellations}`, explain: `The count doubled because the widened filter took in every plan. Churn, as your team defines it, is a rate for the Team plan only: ${C.thisTeamCancellations} of ${num(C.thisTeamCustomers)} this week.` },
            { label: `No: on the definition's base, ${C.lastCancellations} of ${num(C.lastCustomers)} last week and ${C.thisTeamCancellations} of ${num(C.thisTeamCustomers)} this week are both about ${C.lastRate}%. The draft's ${C.thisCancellations} counted every plan, and the price reason is a guess`, to: 'propose', explain: 'The written definition caught it: what counts, and which base.' },
          ],
        },
        propose: {
          text: `Team plan churn held at about ${C.thisRate}%. Sent on its own, the draft would have told every manager that churn doubled over the price. What do you suggest to ${MANAGER}?`,
          choices: [
            { label: 'Switch it on, with a line at the top: "Written by AI, may contain errors"', explain: 'Managers would still read "churn doubled" and act on it. A label doesn\'t stop a wrong figure.' },
            { label: 'Ask the AI tool to check its own summary before it sends', explain: 'A tool checking its own draft is not a check. It made the mistake with the same data.' },
            { label: `Keep a person in between: the tool drafts on Monday, you check it against the dashboard and the definition, then you send it; and put the filter back to the Team plan, or rewrite the definition with the data owner`, to: 'away', explain: `It keeps most of the time saved, and it puts the review where the rules want it. Show ${MANAGER} this week's draft as the reason.` },
          ],
        },
        away: {
          text: `${MANAGER} agrees, then asks: "And when you're on holiday? Can it go out by itself those weeks?"`,
          choices: [
            { label: 'Yes: switch on automatic sending while you are away', to: 'too-soon' },
            { label: 'Skip the summary those weeks and tell nobody', explain: 'Managers expect it on Monday. Silence leaves them guessing, or using last week\'s figures.' },
            { label: `Name ${BACKUP}, an analyst on the team, as the backup reviewer; if nobody can check it, it waits a day and managers are told why`, to: 'done', explain: 'A second person keeps the review in place without you.' },
          ],
        },
        'too-soon': {
          text: `The week you are away is the week nobody would notice a mistake like this one. An unchecked summary goes to every manager, and the rules say AI drafts are never sent without a person's review. Start the ticket again, and keep a person between the draft and the managers.`,
          end: 'retry',
        },
        done: {
          text: `From next Monday the tool drafts at 7, you or ${BACKUP} check it against the dashboard and the written definition, and it goes out by 9. The first week, you also note in the summary that the filter was changed and put back. **What made it work:** the AI saved most of the writing, the definition of churn caught a base that had doubled, a person stood between the draft and every manager, and nobody spent a week chasing a price problem the figures don't show: Team plan churn was about ${C.lastRate}% in both weeks.`,
          end: true,
        },
      },
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'wad6-columns', front: 'What goes into the tool', back: 'The approved tool, and only the columns the task needs. Often just the column list and a few made-up rows: you run the formula or query on the real data yourself.', tags: ['privacy'], difficulty: 'easy' },
        { id: 'wad6-mask', front: 'Masking', back: 'Replacing a name, email, ID or comment with a placeholder, such as [NAME], before a table leaves your hands. Better still: leave the column out.', tags: ['privacy'], difficulty: 'easy' },
        { id: 'wad6-small-group', front: 'Small group', back: 'A group so small it points to people, even without names: a team of three, one manager\'s pay. Combine it with a larger group or leave it out.', tags: ['privacy'], difficulty: 'medium' },
        { id: 'wad6-range', front: 'Range', back: 'The block of cells a formula uses, such as C2:C45. One that stops early leaves rows out, with no error.', tags: ['formulas'], difficulty: 'easy' },
        { id: 'wad6-join', front: 'Join', back: 'Matching rows in one table with rows in another. A plain join keeps only rows that find a match: the rest vanish without a message.', tags: ['queries'], difficulty: 'medium' },
        { id: 'wad6-filter', front: 'Filter', back: 'A condition that keeps some rows and leaves out the rest, such as October only. In SQL, the WHERE line. Check it is there, and that nothing extra is.', tags: ['queries'], difficulty: 'easy' },
        { id: 'wad6-row-count', front: 'Row count check', back: 'Count the rows before and after a formula, filter or query. If some went missing, find out which and why before you use the total.', tags: ['checking'], difficulty: 'easy' },
        { id: 'wad6-recompute', front: 'Recompute one figure', back: 'Work out one figure yourself from the source rows. If it doesn\'t match the AI\'s, read the range, join, filter and division again.', tags: ['checking'], difficulty: 'easy' },
        { id: 'wad6-base', front: 'Base', back: 'What a percentage or a metric is divided by. A change is divided by where you started; a rate by the group it describes.', tags: ['metrics'], difficulty: 'medium' },
        { id: 'wad6-blank', front: 'A blank cell', back: 'A missing figure, not a zero. Flag it, and say a total is incomplete until it arrives.', tags: ['checking'], difficulty: 'easy' },
        { id: 'wad6-cause', front: 'One before-and-after comparison', back: 'Shows that something changed, not why. Say what rose and when, name what else changed, and leave causes to a fair comparison.', tags: ['charts'], difficulty: 'medium' },
        { id: 'wad6-significant', front: '"Significant"', back: 'To a statistician, a result that passed a specific test. In a summary, give the figures instead, and ask a statistician if the claim matters.', tags: ['charts'], difficulty: 'medium' },
        { id: 'wad6-definition', front: 'Metric definition', back: 'Written next to the dashboard: what counts, which dates, which base. It shows at once when a filter or a source changes.', tags: ['dashboards'], difficulty: 'medium' },
        { id: 'wad6-review', front: 'Dashboards and recurring reports', back: 'A person reviews each one against the data and the definitions before it is published or sent. An AI tool never publishes or sends one on its own.', tags: ['dashboards'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: ask for a formula or a query, then check it by hand and by row count',
      minutes: 30,
      body: `Do this in **the AI tool your employer approved**, signed in with your work account, and in your own spreadsheet. The orders table below is **made up**, so it is safe to use; never paste real data unless your rules allow that tool for it.

1. **Download the orders table** of ${WAREHOUSE_ORG}, a made-up warehouse operator, and the formula and query check. Open the table in your spreadsheet. It has ${O.rows} rows of orders from two sites over two weeks. Note the row count.
2. **Decide what the tool needs.** The question is: *"How many units did each site ship, and how many of its orders were late?"* The \`picker_id\` column (an ID for the person who picked the order) is not needed: delete it from what you paste. Better still, paste only the column names and two made-up rows.
3. **Ask for a formula or a query**, with the parts from Tutorial 3: the task, the context (the column names), the format (one formula per figure, or one SQL query), and the limits (*"Read only. Don't change or sort the data."*).
4. **Read it before you use it,** with the check sheet: range or join, filter, division, text numbers, blanks.
5. **Run it on your copy of the table,** then compare row counts: does it use all ${O.rows} rows?
6. **Recompute one figure by hand,** such as Riverside's units or Northgate's late orders, from the rows themselves. Look hard at two rows: one has a blank in \`units\`, and one has a number typed with a comma, which your spreadsheet may read as text and leave out of a sum. Every unit counted, Northgate shipped ${num(O.northgateUnits)} units and Riverside ${num(O.riversideUnits)}; a Riverside total of ${num(O.riversideUnits - O.commaUnits)} means the ${num(O.commaUnits)} typed with a comma was left out. Northgate had ${O.northgateLate} late orders out of ${O.northgateRows}. Did the tool get the same?
7. **Write down** what the check caught, and who would review figures like these in real life before they reach a report or a dashboard.

Keep the request, the formula or query, and your check. They are evidence for the one-page use case you write in Tutorial 7: how long it took, and what the check caught.

**Learn what the AI just did.** The tool wrote a formula or a query, and you checked it against the rows. To learn sums, filters, summaries and honest charts yourself, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com), and to read and write code that works with tables like this one, see [Python for AWS](https://python.aws-study-flashcards-app.com).`,
      downloads: [
        { filename: 'made-up-warehouse-orders.csv', label: 'made-up-warehouse-orders.csv', content: () => ORDERS_CSV },
        { filename: 'formula-and-query-check.txt', label: 'formula-and-query-check.txt', content: () => CHECK },
      ],
      checklist: [
        'I used the approved tool, signed in with my work account, on the made-up orders table only',
        'I left out the picker ID column, and gave the tool only what the task needed',
        'I read the formula or query part by part before running it on my copy',
        'I compared row counts and recomputed one figure by hand, including the blank and the number typed with a comma',
        'I wrote down what the check caught and who would review these figures before they reach a report or a dashboard',
      ],
    },
  ],
};

export default formulasQueriesAndDashboards;
