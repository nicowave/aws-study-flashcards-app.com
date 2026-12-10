// Tutorial 6: let AI analyze it, then check its work. Five questions for any AI
// analysis (where is this number, which rows, does it claim a cause, what did it
// divide by, what did it do with blanks and units), practised on a small table, then a
// full AI analysis of the sample data with five planted errors: a number that is in no
// cell, shillings added to dollars, a missing filter (all three months counted for
// "June"), a cause claimed from one comparison, and a missing year counted as zero.
// Then the corrected findings, and what may be pasted into an AI tool at all.
//
// No outside facts: every figure is computed from samples/*.csv (FACTS, pinned by
// course.test.js), and the AI analysis was written in advance for this lesson.
import { DISBURSEMENTS_CSV, SURVEY_CSV, INDICATORS_CSV, parseCsv, cleanDisbursements, usd, SAMPLE_DOWNLOADS, MADE_UP } from '../data';
import { BUDGET_LINES } from './02-data-you-can-trust';

// ---------- the cleaned disbursements, as Tutorial 3 leaves them ----------
const CLEAN = cleanDisbursements();

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const sum = (rows) => rows.reduce((s, r) => s + r.amount_usd, 0);
const amount = (month) => sum(CLEAN.filter((r) => r.date.startsWith(month)));

const survey = parseCsv(SURVEY_CSV);
const MONTHS = [['2026-04', 'Apr'], ['2026-05', 'May'], ['2026-06', 'Jun']];
const SERVICES = [...new Set(survey.map((t) => t.service))].sort();
const count = (month, service) => survey.filter((t) => t.interview_date.startsWith(month) && (!service || t.service === service)).length;
const byMode = (m) => survey.filter((t) => t.mode === m);
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const sms = byMode('SMS');
const smsYes = sms.filter((t) => t.satisfied === 'Yes').length;
const smsNo = sms.filter((t) => t.satisfied === 'No').length;
const modeCounts = Object.fromEntries(['SMS', 'In person', 'Phone'].map((m) => [m, byMode(m).length]));

// Kenya's access to electricity: 2021 is blank in indicators.csv, on purpose
const kenya = parseCsv(INDICATORS_CSV).filter((r) => r.iso3 === 'KEN');
const kenyaKnown = kenya.filter((r) => r.access_electricity_pct !== '').map((r) => Number(r.access_electricity_pct));
const KENYA_TABLE = [
  '| year | access_electricity_pct |',
  '|---|--:|',
  ...kenya.map((r) => `| ${r.year} | ${r.access_electricity_pct || ' '} |`),
].join('\n');

// The field office's repairs line from Tutorial 2's budget sheet (in Kenyan shillings)
const REPAIRS_KES = 4500000;

// The made-up figure the AI invents (disbursements.csv has no column for people reached)
const INVENTED = 38000;

// Every figure the lesson quotes (course.test.js pins them)
export const FACTS = {
  payments: CLEAN.length,
  total: sum(CLEAN),
  averagePayment: Math.round(sum(CLEAN) / CLEAN.length),
  may: amount('2026-05'),
  june: amount('2026-06'),
  change: round(((amount('2026-06') - amount('2026-05')) / amount('2026-05')) * 100),
  households: survey.length,
  waterJune: count('2026-06', 'Water'),
  waterAll: survey.filter((t) => t.service === 'Water').length,
  householdsJune: count('2026-06'),
  inPerson: modeCounts['In person'],
  sms: sms.length,
  smsYes,
  smsAnswered: smsYes + smsNo,
  smsMedian: median(sms.map((t) => Number(t.minutes_to_water))),
  walkMedian: median(survey.map((t) => Number(t.minutes_to_water))),
  kenya2019: Number(kenya[0].access_electricity_pct),
  kenya2023: Number(kenya[kenya.length - 1].access_electricity_pct),
  kenyaYears: kenya.length,
  kenyaKnownYears: kenyaKnown.length,
  kenyaMean: round(kenyaKnown.reduce((a, b) => a + b, 0) / kenyaKnown.length),
  kenyaMeanAsZero: round(kenyaKnown.reduce((a, b) => a + b, 0) / kenya.length),
  repairsKes: REPAIRS_KES,
  mixedTotal: amount('2026-06') + REPAIRS_KES,
  invented: INVENTED,
  disbursementColumns: Object.keys(parseCsv(DISBURSEMENTS_CSV)[0]),
};
const F = FACTS;
const n = (x) => x.toLocaleString('en-US');

// Households by month and service: the small table the checks are done on
const SERVICE_TABLE = [
  `| Service | ${MONTHS.map(([, m]) => m).join(' | ')} | All three |`,
  `|---|${MONTHS.map(() => '--:').join('|')}|--:|`,
  ...SERVICES.map((c) => `| ${c} | ${MONTHS.map(([m]) => count(m, c)).join(' | ')} | **${survey.filter((t) => t.service === c).length}** |`),
  `| **All** | ${MONTHS.map(([m]) => `**${count(m)}**`).join(' | ')} | **${F.households}** |`,
].join('\n');

const checkTheAi = {
  slug: 'check-the-ai',
  number: 6,
  title: 'Let AI analyze it, then check its work',
  situation: 'An AI tool can read a whole spreadsheet and write a tidy analysis in seconds. The text reads well whether the numbers are right or not, and in development data the slips are easy to make: a missing year, two currencies, a programme comparison read as proof. This tutorial is the habit that makes AI useful for data: let it draft, then check every number, every set of rows and every "because" before anyone acts on it.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['tracing a number to the data', 'checking which rows were used', 'pattern or cause', 'blanks and currencies', 'checking an AI analysis', 'what to share with an AI tool'],
  aws: [],
  overview: 'Five questions for any AI analysis, a full AI analysis of the sample data with five planted errors, the corrected findings, and what you may paste into an AI tool.',
  steps: [
    {
      id: 'four-questions',
      kind: 'read',
      title: 'Five questions for any AI analysis',
      minutes: 8,
      body: `An AI tool writes an analysis the way it writes everything: fluently. A wrong number reads as smoothly as a right one, so how it *sounds* tells you nothing. Ask five questions of every claim instead.

**1. Where is this number in the data?** Every figure should come from cells you can point to, or a formula you can repeat. If you can't find it, or the data has no column it could come from, treat it as made up until shown otherwise.

**2. Which rows did it use?** "Households who received water services in June" needs two filters: the service **and** the month. Drop one and the number is still a real count, of the wrong rows. This is the hardest mistake to see, because the number does exist in the data.

**3. Does it say *why*?** Words like *because*, *caused*, *led to*, *drives* claim a cause. A spreadsheet shows what happened together, not why. Comparing one group of households with another is not an experiment: the groups may differ in many ways at once. "SMS households were more satisfied" is a pattern; "SMS **makes** households satisfied" is a claim the data can't support.

**4. What did it divide by?** Tutorial 4's question, still the most common slip: a percentage of all households, or of the ones that answered? An average of country rates, or of people?

**5. What did it do with blanks and units?** A missing year is not a zero: averaging it in as zero drags the figure down. Shillings are not dollars: adding them together gives a number in no currency at all.

**A habit:** before you share an AI's analysis, put a mark next to each number: ✓ found it, ✗ wrong, ? can't check. Anything with a ? doesn't go to your manager or into a donor report until it has a ✓.`,
    },
    {
      id: 'which-question',
      kind: 'quiz',
      title: 'Which question catches it?',
      minutes: 5,
      questions: [
        {
          q: `An AI analysis of \`disbursements.csv\` says: *"The fund's payments reached ${n(F.invented)} beneficiaries."* The file's columns are: ${F.disbursementColumns.map((c) => `\`${c}\``).join(', ')}. Which question catches the problem?`,
          options: ['Where is this number in the data?', 'Which rows did it use?', 'Does it say why?', 'What did it divide by?'],
          answer: 0,
          explain: 'To count people reached you need a column that records them, and this file has none: it records payments, not people. The number can\'t have come from the data, however precise it looks.',
        },
        {
          q: `It says: *"${F.waterAll} households received water services in June."* Which question catches the problem?`,
          options: ['Where is this number in the data?', 'Which rows did it use?', 'Does it say why?'],
          answer: 1,
          explain: `${F.waterAll} is a real count: Water households in **all three months**. The month filter was dropped. June alone had ${F.waterJune}.`,
        },
        {
          q: 'It says: *"Phone households were the least satisfied because phone interviews are rushed."* What is wrong with it, at least?',
          options: [
            'Nothing, if phone interviews really are shorter',
            'It claims a cause: the interview mode and satisfaction can go together without one causing the other',
            'Phone has too few households to count',
          ],
          answer: 1,
          explain: 'Even if both halves are true, "because" joins them as cause and effect. Households reached by phone may live elsewhere, or have received different services. You could say "phone households had the lowest satisfaction"; the reason needs more than this table.',
        },
        {
          q: `Kenya's electricity access has no value for 2021. An AI reports Kenya's 2019–2023 average as ${F.kenyaMeanAsZero}%. Which question catches it?`,
          options: ['Which rows did it use?', 'What did it do with blanks and units?', 'Does it say why?'],
          answer: 1,
          explain: `It added the four known years and divided by ${F.kenyaYears}, as if 2021 were 0%. The average of the ${F.kenyaKnownYears} years with data is ${F.kenyaMean}%; say that 2021 is missing.`,
        },
      ],
    },
    {
      id: 'recount',
      kind: 'answer',
      title: 'Count it again: the right rows',
      minutes: 6,
      body: `Households by month and service, from \`survey.csv\` (${F.households} households, April to June 2026):

${SERVICE_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'How many households who mainly received **Water** services were interviewed in **June**?',
          answer: F.waterJune,
          hint: 'Find the Water row, then the Jun column.',
          explain: `${F.waterJune}. Two filters: service Water and month June.`,
        },
        {
          q: 'How many Water households in **all three months**?',
          answer: F.waterAll,
          hint: 'The Water row, last column.',
          explain: `${F.waterAll}. A count with the month filter dropped is still a real number, which is why the missing filter is so easy to believe.`,
        },
        {
          q: 'What share of **June\'s** households were Water households? A percentage, one decimal place.',
          answer: round((F.waterJune / F.householdsJune) * 100),
          tolerance: 0.1,
          unit: '%',
          hint: 'June\'s Water households divided by all of June\'s households, times 100. Both numbers come from the Jun column.',
          explain: `${F.waterJune} ÷ ${F.householdsJune} × 100 = ${round((F.waterJune / F.householdsJune) * 100)}%. The filter applies to the denominator too: all of **June\'s** households, not all ${F.households}.`,
        },
      ],
    },
    {
      id: 'check-the-analysis',
      kind: 'spot',
      title: 'Check the AI: a full analysis',
      minutes: 12,
      task: `A colleague gave an AI tool all three sample files and the Kenya field office's budget sheet, and asked: *"Analyze the Meridian Development Fund's disbursements (January to June), Fundación Horizonte's survey (April to June) and the electricity data. What should the manager know?"* Here is its analysis. **Five lines are wrong.** Mark them and choose why. To check it you have the household table in the step before, the figures from Tutorials 4 and 5, and these:

| Figure | Value |
|---|--:|
| Payments in the **cleaned** disbursements file (Tutorial 3) | ${F.payments} |
| Their total, all six months | ${usd(F.total)} |
| Households by interview mode | In person ${F.inPerson}, SMS ${F.sms}, Phone ${F.households - F.inPerson - F.sms} |

Kenya's rows of \`indicators.csv\`:

${KENYA_TABLE}

The field office's budget lines (Tutorial 2):

${BUDGET_LINES}

${MADE_UP}`,
      reasons: ['A figure the data has no column for', 'Used the wrong rows (a missing filter)', 'Claims a cause the data can\'t show', 'Counts a missing value as zero', 'Adds different currencies'],
      lines: [
        { text: `The fund made ${F.payments} payments from January to June, worth ${usd(F.total)} in all.` },
        { text: `The average payment was ${usd(F.averagePayment)}.` },
        { text: `June disbursements were ${usd(F.june)}, up ${F.change}% on May.` },
        { text: `The payments reached ${n(F.invented)} beneficiaries, so the fund's reach is strong.`, wrong: true, reason: 0, explain: `\`disbursements.csv\` records payments, not people: no column could count beneficiaries. The ${n(F.invented)} was made up.` },
        { text: `With the Kenya office's water-point repairs (4,500,000), ${n(F.mixedTotal)} went to work in June.`, wrong: true, reason: 4, explain: `The repairs line is KES 4,500,000, in Kenyan shillings; June's disbursements are ${usd(F.june)}, in US dollars. Added together they make a number in no currency. Convert at a stated rate first, or report them separately.` },
        { text: `Fundación Horizonte interviewed ${F.households} households, most of them (${F.inPerson}) in person.` },
        { text: `Water was June's most common service: ${F.waterAll} households that month.`, wrong: true, reason: 1, explain: `${F.waterAll} is Water for all three months. June had ${F.waterJune}, tied with Sanitation.` },
        { text: `Half of all households walk ${F.walkMedian} minutes or less to safe water.` },
        { text: `Every SMS household that answered was satisfied (${F.smsYes} of ${F.smsAnswered}) because they live closest to water (a median walk of ${F.smsMedian} minutes): closer water points are what make households satisfied.`, wrong: true, reason: 2, explain: `The ${F.smsYes} of ${F.smsAnswered} and the ${F.smsMedian} minutes are right, but one comparison only shows them together. Households who answer by SMS have phones, may live in different places and may have received different services. Proving that closer water points raise satisfaction would need far more than this table.` },
        { text: `Kenya's access to electricity rose from ${F.kenya2019}% in 2019 to ${F.kenya2023}% in 2023.` },
        { text: `Kenya's average access over 2019–2023 was ${F.kenyaMeanAsZero}%.`, wrong: true, reason: 3, explain: `2021 is blank, and the AI counted it as 0%: the four known years divided by ${F.kenyaYears}. The average of the ${F.kenyaKnownYears} years with data is ${F.kenyaMean}%, with a note that 2021 is missing.` },
      ],
      success: 'All five sounded confident, and three of them used real numbers. That is the trap: the made-up figure, the mixed currencies, the dropped filter, the "because" and the zero for a missing year read exactly like the true lines around them. The five questions catch them; reading for tone doesn\'t.',
    },
    {
      id: 'corrected-findings',
      kind: 'rewrite',
      title: 'Write the corrected findings',
      minutes: 6,
      target: 'en',
      source: '**Programme lead, Fundación Horizonte:** The AI says water was our big service in June and that closer water points make households satisfied, judging by the SMS households. Can you confirm before I put it in the donor update?',
      task: `Reply in two or three sentences with what the data really shows: how many Water households June had (and that the AI's ${F.waterAll} was all three months), and what you can and can't say about the SMS households. Leave out the AI's ${n(F.invented)} beneficiaries.`,
      minWords: 20,
      mustUse: [
        { any: ['water'], label: 'the Water households' },
        { any: [`${F.waterJune}`, 'five water', 'five households in june', 'five in june', 'june had five', 'only five'], label: `June's real count (${F.waterJune})` },
        { any: [`${F.waterAll}`, 'three months', 'all months', 'april to june', 'whole quarter', 'all quarter'], label: `where the AI's ${F.waterAll} came from (all three months)` },
        { any: ['sms'], label: 'what about the SMS households' },
        { any: ['not prove*', "doesn't prove*", "don't prove*", 'no proof', 'not proof', 'not cause*', 'not the cause', 'not necessarily', "can't say*", 'cannot say*', "can't tell", 'cannot tell', 'not why', 'conclude', 'not show', "doesn't show", 'no evidence', 'not evidence', 'associat*', 'pattern', 'correlat*', 'coincid*'], label: 'that a pattern is not proof of a cause' },
      ],
      avoid: [
        { any: [`${F.waterAll} households in june`, `${F.waterAll} in june`, `june with ${F.waterAll}`, `june had ${F.waterAll}`, `june: ${F.waterAll}`], why: `${F.waterAll} is Water across all three months; June alone had ${F.waterJune}.` },
        { any: [`${n(F.invented)}`, `${F.invented}`, 'beneficiar*'], why: 'Leave the beneficiary figure out entirely, even to correct it: it was made up (disbursements.csv records payments, not people).' },
        { any: ['make households satisfied', 'makes households satisfied', 'make them satisfied', 'make them happy', 'makes them happy', 'sms makes', 'cause satisfaction', 'causes satisfaction', 'link is clear', 'clearly linked'], why: 'The data shows SMS households and satisfaction together, not that water points (or SMS) cause it.' },
      ],
      model: `Not quite. June had ${F.waterJune} Water households, tied with Sanitation; the AI's ${F.waterAll} is Water for all three months. Every SMS household that answered was satisfied (${F.smsYes} of ${F.smsAnswered}), but that is a pattern, not proof that closer water points cause it: households reached by SMS may differ in other ways.`,
    },
    {
      id: 'what-to-share',
      kind: 'quiz',
      title: 'What goes into an AI tool, and what comes back out',
      minutes: 4,
      questions: [
        {
          q: 'Which of these is fine to paste into an AI tool for practice, whatever tool you use?',
          options: [
            'This course\'s made-up `survey.csv`',
            'A real beneficiary list, with names, phone numbers and villages',
            'Staff salaries from the field office, to "spot anything odd"',
          ],
          answer: 0,
          explain: 'Made-up practice data harms nobody. Real beneficiary or staff data may only go where your organization\'s rules allow, often an approved tool, or nowhere: people who received help did not agree to have their details shared. Ask before you paste, not after.',
        },
        {
          q: 'The AI gives you a figure you can\'t find in the data. What should you do first?',
          options: [
            'Use it if it sounds about right',
            'Ask it which rows and which formula it used, then recompute it yourself',
            'Ask it whether it is sure',
          ],
          answer: 1,
          explain: 'A figure you can recompute is a figure you can defend. Asking "are you sure?" may just get you more confident text. The check is your own formula on the rows it names.',
        },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da6-four', front: 'The five questions for an AI analysis', back: 'Where is this number in the data? Which rows did it use? Does it say why? What did it divide by? What did it do with blanks and units?', tags: ['check the AI'], difficulty: 'medium' },
        { id: 'da6-madeup', front: 'A made-up number', back: 'A figure no cell or formula produces, often for something the data has no column for (people reached, in a file of payments). Precise is not the same as real.', tags: ['check the AI'], difficulty: 'easy' },
        { id: 'da6-filter', front: 'A missing filter', back: 'A real count of the wrong rows ("June" counted over three months). Check every condition in the question.', tags: ['check the AI'], difficulty: 'medium' },
        { id: 'da6-cause', front: 'Pattern or cause', back: 'Data shows what happened together. "Because", "caused", "drives" claim why; one comparison of two groups can\'t show it.', tags: ['check the AI'], difficulty: 'medium' },
        { id: 'da6-zero', front: 'A missing year', back: 'Not a zero. Average the years you have, and say which year is missing.', tags: ['check the AI'], difficulty: 'medium' },
        { id: 'da6-currency', front: 'Shillings plus dollars', back: 'A number in no currency. Convert at a stated rate first, or report them separately.', tags: ['check the AI'], difficulty: 'easy' },
        { id: 'da6-share', front: 'What to paste into an AI tool', back: 'Made-up or public data freely; real beneficiary or staff data only where your organization allows it.', tags: ['check the AI'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: check your own AI\'s analysis',
      minutes: 25,
      body: `This step uses the AI tool you already have (any chatbot or the AI in your spreadsheet), with **the course's made-up files only**. If your workplace has rules about AI tools, follow them; if you have no AI tool, ask a colleague to share an answer, or skip to step 3 with the analysis from the Check the AI step.

**1. Ask for an analysis.** Give it \`disbursements.csv\`, \`survey.csv\` and \`indicators.csv\` (upload or paste them) with this prompt:

\`\`\`text
These are made-up practice files: a small fund's disbursements (January to June 2026),
a household survey (April to June 2026) and electricity access by country (2019 to 2023).
Write a short analysis for a manager: disbursements by month, the change from May to June,
the most common service in June, satisfaction by interview mode, and Kenya's average access.
For every number, say which rows and which calculation you used.
\`\`\`

**2. Copy its answer** into a new tab of *Meridian analysis* named **ai check**, one claim per row in column A.

**3. Check each claim** against your **summary** tab from Tutorials 4 and 5, or with a new COUNTIFS or SUMIFS. In column B write ✓, ✗ or ?, and in column C the formula or cell that proves it. Expect these: May ${usd(F.may)}, June ${usd(F.june)} (+${F.change}%), ${F.waterJune} Water households in June (tied with Sanitation), and Kenya's average ${F.kenyaMean}% over the ${F.kenyaKnownYears} years with data.

**4. Ask the five questions** of every sentence with *because*, *so*, *drives* or *led to*, every figure with no column to come from, and every average that covers the missing year.

**5. Write a "How I checked it" line** at the top of the tab: how many claims you checked, how many were wrong and what you would tell your manager. You'll use it in Tutorial 7's one-page brief.`,
      downloads: SAMPLE_DOWNLOADS,
      checklist: [
        'I used only the course\'s made-up files with an AI tool',
        'My ai check tab lists every claim on its own row',
        'Each claim has ✓, ✗ or ? and the formula or cell that proves it',
        'I checked every "because", every figure with no column behind it, and the missing year',
        'The tab starts with a "How I checked it" line',
      ],
    },
  ],
};

export default checkTheAi;
