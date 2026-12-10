// Tutorial 7, the last: present it. A one-page brief (question, answer first, evidence
// with one honest chart, method, how I checked it, recommendation with its limits),
// a check of an AI-drafted brief that repeats Tutorial 6's made-up beneficiary figure, says
// something the table contradicts and turns a pattern into a cause, then the learner's
// own answer-and-recommendation paragraph. Build it fills a downloadable brief
// template with the work of Tutorials 1 to 6: the course's show-it piece.
//
// No outside facts: every figure is computed from samples/*.csv (FACTS, pinned by
// course.test.js), and the AI draft was written in advance for this lesson.
import { DISBURSEMENTS_CSV, parseCsv, cleanDisbursements, usd, SAMPLE_DOWNLOADS, MADE_UP } from '../data';
import { svgChart } from '../../../engine/svgChart';

// ---------- the cleaned disbursements, as Tutorial 3 leaves them ----------
const RAW = parseCsv(DISBURSEMENTS_CSV);
const CLEAN = cleanDisbursements();

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const amount = (month, country) => CLEAN
  .filter((r) => r.date.startsWith(month) && (!country || r.country === country))
  .reduce((s, r) => s + r.amount_usd, 0);
const CIV = "Côte d'Ivoire";

// The made-up figure from Tutorial 6's AI analysis
const INVENTED = 38000;

// Every figure the lesson quotes (course.test.js pins them)
export const FACTS = {
  rawRows: RAW.length,
  payments: CLEAN.length,
  may: amount('2026-05'),
  june: amount('2026-06'),
  change: round(((amount('2026-06') - amount('2026-05')) / amount('2026-05')) * 100),
  peruMay: amount('2026-05', 'Peru'),
  peruJune: amount('2026-06', 'Peru'),
  kenyaMay: amount('2026-05', 'Kenya'),
  kenyaJune: amount('2026-06', 'Kenya'),
  civMay: amount('2026-05', CIV),
  civJune: amount('2026-06', CIV),
  civShareJune: round((amount('2026-06', CIV) / amount('2026-06')) * 100),
  april: amount('2026-04'),
  ...(() => {
    const top = CLEAN.filter((r) => r.date.startsWith('2026-06')).sort((a, b) => b.amount_usd - a.amount_usd)[0];
    return { bigPayment: top.amount_usd, bigPaymentId: top.disbursement_id, bigPaymentSector: top.sector, bigPaymentCountry: top.country, bigPaymentShare: round((top.amount_usd / amount('2026-06')) * 100) };
  })(),
  invented: INVENTED,
};
const F = FACTS;
const n = (x) => x.toLocaleString('en-US');

// Millions keep the labels short; codes keep the bar labels inside the chart
const COUNTRY_CHART = svgChart({
  type: 'hbar',
  title: 'Côte d\'Ivoire carried June; Peru and Kenya fell. Disbursements by country, May and June 2026, in millions of dollars (made-up data)',
  labels: ['CIV May', 'CIV Jun', 'KEN May', 'KEN Jun', 'PER May', 'PER Jun'],
  values: [F.civMay, F.civJune, F.kenyaMay, F.kenyaJune, F.peruMay, F.peruJune].map((v) => round(v / 1e6, 2)),
  prefix: '$',
  suffix: 'M',
  decimals: 2,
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
  situation: `Dana asked "are disbursements down?" six tutorials ago. You have the answer, the figures, a chart and a check of an AI's work. Now it has to fit on one page that someone reads in two minutes and can act on. The order matters as much as the numbers: answer first, then the evidence, then what to do.`,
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
      body: `Dana has two minutes before the portfolio review. Put what she needs first, and what *you* did last.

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

For Dana, the evidence could be a single chart (CIV is Côte d'Ivoire, KEN Kenya, PER Peru):

${COUNTRY_CHART}

${MADE_UP}

**Look inside the total before you recommend.** One payment, ${F.bigPaymentId} (${F.bigPaymentSector.toLowerCase()}, ${F.bigPaymentCountry}, ${usd(F.bigPayment)}), is ${F.bigPaymentShare}% of June's total. June may not repeat, so it is a weak base for planning July.

**A recommendation is a step, not a hope.** "Disbursements should pick up" is a hope. "Before the July plan, call the Peru and Kenya teams to ask what slowed their payments in June, and don't plan July on June's total alone" is a step: someone can do it this week. A good recommendation follows from the evidence and doesn't claim more than it shows: the data says *where* the money moved, not *why*.

**Limits make you more credible, not less.** Six months of one small fund's payments can't say whether June is a trend or one big month, and June (${usd(F.june)}) is still below April (${usd(F.april)}). Say so, and say what would settle it (July's figures, a word with the country teams).`,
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
            `"No: disbursements are up ${F.change}% on May, but Peru and Kenya fell and Côte d'Ivoire carried the rise."`,
            '"Here is a chart of disbursements by month."',
          ],
          answer: 1,
          explain: 'The answer goes first. Method and charts support it; a reader who stops after two lines should still know the answer.',
        },
        {
          q: 'Which is a recommendation someone can act on?',
          options: [
            'Disbursements should pick up again in July.',
            'Before the July plan, call the Peru and Kenya teams to ask what slowed their payments, and don\'t plan July on June\'s total alone.',
            'Côte d\'Ivoire is clearly where the fund\'s money works best.',
          ],
          answer: 1,
          explain: 'It names a step, who takes it and when, and it follows from the evidence (the countries moved differently, and one big payment makes June a weak base). The others are a hope and a claim the data can\'t support.',
        },
        {
          q: 'Where does "six months of one fund\'s payments can\'t say whether June is a trend" go?',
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

${COUNTRY_CHART}

${MADE_UP}`,
      reasons: ['A figure the data has no column for', 'Says something the numbers contradict', 'Claims a cause the data can\'t show'],
      lines: [
        { text: 'Question: Dana needs to know whether disbursements are down before the July payment plan, and in which countries.' },
        { text: `Answer: No. The fund disbursed ${usd(F.june)} in June, up ${F.change}% on May's ${usd(F.may)}.` },
        { text: `Peru fell from ${usd(F.peruMay)} to ${usd(F.peruJune)}.` },
        { text: 'Every other country received more in June.', wrong: true, reason: 1, explain: `Kenya fell too, from ${usd(F.kenyaMay)} to ${usd(F.kenyaJune)}. Only Côte d'Ivoire rose.` },
        { text: `Côte d'Ivoire received ${F.civShareJune}% of June's total.` },
        { text: `The fund's payments reached ${n(F.invented)} beneficiaries.`, wrong: true, reason: 0, explain: 'The same made-up figure as in Tutorial 6: disbursements.csv records payments, not people. A mistake that is not removed at the analysis stage travels into the brief.' },
        { text: 'Côte d\'Ivoire grew because its projects reach more beneficiaries, so all new funding should go there.', wrong: true, reason: 2, explain: 'The data shows Côte d\'Ivoire received more, not why. The "more beneficiaries" reason rests on the made-up figure, and the recommendation goes far past one month of data, half of it a single payment.' },
        { text: `Method: disbursements.csv, January to June 2026, ${F.rawRows} rows; one duplicate removed, Côte d'Ivoire's spellings, a date and a unit fixed, a blank country flagged as Unknown: ${F.payments} payments.` },
        { text: `Limits: six months of one small fund's payments; one payment (${F.bigPaymentId}, ${usd(F.bigPayment)}) is ${F.bigPaymentShare}% of June, so June may not repeat.` },
      ],
      success: 'One mistake in an AI analysis turned into three in the brief: the made-up figure, a "because" built on it and a recommendation built on that. Check a draft against your own figures, not against the analysis it came from.',
    },
    {
      id: 'write-the-brief',
      kind: 'rewrite',
      title: 'Write the answer and the recommendation',
      minutes: 10,
      target: 'en',
      source: '**Dana:** I have two minutes before the portfolio review. Are disbursements down, and what should we do about July?',
      task: `Write the brief's heart in three to five sentences: the answer with the change from May to June (${F.change}%), what happened to Peru, where the rise came from, one recommendation someone can act on before the July plan, and one limit of the data. Leave out the AI's ${n(F.invented)} beneficiaries and its "all new funding should go there".`,
      minWords: 40,
      mustUse: [
        { any: [`${F.change}*`, `${String(F.change).replace('.', ',')}*`, `${Math.round(F.change)} %`, `${Math.round(F.change)} percent`], label: `the change from May to June (${F.change}%)` },
        { any: ['peru'], label: 'what happened to Peru' },
        { any: ['fell', 'fall*', 'drop*', 'lower', 'decline*', 'decrease*', 'less', 'shrank', 'down from', 'down to', 'down in peru', 'peru down', 'peru is down', 'peru was down', 'peru went down', "peru's disbursements are down", "peru's disbursements were down"], label: 'that Peru fell' },
        { any: ['ivoire', 'civ', 'ivory coast'], label: 'where the rise came from (Côte d\'Ivoire)' },
        { any: ['not down', "aren't down", "isn't down", 'up', 'rose', 'grew', 'increase*', 'higher', 'went up'], label: 'the answer: disbursements rose overall' },
        { any: ['recommend*', 'suggest*', 'propose*', 'next step', 'before the july', 'before july', 'call the', 'ask the peru', 'ask the kenya', 'ask the country', 'check with', 'talk to', "don't plan", 'do not plan', 'not plan', "don't size", 'do not size'], label: 'a recommendation someone can act on' },
        { any: ['only six months', 'six months', 'one month', 'single month', 'one good month', 'one big month', 'a trend or', 'trend yet', 'too early', 'not enough', "can't tell", 'cannot tell', "can't say", 'cannot say', 'limit*', 'caveat', "doesn't show", 'does not show', 'not why', 'may not repeat', 'may not last', 'one payment', 'single payment', 'one large payment', 'one big payment', 'one road*'], label: 'one limit of the data' },
      ],
      avoid: [
        { any: [`${n(F.invented)}`, `${F.invented}`, 'beneficiar*'], why: 'Leave the beneficiary figure out entirely: it was made up (disbursements.csv records payments, not people).' },
        { any: ['every other country grew', 'every other country received more', 'all three countries grew', 'all three countries rose', 'all countries grew', 'all countries rose', 'peru rose', 'peru grew', 'peru increased', 'peru went up', 'peru is up', 'peru was up'], why: 'Peru and Kenya both fell; only Côte d\'Ivoire rose.' },
        { any: ['because cote', 'because its projects', 'all new funding', 'all funding', 'all the funding', 'move all', 'work best', 'works best', 'from peru to'], why: 'The data shows where the money moved, not why; a reason or a big move needs more than this table.' },
        { any: ['total disbursements are down', 'total disbursements were down', 'overall disbursements are down', 'disbursements are down overall', 'disbursements were down overall', 'yes, disbursements are down', 'yes disbursements are down', 'the fund\'s disbursements are down'], why: 'Disbursements are up overall; Peru and Kenya are what fell.' },
        { any: ['down 65*', 'down by 65*', 'fell 65*', 'fell by 65*'], why: `The total rose ${F.change}%; Peru and Kenya are the ones that fell.` },
      ],
      model: `No, disbursements are not down overall: the fund paid out ${usd(F.june)} in June, up ${F.change}% on May. But Peru fell from ${usd(F.peruMay)} to ${usd(F.peruJune)} and Kenya fell too; Côte d'Ivoire carried the rise, with ${F.civShareJune}% of June's total. Before the July plan, I recommend calling the Peru and Kenya teams to ask what slowed their payments, and not planning July on June's total: one ${usd(F.bigPayment)} payment is ${F.bigPaymentShare}% of it, so June may not repeat.`,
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
      body: `This is the course's show-it piece: a one-page brief, built from your own work in *Meridian analysis*, that you could hand to a manager or show in an interview for an analyst role.

**1. Download the template** below and open it in a document app (Word, Google Docs, Pages) or a text editor.

**2. Fill it in from your tabs.** Every number comes from a cell you can point to:
- *Question*: your **Question** tab (Tutorial 1): the question and the decision it serves (which country teams to call about July).
- *Answer and evidence*: your **summary** tab (Tutorial 4): May ${usd(F.may)}, June ${usd(F.june)}, +${F.change}%, Peru and Kenya for both months. For Côte d'Ivoire's share, divide its June by June's total.
- *Chart*: copy your honest chart from Tutorial 5 (or make one of disbursements by country, May and June, like the one in this tutorial), with its axis from 0 and its title as the finding.
- *Method*: your **changes** tab (Tutorial 3): the rows before and after, and every fix. Say the data is made up for practice.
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
