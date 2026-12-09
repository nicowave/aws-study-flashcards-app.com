// Tutorial 5: charts that tell the truth. Pick the chart from the question (line for
// change over time, sorted bars to compare, a pie only for a few parts of one whole),
// then the three tricks that make a chart lie without a wrong number: a cut axis on
// bars, a chart type that doesn't fit the data, and unsorted bars. Then measure how
// much a cut axis exaggerates, check an AI's chart and caption, and write a chart
// title as a sentence.
//
// Facts read on 2026-12-09 (cited in the steps' sources):
// - Microsoft Support, "Create a chart from start to finish": select the data, then
//   Insert > Recommended Charts; "Select the vertical or horizontal axis to view the
//   respective options in the task pane". Line charts "are therefore ideal for showing
//   trends in data at equal intervals, like months, quarters, or fiscal years"; bar
//   charts "illustrate comparisons among individual items".
// - Microsoft Support, "Available chart types in Office": consider a pie chart when you
//   have only one data series, none of the values are negative, almost none are zero,
//   and "no more than seven categories, all of which represent parts of the whole pie";
//   Excel offers 3-D pie, column and bar charts.
// - Google Docs Editors Help, "Add & edit a chart or graph": select the cells, Insert >
//   Chart; Setup > Chart type; Customize > Chart & axis titles > Title text.
//   "Edit your chart's axes": Customize > Vertical axis, where you can "set min or max
//   values". "Types of charts & graphs": a line chart for "trends or data over a time
//   period", a bar chart "to show the difference between the data points", a pie chart
//   for "proportions of a whole".
import { SALES_CSV, TICKETS_CSV, parseCsv } from '../data';
import { svgChart } from '../../../engine/svgChart';

const READ = '2026-12-09';
const SRC = {
  excelCreate: { title: 'Microsoft Support: Create a chart from start to finish', url: 'https://support.microsoft.com/en-us/office/create-a-chart-from-start-to-finish-0baf399e-dd61-4e18-8a73-b3fd5d5680c2', checked: READ },
  excelTypes: { title: 'Microsoft Support: Available chart types in Office', url: 'https://support.microsoft.com/en-us/office/available-chart-types-in-office-a6187218-807e-4103-9e0a-27cdb19afb90', checked: READ },
  sheetsChart: { title: 'Google Docs Editors Help: Add & edit a chart or graph', url: 'https://support.google.com/docs/answer/63824?hl=en', checked: READ },
  sheetsAxes: { title: 'Google Docs Editors Help: Edit your chart\'s axes', url: 'https://support.google.com/docs/answer/9085334?hl=en', checked: READ },
  sheetsTypes: { title: 'Google Docs Editors Help: Types of charts & graphs in Google Sheets', url: 'https://support.google.com/docs/answer/190718?hl=en', checked: READ },
};

// ---------- the cleaned data, as Tutorial 3 leaves it ----------
const seen = new Set();
const CLEAN = parseCsv(SALES_CSV).filter((r) => {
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
const sum = (rows) => round(rows.reduce((s, r) => s + Number(r.revenue), 0), 2);

const MONTHS = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const byMonth = MONTHS.map((m) => sum(CLEAN.filter((r) => r.order_date.startsWith(m))));
const regionTotal = (region, month = '') => sum(CLEAN.filter((r) => r.region === region && r.order_date.startsWith(month)));

const PRODUCTS = [...new Set(CLEAN.map((r) => r.product))];
const productTotals = PRODUCTS.map((p) => ({ p, v: sum(CLEAN.filter((r) => r.product === p)) }));
const sorted = [...productTotals].sort((a, b) => b.v - a.v);

// Satisfaction of those who answered, by ticket priority (Tutorial 4's denominator)
const tickets = parseCsv(TICKETS_CSV);
const PRIORITIES = ['Low', 'Normal', 'High'];
const satisfaction = (priority) => {
  const rows = tickets.filter((t) => t.priority === priority);
  const yes = rows.filter((t) => t.satisfied === 'Yes').length;
  const no = rows.filter((t) => t.satisfied === 'No').length;
  return { n: rows.length, yes, answered: yes + no, pct: round((yes / (yes + no)) * 100) };
};
const SAT = Object.fromEntries(PRIORITIES.map((p) => [p, satisfaction(p)]));

const medianOf = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const CHANNELS = ['Chat', 'Email', 'Phone'];
const replyMedian = (c) => medianOf(tickets.filter((t) => t.channel === c).map((t) => Number(t.minutes_to_first_reply)));

// Where the cut axis starts in the lesson's examples
const CUT = 3000;
const SAT_CUT = 74;

// Every figure the lesson quotes (course.test.js pins them)
export const FACTS = {
  north: regionTotal('North'),
  south: regionTotal('South'),
  online: regionTotal('Online'),
  cut: CUT,
  northAboveCut: round(regionTotal('North') - CUT, 2),
  southAboveCut: round(regionTotal('South') - CUT, 2),
  looksTimes: round((regionTotal('South') - CUT) / (regionTotal('North') - CUT)),
  southMorePct: round(((regionTotal('South') - regionTotal('North')) / regionTotal('North')) * 100),
  may: byMonth[4],
  june: byMonth[5],
  change: round(((byMonth[5] - byMonth[4]) / byMonth[4]) * 100),
  topProduct: sorted[0].p,
  topProductRevenue: sorted[0].v,
  products: PRODUCTS.length,
  satLow: SAT.Low.pct,
  satNormal: SAT.Normal.pct,
  satHigh: SAT.High.pct,
  highTickets: SAT.High.n,
  highAnswered: SAT.High.answered,
  satCut: SAT_CUT,
  satLooksTimes: round((SAT.Low.pct - SAT_CUT) / (SAT.High.pct - SAT_CUT)),
};
const F = FACTS;
const pct = (n) => `${n.toFixed(1)}%`;

// ---------- the charts ----------
const LINE_MONTHS = svgChart({ type: 'line', title: 'Sample Co. revenue by month, January to June 2026', labels: MONTH_NAMES, values: byMonth, prefix: '$' });
const BAR_PRODUCTS_SORTED = svgChart({ type: 'hbar', title: 'Revenue by product, January to June 2026, biggest first', labels: sorted.map((x) => x.p), values: sorted.map((x) => x.v), prefix: '$' });
const BAR_PRODUCTS_UNSORTED = svgChart({ type: 'hbar', title: 'Revenue by product, January to June 2026, in the order the data lists them', labels: productTotals.map((x) => x.p), values: productTotals.map((x) => x.v), prefix: '$' });
const juneRegions = ['Online', 'South', 'North'].map((r) => regionTotal(r, '2026-06'));
const PIE_JUNE = svgChart({ type: 'pie', title: 'June 2026 revenue by region', labels: ['Online', 'South', 'North'], values: juneRegions, prefix: '$' });
const PIE_MONTHS = svgChart({ type: 'pie', title: 'Revenue by month as slices of a pie', labels: MONTH_NAMES, values: byMonth, prefix: '$', width: 300 });
const regionsSpec = { title: 'Revenue by region, January to June 2026 (order 1017, region Unknown, $92, not shown)', labels: ['North', 'South', 'Online'], values: [F.north, F.south, F.online], prefix: '$' };
const BAR_REGIONS = svgChart({ type: 'bar', ...regionsSpec, labels: ['South', 'Online', 'North'], values: [F.south, F.online, F.north] });
const BAR_NORTH_SOUTH_CUT = svgChart({ type: 'bar', title: 'North and South revenue, January to June 2026, axis starting at $3,000', labels: ['North', 'South'], values: [F.north, F.south], prefix: '$', yMin: CUT, width: 280 });
const BAR_NORTH_SOUTH = svgChart({ type: 'bar', title: 'North and South revenue, January to June 2026, axis starting at $0', labels: ['North', 'South'], values: [F.north, F.south], prefix: '$', width: 280 });
const SAT_CUT_CHART = svgChart({ type: 'bar', title: 'Satisfied customers by ticket priority, axis starting at 74%', labels: PRIORITIES, values: PRIORITIES.map((p) => SAT[p].pct), suffix: '%', decimals: 1, yMin: SAT_CUT, width: 320 });
const PIE_MEDIANS = svgChart({ type: 'pie', title: 'Median minutes to first reply, by channel, as slices of a pie', labels: CHANNELS, values: CHANNELS.map(replyMedian), suffix: ' min', width: 300 });
const LINE_REGIONS = svgChart({ type: 'line', ...regionsSpec, title: 'Revenue by region, January to June 2026, drawn as a line' });

const honestCharts = {
  slug: 'honest-charts',
  number: 5,
  title: 'Charts that tell the truth',
  situation: `Dana wants the numbers "on one slide". A chart can show in a second what a table takes a minute to read. It can also mislead with every number right: a cut axis, the wrong kind of chart, bars in a random order. This tutorial is about choosing the chart from the question, and spotting the tricks, yours or an AI's.`,
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['choosing a chart', 'axes that start at zero', 'sorted bars', 'titles that say the finding', 'checking an AI chart'],
  aws: [],
  overview: 'Choose the chart from the question, spot a cut axis, a chart that doesn\'t fit its data and unsorted bars, measure how much a cut axis exaggerates, check an AI\'s chart, and title a chart with its finding.',
  steps: [
    {
      id: 'pick-the-chart',
      kind: 'read',
      title: 'Start from the question, then pick the chart',
      minutes: 7,
      body: `A chart answers one question. Name the question first, and the chart nearly picks itself:

| The question | The chart | Why |
|---|---|---|
| How did it change over time? | **Line** | Time runs left to right, and the line shows the direction |
| Which is bigger, and by how much? | **Bar** (or column), **sorted** | Lengths that start from the same line are easy to compare |
| What share of one whole? | **Pie**, but only for a few parts | The slices must add up to a whole that means something |
| What exactly is the number? | **A table** | A chart shows shape; a table shows the exact figures |

**Change over time:** revenue by month, as a line.

${LINE_MONTHS}

**Compare:** revenue by product. Sorted biggest first, the order *is* the answer: ${F.topProduct} leads.

${BAR_PRODUCTS_SORTED}

**Share of a whole:** June's revenue by region. Three parts that add up to all of June: a pie works.

${PIE_JUNE}

Excel's help says to consider a pie only when there is one series of numbers, none negative, almost none zero, and **no more than seven** parts that make up the whole. Past that, use sorted bars.

**A habit:** before you insert a chart, say the question it answers in one sentence. If you can't, you need a table, or a different chart.`,
      sources: [SRC.excelCreate, SRC.excelTypes, SRC.sheetsTypes],
    },
    {
      id: 'which-chart',
      kind: 'quiz',
      title: 'Which chart answers the question?',
      minutes: 5,
      questions: [
        {
          q: 'Dana asks: **how did revenue move from January to June?** Which chart answers that?',
          options: [PIE_MONTHS, LINE_MONTHS, 'A table of all 64 orders'],
          answer: 1,
          explain: 'Change over time is a line\'s job: you see the climb to April, the dip in May and the rise in June at a glance. A pie shows each month\'s share of the half-year, not the movement from one month to the next. 64 rows answer nothing at a glance.',
        },
        {
          q: 'The buyer asks: **which product brought in the most?** Which chart answers that fastest?',
          options: [BAR_PRODUCTS_UNSORTED, BAR_PRODUCTS_SORTED],
          answer: 1,
          explain: `Both show the same numbers. Sorted, the answer is the top bar (${F.topProduct}), and the runner-up is right under it. Unsorted, you have to compare every bar yourself.`,
        },
        {
          q: 'Which question is a **pie chart** a good fit for?',
          options: [
            'How did revenue change from month to month?',
            'What share of June\'s revenue came from each region?',
            'Which of the 40 cities we ship to brought in the most?',
            'How long does a typical customer wait for a reply on each channel?',
          ],
          answer: 1,
          explain: 'Three regions that add up to all of June: parts of one whole. Months are change over time (a line). Forty cities are far more than seven slices (sorted bars). Waiting times per channel don\'t add up to a whole at all.',
        },
      ],
      sources: [SRC.excelTypes, SRC.sheetsTypes],
    },
    {
      id: 'how-charts-mislead',
      kind: 'read',
      title: 'Three ways a chart lies with the right numbers',
      minutes: 8,
      body: `**1. A cut axis on bars.** A bar's length *is* its value, so the bars must start at zero. Here are North and South, January to June, twice: the same two numbers.

${BAR_NORTH_SOUTH_CUT} ${BAR_NORTH_SOUTH}

In the first chart the axis starts at ${money(CUT)}, so South's bar looks about ${Math.round(F.looksTimes)} times as tall as North's. In the second, from zero, you see the truth: South brought in ${F.southMorePct}% more. Nothing on the first chart is a wrong number. The values are even printed on it. The eye still reads the lengths.

Spreadsheets set the axis for you. Whatever they choose, **look at the lowest number on the axis** every time.

**2. A chart that doesn't fit the data.**
- A **line** between categories, such as regions, draws a "trend" from North to South that doesn't exist: the line suggests one leads into the next.
- A **pie** of things that don't add up to a whole (averages, medians, rates) makes slices of nothing.
- A **3-D** pie or bar, which Excel offers, adds a depth that shows no data. The tilt and shading only make the slices and lengths harder to compare.

**3. Bars in a random order.** The order the rows came in is rarely the order that answers the question. Sort the bars, biggest first, unless the categories have a natural order of their own (months, sizes, age groups).

**One rule covers all three:** whoever reads the chart should be able to get the answer from the shapes alone and still be right.`,
      sources: [SRC.excelTypes, SRC.sheetsAxes],
    },
    {
      id: 'measure-the-cut',
      kind: 'answer',
      title: 'Measure how much a cut axis exaggerates',
      minutes: 6,
      body: `The first chart again: its axis starts at ${money(CUT)}.

${BAR_NORTH_SOUTH_CUT}`,
      questions: [
        {
          q: `North brought in ${money(F.north)}. How many dollars of North's bar can you **see**, above the axis's start?`,
          answer: F.northAboveCut,
          tolerance: 0.5,
          unit: 'dollars',
          hint: `North's total minus ${money(CUT)}.`,
          explain: `${money(F.north)} − ${money(CUT)} = ${money(F.northAboveCut)}. The first ${money(CUT)} of the bar is cut off.`,
        },
        {
          q: `South brought in ${money(F.south)}. How many dollars of South's bar can you see?`,
          answer: F.southAboveCut,
          tolerance: 0.5,
          unit: 'dollars',
          hint: `South's total minus ${money(CUT)}.`,
          explain: `${money(F.south)} − ${money(CUT)} = ${money(F.southAboveCut)}.`,
        },
        {
          q: 'So how many times as tall as North\'s bar does South\'s bar **look**? One decimal place.',
          answer: F.looksTimes,
          tolerance: 0.1,
          hint: 'The visible part of South\'s bar divided by the visible part of North\'s.',
          explain: `${money(F.southAboveCut)} ÷ ${money(F.northAboveCut)} = ${F.looksTimes}. That is what the eye reads.`,
        },
        {
          q: 'And in fact, South brought in **what percent more** than North? One decimal place.',
          answer: F.southMorePct,
          tolerance: 0.1,
          unit: '%',
          hint: 'Tutorial 4: (South − North) ÷ North × 100. North is the base you compare against.',
          explain: `(${money(F.south)} − ${money(F.north)}) ÷ ${money(F.north)} × 100 = ${F.southMorePct}%. The chart makes ${F.southMorePct}% more look like nearly ${Math.round(F.looksTimes)} times as much.`,
        },
      ],
    },
    {
      id: 'whats-wrong',
      kind: 'quiz',
      title: 'What is wrong with this chart?',
      minutes: 5,
      questions: [
        {
          q: `${PIE_MEDIANS} What is wrong with it?`,
          options: [
            'The slices should be sorted biggest first',
            'Median waits don\'t add up to a whole, so the slices mean nothing',
            'A pie can\'t show minutes',
            'Nothing: it shows Email is slowest',
          ],
          answer: 1,
          explain: 'A slice is a share of a whole. Adding three channels\' median waits gives a number nobody waits, so "Email is half the pie" says nothing. Sorted bars of the three medians compare them honestly.',
        },
        {
          q: `${LINE_REGIONS} What is wrong with it?`,
          options: [
            'The line joins regions as if one led into the next, and draws a trend that doesn\'t exist',
            'The axis should start at $3,000',
            'It needs more regions',
          ],
          answer: 0,
          explain: 'Regions are separate categories with no order between them. A line says "going from North to South to Online, revenue rises", which means nothing. Sorted bars show the same numbers honestly.',
        },
        {
          q: `${BAR_REGIONS} The axis starts at $0 and the values are printed (order 1017's $92, region Unknown, is left out). What would make it answer "which region brought in the most?" faster?`,
          options: ['Start the axis at $3,000 to show the differences', 'Sort the bars, biggest first', 'Make it a 3-D chart'],
          answer: 1,
          explain: 'Sorted, the biggest is first and the order is the answer. Cutting the axis would exaggerate the gaps, and 3-D makes bars at the front look bigger.',
        },
      ],
      sources: [SRC.excelTypes],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: its chart for the support team',
      minutes: 8,
      task: `A colleague asked an AI tool for "a chart of satisfaction by ticket priority, with a short caption". It made this chart, and wrote the lines below. **Four lines are wrong.** Mark them and choose why.

${SAT_CUT_CHART}`,
      reasons: ['A cut axis makes a small difference look big', 'Turns a gap of a few points into "times as much"', 'The wrong kind of chart for the data'],
      lines: [
        { text: `Satisfied customers, of those who answered: Low ${pct(F.satLow)}, Normal ${pct(F.satNormal)}, High ${pct(F.satHigh)}.` },
        { text: `I started the axis at ${F.satCut}% so the differences are easy to see.`, wrong: true, reason: 0, explain: `Easy to see means made big. Bars must start at zero: from 0%, the three bars are almost the same height, which is the truth (${pct(F.satHigh)} to ${pct(F.satLow)}).` },
        { text: 'Low-priority customers are far happier than high-priority ones.', wrong: true, reason: 0, explain: `${pct(F.satLow)} against ${pct(F.satHigh)}: ${round(F.satLow - F.satHigh)} points apart. "Far happier" comes from the cut axis, not the numbers.` },
        { text: `Low's satisfaction is nearly ${Math.round(F.satLooksTimes)} times High's.`, wrong: true, reason: 1, explain: `Low's bar is about ${F.satLooksTimes} times as tall as High's only because the axis starts at ${F.satCut}%. The values are ${pct(F.satLow)} and ${pct(F.satHigh)}.` },
        { text: `Only ${F.highAnswered} of the ${F.highTickets} high-priority tickets have an answer, so one answer moves High's figure by ${round(100 / F.highAnswered)} points.` },
        { text: 'A pie chart would show this better: one slice per priority.', wrong: true, reason: 2, explain: 'Three satisfaction rates don\'t add up to a whole. A pie of them would be slices of nothing. Bars from zero are the right chart.' },
      ],
      success: 'Every number the AI printed was right. The chart still told the reader a story the numbers don\'t support. Check the axis first, then ask whether the caption describes the values or the shapes.',
    },
    {
      id: 'title-as-sentence',
      kind: 'rewrite',
      title: 'Write the title as the finding',
      minutes: 5,
      target: 'en',
      source: `**The chart's title now:** Revenue by month\n\n${LINE_MONTHS}`,
      task: `"Revenue by month" says what the chart is *of*, not what it *shows*. Write a title for Dana that states the finding in one sentence: what happened in June, compared with May, with the number (${F.change}%). A reader who sees only the title should still get the answer.`,
      minWords: 4,
      mustUse: [
        { any: ['june', 'jun'], label: 'the month the finding is about (June)' },
        { any: ['may'], label: 'what June is compared with (May)' },
        { any: ['up', 'rose', 'rise*', 'grew', 'grow*', 'jump*', 'climb*', 'increase*', 'higher', 'gain*', 'bounce*', 'recover*', 'above', 'more', 'over', 'beat*', 'ahead'], label: 'which way revenue moved (up)' },
        { any: [`${F.change}*`, `${String(F.change).replace('.', ',')}*`, `${Math.round(F.change)} %`, `${Math.round(F.change)} percent`], label: `the change (${F.change}%)` },
      ],
      avoid: [
        { any: ['june revenue fell', 'june revenue dropped', 'revenue fell in june', 'revenue dropped in june', 'down 65*', 'down by 65*', 'fell 65*', 'fell by 65*'], why: 'Revenue rose in June. North and South fell, but this chart is the total.' },
      ],
      model: `June revenue rose ${F.change}% from May, its second-best month after April`,
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da5-question', front: 'The first step in making a chart', back: 'Say the question it answers, in one sentence. The question picks the chart.', tags: ['charts'], difficulty: 'easy' },
        { id: 'da5-line', front: 'Change over time', back: 'A line chart, with time from left to right.', tags: ['charts'], difficulty: 'easy' },
        { id: 'da5-bar', front: 'Which is bigger, and by how much?', back: 'Bars, sorted biggest first (unless the categories have their own order, like months).', tags: ['charts'], difficulty: 'easy' },
        { id: 'da5-pie', front: 'When a pie chart fits', back: 'A few parts (seven at most) of one whole that means something, with no negative values.', tags: ['charts'], difficulty: 'medium' },
        { id: 'da5-zero', front: 'Where a bar chart\'s axis starts', back: 'At zero. A bar\'s length is its value; a cut axis exaggerates differences.', tags: ['misleading charts'], difficulty: 'easy' },
        { id: 'da5-3d', front: 'Why avoid 3-D charts', back: 'The depth shows no data; the tilt only makes slices and lengths harder to compare.', tags: ['misleading charts'], difficulty: 'medium' },
        { id: 'da5-line-categories', front: 'A line between regions', back: 'Misleading: it draws a trend between categories that have no order.', tags: ['misleading charts'], difficulty: 'medium' },
        { id: 'da5-title', front: 'A good chart title', back: 'States the finding as a sentence ("June revenue rose 65.7% from May"), not only what the chart is of.', tags: ['charts'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: two honest charts',
      minutes: 25,
      body: `Open *Sample Co. analysis* and its **summary** tab from Tutorial 4.

**1. The data for the chart.** Under your May and June figures, leave a blank row and make a small table: *Month* in one column, January to June below it, and the revenue for each month next to it, with the same SUMIFS as in Tutorial 4 (change the two dates for each month). Check your figures against these:

| Month | ${MONTH_NAMES.join(' | ')} |
|---|${MONTH_NAMES.map(() => '--:').join('|')}|
| Revenue | ${byMonth.map(money).join(' | ')} |

**2. A line chart.** Select the small table, months and revenue together.
- **Excel:** **Insert ► Recommended Charts**, then choose a line chart (or **Insert**, then pick a line chart under *Charts*).
- **Google Sheets:** **Insert ► Chart**. If it didn't choose a line, in the panel at the right click **Setup**, then under *Chart type* choose a line chart.

**3. Check the axis.** Read the lowest number on the vertical axis. For this line, any start is acceptable as long as you see it; for **bars**, it must be 0.
- **Google Sheets:** double-click the chart, then **Customize ► Vertical axis**, where you can set the minimum (*Min*).
- **Excel:** select the vertical axis: its options open in a pane at the side, among them where the axis starts.

**4. A title that says the finding.** Replace the title with your sentence from the last step.
- **Google Sheets:** **Customize ► Chart & axis title**, then type it under *Title text*.
- **Excel:** click the title on the chart and type over it.

**5. A sorted column chart.** Make a second small table: revenue by product for all six months, typed biggest first. Check against these: ${sorted.map((x) => `${x.p} ${money(x.v)}`).join(', ')}. Insert a **column** chart of it (vertical bars, which keep your order from left to right), check that its axis starts at **0**, and give it a title that names the leader.`,
      checklist: [
        `My month table matches: ${money(F.may)} for May and ${money(F.june)} for June`,
        'My line chart shows January to June, left to right',
        'I read the lowest number on its vertical axis',
        'Its title states the finding as a sentence, with the number',
        `My column chart of products is sorted biggest first (${F.topProduct} first) and its axis starts at 0`,
      ],
      sources: [SRC.excelCreate, SRC.sheetsChart, SRC.sheetsAxes],
    },
  ],
};

export default honestCharts;
