// Tutorial 7, the last: present it. A one-page brief (question, answer first, evidence
// with one honest chart, method, how I checked it, recommendation with its limits),
// a check of an AI-drafted brief that repeats Tutorial 6's made-up figure, says
// something the table contradicts and turns a pattern into a cause, then the learner's
// own answer-and-recommendation paragraph. Build it fills a downloadable brief
// template with the work of Tutorials 1 to 6: the course's show-it piece.
//
// No outside facts: every figure is computed from samples/*.csv (FACTS, pinned by
// course.test.js), and the AI draft was written in advance for this lesson.
import { SALES_CSV, parseCsv, SAMPLE_DOWNLOADS } from '../data';
import { svgChart } from '../../../engine/svgChart';

// ---------- the cleaned sales, as Tutorial 3 leaves them ----------
const RAW = parseCsv(SALES_CSV);
const seen = new Set();
const CLEAN = RAW.filter((r) => {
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
const revenue = (month, region) => round(CLEAN
  .filter((r) => r.order_date.startsWith(month) && (!region || r.region === region))
  .reduce((s, r) => s + Number(r.revenue), 0), 2);

const MONTHS = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

// The made-up figure from Tutorial 6's AI analysis
const INVENTED = 38;

// Every figure the lesson quotes (course.test.js pins them)
export const FACTS = {
  rawRows: RAW.length,
  orders: CLEAN.length,
  may: revenue('2026-05'),
  june: revenue('2026-06'),
  change: round(((revenue('2026-06') - revenue('2026-05')) / revenue('2026-05')) * 100),
  northMay: revenue('2026-05', 'North'),
  northJune: revenue('2026-06', 'North'),
  southMay: revenue('2026-05', 'South'),
  southJune: revenue('2026-06', 'South'),
  onlineMay: revenue('2026-05', 'Online'),
  onlineJune: revenue('2026-06', 'Online'),
  onlineShareJune: round((revenue('2026-06', 'Online') / revenue('2026-06')) * 100),
  april: revenue('2026-04'),
  ...(() => {
    const top = CLEAN.filter((r) => r.order_date.startsWith('2026-06')).sort((a, b) => b.revenue - a.revenue)[0];
    return { bigOrder: Number(top.revenue), bigOrderId: top.order_id, bigOrderProduct: top.product, bigOrderRegion: top.region, bigOrderShare: round((Number(top.revenue) / revenue('2026-06')) * 100) };
  })(),
  invented: INVENTED,
};
const F = FACTS;

const REGION_CHART = svgChart({
  type: 'hbar',
  title: 'Online carried June; North and South fell. Revenue by region, May and June 2026',
  labels: ['Online May', 'Online Jun', 'South May', 'South Jun', 'North May', 'North Jun'],
  values: [F.onlineMay, F.onlineJune, F.southMay, F.southJune, F.northMay, F.northJune],
  prefix: '$',
});

const TEMPLATE = `ONE-PAGE BRIEF

Title (the finding, as a sentence):


1. The question
   Who asked, what they need to decide, and the question the data can answer
   (Tutorial 1).


2. The answer (one or two sentences, first)


3. The evidence
   Two or three figures, each with what it is a share of or compared with
   (Tutorial 4). One honest chart, its title written as the finding (Tutorial 5).


4. The data and method
   Which file, how many rows, which period. What you cleaned and how (Tutorial 3).
   What you left out, and why.


5. How I checked it
   Which figures you recomputed. What an AI tool got wrong, if you used one
   (Tutorial 6).


6. Recommendation
   One next step someone can take, and who should take it.


7. Limits
   What this data can't tell you, and what would make the answer stronger.
`;

const presentIt = {
  slug: 'present-it',
  number: 7,
  title: 'Present it: one page, one chart, one recommendation',
  situation: `Dana asked "are sales down?" six tutorials ago. You have the answer, the figures, a chart and a check of an AI's work. Now it has to fit on one page that someone reads in two minutes and can act on. The order matters as much as the numbers: answer first, then the evidence, then what to do.`,
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['answer first', 'evidence with its base', 'method and limits', 'a recommendation someone can act on', 'checking an AI draft'],
  aws: [],
  overview: 'Lay out a one-page brief with the answer first, check an AI-drafted brief, write the answer and the recommendation yourself, and fill in the brief template with your own work.',
  steps: [
    {
      id: 'one-page',
      kind: 'read',
      title: 'One page, answer first',
      minutes: 7,
      body: `Dana has two minutes before the July order. Put what she needs first, and what *you* did last.

| Part | What it holds | From |
|---|---|---|
| **Title** | The finding, as a sentence | Tutorial 5 |
| **Question** | Who asked, what they must decide | Tutorial 1 |
| **Answer** | One or two sentences. Yes, no, or "it depends on…" | Tutorial 4 |
| **Evidence** | Two or three figures, each with its base, and one honest chart | Tutorials 4 and 5 |
| **Method** | The file, the rows, the period, what you cleaned or left out | Tutorials 2 and 3 |
| **How I checked it** | What you recomputed, what an AI got wrong | Tutorial 6 |
| **Recommendation** | One next step, and who takes it | this tutorial |
| **Limits** | What the data can't tell you | this tutorial |

For Dana, the evidence could be a single chart:

${REGION_CHART}

**Look inside the total before you recommend.** One order, ${F.bigOrderId} (${F.bigOrderProduct.toLowerCase()}, ${F.bigOrderRegion}, ${money(F.bigOrder)}), is ${F.bigOrderShare}% of June's revenue. June may not repeat, so it is a weak base for July's stock.

**A recommendation is a step, not a hope.** "Revenue should improve" is a hope. "Before the July order, ask the North and South leads what changed in June, and don't size July's stock on June alone" is a step: someone can do it this week. A good recommendation follows from the evidence and doesn't claim more than it shows: the data says *where* revenue moved, not *why*.

**Limits make you more credible, not less.** Six months of one small company's orders can't say whether June is a trend or one good month, and June (${money(F.june)}) is still below April (${money(F.april)}). Say so, and say what would settle it (July's figures, a word with the regional leads).`,
    },
    {
      id: 'order-it',
      kind: 'quiz',
      title: 'What goes where?',
      minutes: 4,
      questions: [
        {
          q: 'Which sentence belongs right under the question, before anything else?',
          options: [
            `"I cleaned ${F.rawRows} rows and removed one duplicate."`,
            `"No: revenue is up ${F.change}% on May, but North and South fell and Online carried the rise."`,
            '"Here is a chart of revenue by month."',
          ],
          answer: 1,
          explain: 'The answer goes first. Method and charts support it; a reader who stops after two lines should still know the answer.',
        },
        {
          q: 'Which is a recommendation someone can act on?',
          options: [
            'Sales should pick up again in July.',
            'Before the July order, ask the North and South leads what changed in June, and don\'t size July\'s stock on June alone.',
            'Online is clearly the future of the business.',
          ],
          answer: 1,
          explain: 'It names a step, who takes it and when, and it follows from the evidence (the regions moved differently, and one big order makes June a weak base). The others are a hope and a claim the data can\'t support.',
        },
        {
          q: 'Where does "six months of one company\'s orders can\'t say whether June is a trend" go?',
          options: ['Nowhere: it weakens the brief', 'Limits', 'The title'],
          answer: 1,
          explain: 'Saying what the data can\'t tell you is part of the answer. A reader who discovers a limit you left out stops trusting the rest.',
        },
      ],
    },
    {
      id: 'check-the-draft',
      kind: 'spot',
      title: 'Check the AI: its draft of the brief',
      minutes: 8,
      task: `A colleague asked an AI tool to "turn this analysis into a one-page brief for Dana" and pasted in Tutorial 6's AI analysis, mistakes included. Here is the draft. **Three lines are wrong.** Mark them and choose why. Use this chart and your figures from Tutorials 4 to 6.

${REGION_CHART}`,
      reasons: ['A number that is not in the data', 'Says something the numbers contradict', 'Claims a cause the data can\'t show'],
      lines: [
        { text: 'Question: Dana needs to know whether revenue is down before the July stock order, and where.' },
        { text: `Answer: No. June revenue was ${money(F.june)}, up ${F.change}% on May's ${money(F.may)}.` },
        { text: `North fell from ${money(F.northMay)} to ${money(F.northJune)}.` },
        { text: 'Every other region grew in June.', wrong: true, reason: 1, explain: `South fell too, from ${money(F.southMay)} to ${money(F.southJune)}. Only Online grew.` },
        { text: `Online brought in ${F.onlineShareJune}% of June's revenue.` },
        { text: `${F.invented}% of orders came from repeat customers.`, wrong: true, reason: 0, explain: 'The same made-up figure as in Tutorial 6: sales.csv has no column that says who the customer is. A mistake that is not removed at the analysis stage travels into the brief.' },
        { text: 'Online grew because its customers are more loyal, so all marketing should move online.', wrong: true, reason: 2, explain: 'The data shows Online grew, not why. The "loyal" reason rests on the made-up figure, and the recommendation goes far past a month of data.' },
        { text: `Method: sales.csv, January to June 2026, ${F.rawRows} rows; one duplicate removed, a typo and a date fixed, a blank region flagged as Unknown: ${F.orders} orders.` },
        { text: `Limits: six months of one small company's orders; one order (${F.bigOrderId}, ${money(F.bigOrder)}) is ${F.bigOrderShare}% of June, so June may not repeat.` },
      ],
      success: 'One mistake in an AI analysis turned into three in the brief: the made-up figure, a "because" built on it and a recommendation built on that. Check a draft against your own figures, not against the analysis it came from.',
    },
    {
      id: 'write-the-brief',
      kind: 'rewrite',
      title: 'Write the answer and the recommendation',
      minutes: 10,
      target: 'en',
      source: '**Dana:** I have two minutes before the July order. Are sales down, and what should I do?',
      task: `Write the brief's heart in three to five sentences: the answer with the change from May to June (${F.change}%), what happened to North, where the rise came from, one recommendation someone can act on before the July order, and one limit of the data. Leave out the AI's ${F.invented}% and its "loyal customers".`,
      minWords: 40,
      mustUse: [
        { any: [`${F.change}*`, `${String(F.change).replace('.', ',')}*`, `${Math.round(F.change)} %`, `${Math.round(F.change)} percent`], label: `the change from May to June (${F.change}%)` },
        { any: ['north'], label: 'what happened to North' },
        { any: ['online'], label: 'where the rise came from (Online)' },
        { any: ['not down', "aren't down", "isn't down", 'up', 'rose', 'grew', 'increase*', 'higher', 'went up'], label: 'the answer: revenue rose overall' },
        { any: ['recommend*', 'suggest*', 'propose*', 'next step', 'before the july', 'before july', 'ask the north', 'ask the south', 'ask the region*', 'ask north', 'ask south', 'check with', 'talk to', 'order by region', 'stock by region', "don't size", 'do not size'], label: 'a recommendation someone can act on' },
        { any: ['only six months', 'six months', 'one month', 'single month', 'one good month', 'a trend or', 'trend yet', 'too early', 'not enough', "can't tell", 'cannot tell', "can't say", 'cannot say', 'limit*', 'caveat', "doesn't show", 'does not show', 'not why', 'may not repeat', 'may not last', 'one order', 'one big order', 'one large order', 'one desk order', 'single order'], label: 'one limit of the data' },
      ],
      avoid: [
        { any: [`${F.invented}%`, `${F.invented} %`, `${F.invented} percent`, 'repeat customer*'], why: 'Leave the repeat-customer figure out entirely: it was made up (sales.csv has no customer column).' },
        { any: ['loyal*'], why: 'Nothing in the data measures loyalty; the "loyal customers" reason came from the made-up figure.' },
        { any: ['every other region grew', 'all three regions grew', 'all three regions rose'], why: 'North and South both fell; only Online grew.' },
        { any: ['because online', 'because its customers', 'because customers', 'all marketing', 'move marketing'], why: 'The data shows where revenue moved, not why; a reason or a big move needs more than this table.' },
        { any: ['sales are down', 'revenue is down', 'sales were down', 'revenue was down'], why: 'Revenue is up overall; North and South are what fell.' },
        { any: ['down 65*', 'down by 65*', 'fell 65*', 'fell by 65*'], why: `Revenue rose ${F.change}% overall; North and South are the ones that fell.` },
      ],
      model: `No, sales are not down overall: June brought in ${money(F.june)}, up ${F.change}% on May. But North fell from ${money(F.northMay)} to ${money(F.northJune)} and South fell too; Online carried the rise, with ${F.onlineShareJune}% of June's revenue. Before the July order, I recommend asking the North and South leads what changed in June, and not sizing July's stock on June alone: one ${money(F.bigOrder)} order is ${F.bigOrderShare}% of it, so June may not repeat.`,
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da7-first', front: 'What comes first in a brief', back: 'The answer, in one or two sentences. Method and how you checked it come later.', tags: ['presenting'], difficulty: 'easy' },
        { id: 'da7-evidence', front: 'Good evidence in a brief', back: 'Two or three figures, each with its base ("up 65.7% on May"), and one honest chart titled with the finding.', tags: ['presenting'], difficulty: 'easy' },
        { id: 'da7-rec', front: 'A recommendation, not a hope', back: 'A step someone can take, who takes it, and when. It follows from the evidence and claims no more than it shows.', tags: ['presenting'], difficulty: 'medium' },
        { id: 'da7-limits', front: 'Why write the limits', back: 'They are part of the answer. A reader who finds a limit you left out stops trusting the rest.', tags: ['presenting'], difficulty: 'easy' },
        { id: 'da7-checked', front: '"How I checked it"', back: 'Which figures you recomputed and what an AI got wrong. It tells the reader how far to trust the page.', tags: ['presenting', 'check the AI'], difficulty: 'easy' },
        { id: 'da7-travel', front: 'A mistake left in an analysis', back: 'Travels into the brief and grows: a made-up figure becomes a reason, and the reason becomes a recommendation.', tags: ['check the AI'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-the-brief',
      kind: 'build',
      title: 'Build it: your one-page brief',
      minutes: 40,
      body: `This is the course's show-it piece: a one-page brief, built from your own work in *Sample Co. analysis*, that you could hand to a manager or show in an interview.

**1. Download the template** below and open it in a document app (Word, Google Docs, Pages) or a text editor.

**2. Fill it in from your tabs.** Every number comes from a cell you can point to:
- *Question*: your **Question** tab (Tutorial 1): the question and the decision it serves (the July stock order).
- *Answer and evidence*: your **summary** tab (Tutorial 4): May ${money(F.may)}, June ${money(F.june)}, +${F.change}%, North and South for both months. For Online's share, divide Online's June by June's total.
- *Chart*: copy your honest chart from Tutorial 5 (or make one of revenue by region, May and June, like the one in this tutorial), with its axis from 0 and its title as the finding.
- *Method*: your **changes** tab (Tutorial 3): the rows before and after, and the four fixes.
- *How I checked it*: your **ai check** tab's first line (Tutorial 6).

**3. Write the recommendation and the limits** last, from your paragraph in the step before.

**4. Check the page** the way you checked the AI:
- every number traces to a cell;
- every percentage says what it is a share of;
- no "because" the data can't support;
- it fits on one page.

**5. Read it as Dana would:** only the title and the answer. Do they alone tell her what to do?

You've finished the course: a vague request turned into a checked, one-page answer. Keep the brief and the workbook; they are a worked example you can point to.`,
      downloads: [{ filename: 'one-page-brief-template.txt', label: 'one-page-brief-template.txt', content: () => TEMPLATE }, ...SAMPLE_DOWNLOADS],
      checklist: [
        'My brief\'s title states the finding as a sentence',
        'The answer comes first, in one or two sentences',
        'Every number traces to a cell in my workbook and says what it is compared with',
        'It has one honest chart, its axis from 0',
        'It says how I checked it and what the data can\'t tell',
        'It ends with one recommendation someone can act on, and fits on one page',
      ],
    },
  ],
};

export default presentIt;
