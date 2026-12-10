// Tutorial 4: summaries. Counts, totals, averages and percentages on the cleaned
// disbursements (Tutorial 3's result), percentage change and its denominator, the median
// against the average on skewed walking times, rates that don't add up (a population-
// weighted average against the plain average of three country rates), and the answer to
// Dana's question at last: disbursements are up overall, while two countries fell. Then
// a check of an AI summary with a wrong denominator, a contradiction, an average that
// hides the typical case and two rate mistakes, and a rewrite of the corrected summary.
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
import { SURVEY_CSV, INDICATORS_CSV, parseCsv, cleanDisbursements, usd, MADE_UP } from '../data';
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
export const CLEAN = cleanDisbursements();

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const MONTHS = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const COUNTRIES = ['Peru', 'Kenya', "Côte d'Ivoire", 'Unknown'];
const amount = (month, country) => CLEAN
  .filter((r) => r.date.startsWith(month) && (!country || r.country === country))
  .reduce((s, r) => s + r.amount_usd, 0);

const survey = parseCsv(SURVEY_CSV);
const minutes = survey.map((r) => Number(r.minutes_to_water));
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const yes = survey.filter((r) => r.satisfied === 'Yes').length;
const no = survey.filter((r) => r.satisfied === 'No').length;

// Access to electricity in 2023 and its change since 2019, by country (indicators.csv)
const indicators = parseCsv(INDICATORS_CSV);
const access = (iso3, year) => Number(indicators.find((r) => r.iso3 === iso3 && r.year === String(year)).access_electricity_pct);
const population = (iso3) => Number(indicators.find((r) => r.iso3 === iso3 && r.year === '2023').population_millions);
const ISO3 = [['PER', 'Peru'], ['KEN', 'Kenya'], ['CIV', "Côte d'Ivoire"]];
const pop2023 = ISO3.reduce((s, [c]) => s + population(c), 0);

// A short list for doing the median by hand
export const SEVEN = [5, 7, 8, 9, 12, 14, 95];

// Every figure the lesson quotes (course.test.js pins them)
export const FACTS = {
  payments: CLEAN.length,
  may: amount('2026-05'),
  june: amount('2026-06'),
  change: round(((amount('2026-06') - amount('2026-05')) / amount('2026-05')) * 100),
  wrongChange: round(((amount('2026-06') - amount('2026-05')) / amount('2026-06')) * 100),
  peruMay: amount('2026-05', 'Peru'),
  peruJune: amount('2026-06', 'Peru'),
  kenyaMay: amount('2026-05', 'Kenya'),
  kenyaJune: amount('2026-06', 'Kenya'),
  civMay: amount('2026-05', "Côte d'Ivoire"),
  civJune: amount('2026-06', "Côte d'Ivoire"),
  civShareJune: round((amount('2026-06', "Côte d'Ivoire") / amount('2026-06')) * 100),
  walkMean: round(mean(minutes)),
  walkMedian: median(minutes),
  walkMax: Math.max(...minutes),
  households: survey.length,
  yes,
  answered: yes + no,
  satisfiedOfAnswers: round((yes / (yes + no)) * 100),
  satisfiedOfAll: round((yes / survey.length) * 100),
  sevenMean: round(mean(SEVEN)),
  sevenMedian: median(SEVEN),
  access2023: Object.fromEntries(ISO3.map(([c]) => [c, access(c, 2023)])),
  accessPlain: round(mean(ISO3.map(([c]) => access(c, 2023)))),
  accessWeighted: round(ISO3.reduce((s, [c]) => s + access(c, 2023) * population(c), 0) / pop2023),
  accessGains: Object.fromEntries(ISO3.map(([c]) => [c, round(access(c, 2023) - access(c, 2019))])),
  accessGainsSum: round(ISO3.reduce((s, [c]) => s + access(c, 2023) - access(c, 2019), 0)),
  accessGainWeighted: round(ISO3.reduce((s, [c]) => s + (access(c, 2023) - access(c, 2019)) * population(c), 0) / pop2023),
  population: Object.fromEntries(ISO3.map(([c]) => [c, population(c)])),
};

const F = FACTS;
const cell = (month, country) => {
  const v = amount(month, country);
  return v ? usd(v) : '-';
};
const MONTH_TABLE = [
  `| Month | ${COUNTRIES.join(' | ')} | Total |`,
  `|---|${COUNTRIES.map(() => '--:').join('|')}|--:|`,
  ...MONTHS.map((m, i) => `| ${MONTH_NAMES[i]} | ${COUNTRIES.map((c) => cell(m, c)).join(' | ')} | **${usd(amount(m))}** |`),
].join('\n');

const ACCESS_TABLE = [
  '| Country | Access to electricity, 2023 | Change since 2019 | Population (millions) |',
  '|---|--:|--:|--:|',
  ...ISO3.map(([c, name]) => `| ${name} | ${F.access2023[c]}% | +${F.accessGains[c]} points | ${F.population[c]} |`),
].join('\n');

const CHART = svgChart({
  type: 'bar',
  title: 'Meridian Development Fund disbursements by month, January to June 2026 (cleaned; made-up data)',
  labels: MONTH_NAMES,
  values: MONTHS.map((m) => amount(m)),
  prefix: '$',
});

const summaries = {
  slug: 'summaries',
  number: 4,
  title: 'Summaries: totals, averages, percentages, and what an average hides',
  situation: 'The data is clean. Now Dana\'s question gets its answer: are disbursements down? A summary turns ' + CLEAN.length + ' rows into a few numbers someone can act on. Done well, it answers the question. Done carelessly (the wrong denominator, an average that hides the typical household, country rates added up as if they were money) it answers it wrong, with confidence.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['totals and counts', 'percentage change', 'the denominator', 'median and average', 'rates and weights', 'checking an AI summary'],
  aws: [],
  overview: 'Answer "are disbursements down?" with totals and a percentage change, learn why the denominator decides the answer, see what an average hides, combine country rates the right way, and correct an AI\'s summary.',
  steps: [
    {
      id: 'four-summaries',
      kind: 'read',
      title: 'Four numbers that summarise, and the one that compares',
      minutes: 7,
      body: `After Tutorial 3, \`disbursements.csv\` holds ${F.payments} clean payments. Four kinds of number summarise them:

| Summary | Answers | Example |
|---|---|---|
| **Count** | How many? | ${F.payments} payments |
| **Total** (sum) | How much altogether? | Disbursed in June: ${usd(F.june)} |
| **Average** (mean) | How much per item, if shared out evenly? | Total ÷ count |
| **Percentage** | What share, or how big a change? | Côte d'Ivoire's share of June: ${F.civShareJune}% |

Here is the cleaned amount by month and country (D1017's country is Unknown, as flagged in Tutorial 3):

${MONTH_TABLE}

${CHART}

${MADE_UP}

**Percentage change** compares two periods:

> change = (new − old) ÷ old × 100

The number you divide by is the **denominator**: the base you compare against. For "June compared with May", the base is May: (${usd(F.june)} − ${usd(F.may)}) ÷ ${usd(F.may)} × 100 = **+${F.change}%**.

So, Dana: **disbursements are not down overall; June is up ${F.change}% on May.** But the total hides the countries. Peru fell from ${usd(F.peruMay)} to ${usd(F.peruJune)}, and Kenya from ${usd(F.kenyaMay)} to ${usd(F.kenyaJune)}. The rise came from Côte d'Ivoire, at ${F.civShareJune}% of June's total. For a decision about which country teams to call, that split matters more than the total.

**A habit:** before you divide, say the denominator out loud. "Up ${F.change}% *on May*." "${F.civShareJune}% *of June's total*."`,
    },
    {
      id: 'work-it-out',
      kind: 'answer',
      title: 'Work it out: totals and a percentage change',
      minutes: 8,
      body: `Use the table above. A calculator is fine. Round percentages to one decimal place.

${MONTH_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'How much was disbursed in **May**, in dollars?',
          answer: F.may,
          tolerance: 1,
          hint: 'Read it from the Total column.',
          explain: `${usd(F.may)}, from the Total column for May (the duplicate is already gone).`,
        },
        {
          q: 'By what percentage did the total change from May to June?',
          answer: F.change,
          tolerance: 0.15,
          unit: '%',
          hint: '(June − May) ÷ May × 100. The base is May.',
          explain: `(${usd(F.june)} − ${usd(F.may)}) ÷ ${usd(F.may)} × 100 = ${F.change}%. Up, not down.`,
        },
        {
          q: 'By how many dollars did **Peru\'s** disbursements fall from May to June? Type the size of the fall, with no minus sign.',
          answer: F.peruMay - F.peruJune,
          tolerance: 1,
          hint: 'Peru in May minus Peru in June.',
          explain: `${usd(F.peruMay)} − ${usd(F.peruJune)} = ${usd(F.peruMay - F.peruJune)}. The total rose while Peru fell.`,
        },
        {
          q: 'What share of June\'s total went to Côte d\'Ivoire, as a percentage?',
          answer: F.civShareJune,
          tolerance: 0.15,
          unit: '%',
          hint: 'Côte d\'Ivoire in June ÷ June\'s total × 100.',
          explain: `${usd(F.civJune)} ÷ ${usd(F.june)} × 100 = ${F.civShareJune}%.`,
        },
      ],
    },
    {
      id: 'average-hides',
      kind: 'read',
      title: 'What an average hides',
      minutes: 5,
      body: `Seven households walk this many minutes to their nearest safe water point:

> ${SEVEN.join(', ')}

- The **average** (mean) is the total shared out evenly: ${SEVEN.join(' + ')} = ${SEVEN.reduce((a, b) => a + b, 0)}, divided by ${SEVEN.length} = **${F.sevenMean} minutes**.
- The **median** is the middle value once the numbers are in order. With seven numbers it is the 4th: **${F.sevenMedian} minutes**. With an even count, it is halfway between the two middle numbers.

Six of the seven walk 14 minutes or less, yet the average says about 21. One long walk (95 minutes) pulls the average up and barely moves the median. Data like this, with a few very large values, is called **skewed**. Walking times, household incomes and project costs often are.

All ${F.households} households in \`survey.csv\` show the same pattern: the average walk is **${F.walkMean} minutes**, but the median is **${F.walkMedian} minutes**.

**Which to report?**
- For "what does a typical household experience?", the **median**.
- For "how much in total?", or when values are spread evenly, the **average**.
- Often both, plus the worst case: "a median of ${F.walkMedian} minutes; the average is ${F.walkMean} because a few households walk much further, the furthest ${F.walkMax} minutes." Those few are often the people a programme most needs to reach.`,
      sources: [SRC.excelMedian, SRC.sheetsMedian],
    },
    {
      id: 'median-by-hand',
      kind: 'answer',
      title: 'Average and median by hand',
      minutes: 4,
      body: `The same seven walks, in minutes: **${SEVEN.join(', ')}**. Then the last one is fixed: it was a data-entry error, and the real walk was 15 minutes.`,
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
      id: 'rates',
      kind: 'read',
      title: 'Rates don\'t add up, and averages of them need weights',
      minutes: 5,
      body: `Much development data comes as **rates**: the share of people with electricity, a school enrolment rate, a poverty rate. They behave differently from money. Here is \`indicators.csv\` for 2023:

${ACCESS_TABLE}

${MADE_UP}

**You can't add rates.** Peru gained ${F.accessGains.PER} points, Kenya ${F.accessGains.KEN} and Côte d'Ivoire ${F.accessGains.CIV}. Added, that is ${F.accessGainsSum} points, but no country and no person gained ${F.accessGainsSum} points. Each gain is a share of a different population.

**An average of rates needs weights.** The plain average of the three 2023 rates is (${ISO3.map(([c]) => F.access2023[c]).join(' + ')}) ÷ 3 = **${F.accessPlain}%**. That treats Peru's ${F.population.PER} million people and Kenya's ${F.population.KEN} million as if they counted the same. The share of **all the people** in the three countries with electricity weights each rate by its population:

> (rate × population, added up for each country) ÷ total population

That gives **${F.accessWeighted}%**: lower, because Kenya, the country with the lowest rate, has the most people. The same goes for the change: weighted by population, the three countries together gained ${F.accessGainWeighted} points, not ${F.accessGainsSum}.

**Which to report?** For "how many people have electricity?", the weighted figure. For "how is the typical country doing?", the plain average of countries can be fine, if you say that is what it is.`,
    },
    {
      id: 'weights-check',
      kind: 'answer',
      title: 'Work it out: a weighted average',
      minutes: 4,
      body: `The 2023 rates and populations again:

${ACCESS_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'What is the plain average of the three 2023 rates, to one decimal place?',
          answer: F.accessPlain,
          tolerance: 0.1,
          unit: '%',
          hint: 'Add the three rates and divide by 3.',
          explain: `(${ISO3.map(([c]) => F.access2023[c]).join(' + ')}) ÷ 3 = ${F.accessPlain}%. An average of countries, not of people.`,
        },
        {
          q: 'What share of all the people in the three countries had electricity in 2023? One decimal place.',
          answer: F.accessWeighted,
          tolerance: 0.1,
          unit: '%',
          hint: 'Multiply each rate by its population, add the three, and divide by the total population.',
          explain: `(${ISO3.map(([c]) => `${F.access2023[c]} × ${F.population[c]}`).join(' + ')}) ÷ ${pop2023} = ${F.accessWeighted}%.`,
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
          q: `${F.yes} households said they were satisfied, ${F.answered - F.yes} said they were not, and ${F.households - F.answered} didn't answer. What share of the households **who answered** were satisfied?`,
          options: [`${F.satisfiedOfAll}% (${F.yes} ÷ ${F.households})`, `${F.satisfiedOfAnswers}% (${F.yes} ÷ ${F.answered})`, `${round((F.answered / F.households) * 100)}% (${F.answered} ÷ ${F.households})`, 'It can\'t be worked out'],
          answer: 1,
          explain: `The question is about the households who answered, so the denominator is ${F.answered}. Dividing by ${F.households} counts the ${F.households - F.answered} blanks as unhappy (Tutorial 2: a blank is "no answer").`,
        },
        {
          q: 'A budget went from 100 to 150, then back from 150 to 100. What are the two changes?',
          options: ['+50%, then −50%', '+50%, then −33.3%', '+33.3%, then −50%', '+50%, then −66.7%'],
          answer: 1,
          explain: 'The base changes: 50 ÷ 100 = +50%, then 50 ÷ 150 = −33.3%. The same 50 is a different percentage of a different base.',
        },
        {
          q: `Someone says June was "${F.wrongChange}% higher than May". What did they divide by?`,
          options: ['May', 'June', 'The total for the half-year', 'The number of payments'],
          answer: 1,
          explain: `(June − May) ÷ June gives ${F.wrongChange}%: the right difference over the wrong base. Compared with May, the base is May: ${F.change}%.`,
        },
        {
          q: 'School enrolment rose 4 points in one district and 6 in another. Someone reports "enrolment rose 10 points". What is wrong?',
          options: ['Nothing', 'Rates can\'t be added: each is a share of a different group. Report each, or a weighted change for both districts together', 'It should be 5 points', 'Enrolment can\'t rise'],
          answer: 1,
          explain: 'Added rates describe nobody. The plain average (5 points) treats both districts as equal; weight by the number of children to get the change for both together.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: its summary for Dana',
      minutes: 9,
      task: `A colleague gave an AI tool the cleaned disbursements, the survey and the indicators, and asked for "a short summary for my manager". **Five lines are wrong.** Mark them and choose why. Use the tables and figures from this tutorial.`,
      reasons: ['Wrong denominator', 'Says something the numbers contradict', 'Reports the mean as the typical household', 'Adds or averages rates the wrong way'],
      lines: [
        { text: `The fund disbursed ${usd(F.june)} in June, up from ${usd(F.may)} in May.` },
        { text: `That is a rise of ${F.wrongChange}%.`, wrong: true, reason: 0, explain: `It divided by June. Compared with May, the base is May: (${usd(F.june)} − ${usd(F.may)}) ÷ ${usd(F.may)} = ${F.change}%.` },
        { text: `Peru's disbursements fell from ${usd(F.peruMay)} to ${usd(F.peruJune)}.` },
        { text: 'Every country received more in June, led by Côte d\'Ivoire.', wrong: true, reason: 1, explain: 'Peru and Kenya both fell. Only Côte d\'Ivoire rose. A line like this, after the line about Peru, should make you stop and check.' },
        { text: `A typical household walks ${Math.round(F.walkMean)} minutes to safe water (the average).`, wrong: true, reason: 2, explain: `The average is pulled up by a few very long walks. The typical household, the median, walks ${F.walkMedian} minutes.` },
        { text: `${F.satisfiedOfAnswers}% of the households who answered were satisfied (${F.yes} of ${F.answered}).` },
        { text: `Across the three countries, ${F.accessPlain}% of people had electricity in 2023.`, wrong: true, reason: 3, explain: `${F.accessPlain}% is the plain average of three country rates. Of all the people in the three countries, weighting each rate by its population, ${F.accessWeighted}% had electricity: Kenya, the lowest, has the most people.` },
        { text: `Access to electricity rose ${F.accessGainsSum} points across the three countries between 2019 and 2023.`, wrong: true, reason: 3, explain: `${F.accessGainsSum} is the three countries' gains added together (${ISO3.map(([c]) => F.accessGains[c]).join(' + ')}). Rates can't be added; weighted by population, the region gained ${F.accessGainWeighted} points.` },
      ],
      success: 'The AI wasn\'t lazy with the arithmetic. It chose the wrong base, the wrong kind of average, and treated rates as if they were money, and it said something its own previous line contradicts. Every one of those lines sounded reasonable. That is why "what did you divide by, and what does this number describe?" is the first question to ask any summary.',
    },
    {
      id: 'write-the-answer',
      kind: 'rewrite',
      title: 'Write the answer for Dana',
      minutes: 6,
      target: 'en',
      source: '**Dana:** Quick one: are disbursements down?',
      task: `Write Dana a two- or three-sentence answer with the right numbers. Say whether disbursements are down overall, give the percentage change from May to June, and say what happened to Peru. Leave out the AI's ${F.wrongChange}% and its "every country received more".`,
      minWords: 20,
      mustUse: [
        { any: ['disburs*', 'payment*', 'paid', 'amount*', 'spend*', 'spent', 'funds', 'money'], label: 'what is measured (the amount disbursed)' },
        { any: [`${F.change}*`, `${String(F.change).replace('.', ',')}*`, `${Math.round(F.change)} %`, `${Math.round(F.change)} percent`], label: `the change from May to June (${F.change}%)` },
        { any: ['up', 'rose', 'rise*', 'grew', 'grow*', 'higher', 'increase*', 'more', 'not down', "isn't down", "aren't down"], label: 'that the total rose overall' },
        { any: ['peru'], label: 'what happened to Peru' },
        { any: ['fell', 'fall*', 'drop*', 'lower', 'decline*', 'decrease*', 'less', 'shrank', 'peru down', 'peru is down', 'peru was down', 'peru went down', 'down from', 'down to'], label: 'that Peru fell' },
      ],
      avoid: [
        { any: [`${F.wrongChange}*`], why: 'That figure divides by June. Compared with May, divide by May.' },
        { any: ['down 65*', 'down by 65*', 'fell 65*', 'fell by 65*', 'drop* 65*', 'drop* by 65*', 'decrease* 65*', 'decrease* by 65*', 'decline* 65*', 'decline* by 65*'], why: `The total rose by ${F.change}%; it was Peru and Kenya that fell.` },
        { any: ['every country', 'every other country', 'all countries grew', 'all countries rose', 'all three countries rose', 'all three countries grew', 'peru rose', 'peru grew', 'peru increased', 'peru went up', 'peru is up', 'peru was up'], why: 'Peru and Kenya fell; only Côte d\'Ivoire rose.' },
        { any: [`${F.change}% lower`, `${F.change} % lower`, `${F.change} percent lower`, `${F.change}% less`, `${F.change} percent less`], why: `The total is ${F.change}% higher than May, not lower: it was Peru and Kenya that fell.` },
      ],
      model: `No, disbursements are not down overall: the fund paid out ${usd(F.june)} in June, up ${F.change}% on May's ${usd(F.may)}. But Peru fell from ${usd(F.peruMay)} to ${usd(F.peruJune)} and Kenya also fell; the rise came from Côte d'Ivoire, so the calls should go to the Peru and Kenya teams.`,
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
        { id: 'da4-rates-add', front: 'Can you add country rates?', back: 'No. Each is a share of a different population; the sum describes nobody.', tags: ['rates'], difficulty: 'medium' },
        { id: 'da4-weights', front: 'The share of all the people in several countries', back: 'Weight each country\'s rate by its population: (rate × population, summed) ÷ total population.', tags: ['rates'], difficulty: 'medium' },
        { id: 'da4-total-hides', front: 'What a total can hide', back: 'Opposite moves underneath it: disbursements up overall while two countries fell.', tags: ['summaries'], difficulty: 'medium' },
        { id: 'da4-ai', front: 'First question for any summary, yours or an AI\'s', back: '"What did you divide by, and what does this number describe?"', tags: ['check the AI'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: a summary tab',
      minutes: 30,
      body: `Open *Meridian analysis*. You'll summarise the **clean** tab from Tutorial 3 (date in column B, country in C, amount in F), the **survey** tab (minutes to water in F, satisfied in G) and the **indicators** tab (year in C, access in D, population in E). Make a new tab named **summary**. The formulas work the same in Excel and Google Sheets. (If your spreadsheet uses a comma for decimals, as in much of Europe and Latin America, it separates a formula's parts with \`;\` instead of \`,\`.)

**1. Disbursements by month.** In A1 type *Month*, and in A2 and A3 type *May* and *June*. In B2, May's total:

\`\`\`text
=SUMIFS(clean!F:F, clean!B:B, ">="&DATE(2026,5,1), clean!B:B, "<"&DATE(2026,6,1))
\`\`\`

SUMIFS adds the first column (the amount) for the rows where every condition is met: here, a date on or after 1 May and before 1 June. \`DATE(2026,5,1)\` makes the date 1 May 2026, and \`">="&\` glues "on or after" to the front of it. In B3, June: the same with \`DATE(2026,6,1)\` and \`DATE(2026,7,1)\`. You should get ${usd(F.may)} and ${usd(F.june)}. If you get 0, check that column B holds real dates: \`=ISNUMBER(clean!B2)\` should say TRUE. FALSE means the dates came in as text, which SUMIFS can't compare with a date: import \`disbursements.csv\` again as in Start here, so the spreadsheet reads them as dates, and redo Tutorial 3's fixes.

**2. The change.** In B4: \`=(B3-B2)/B2\`, formatted as a percentage with one decimal place (a percentage format may show no decimals, or two, until you set one). It should read ${F.change}%.

**3. By country.** Add a condition pair for the country, for example Peru in May:

\`\`\`text
=SUMIFS(clean!F:F, clean!B:B, ">="&DATE(2026,5,1), clean!B:B, "<"&DATE(2026,6,1), clean!C:C, "Peru")
\`\`\`

Fill in Peru, Kenya and Côte d'Ivoire for May and June. Count payments the same way, with **COUNTIFS** (the same conditions, with no column to add).

**4. Walking times.** \`=MEDIAN(survey!F:F)\` and \`=AVERAGE(survey!F:F)\`: ${F.walkMedian} and about ${F.walkMean}. Write next to them which one you'd report, and why.

**5. Satisfaction, with the right denominator.** \`=COUNTIFS(survey!G:G, "Yes") / (COUNTIFS(survey!G:G, "Yes") + COUNTIFS(survey!G:G, "No"))\`: ${F.satisfiedOfAnswers}% of those who answered, with one decimal place.

**6. A weighted rate.** On the **indicators** tab, in F1 type *access × population*, and in F2 \`=D2*E2\`, filled down. Then, on the summary tab:

\`\`\`text
=SUMIFS(indicators!F:F, indicators!C:C, 2023) / SUMIFS(indicators!E:E, indicators!C:C, 2023)
\`\`\`

It should read ${F.accessWeighted} (the share of all the people, in %). Next to it, write the plain average of the three rates, ${F.accessPlain}, and one line on which one answers "how many people have electricity?".

**Optional, a pivot table:** a pivot table builds the same kind of summary for you: you pick a column to group by and a column to add up, and it makes the table. Select the clean data, then **Insert ► PivotTable** in Excel or **Insert ► Pivot table** in Google Sheets. Put *country* in Rows and *amount_usd* in Values. It adds up all six months, so the totals per country should read ${COUNTRIES.map((c) => `${c} ${usd(MONTHS.reduce((t, m) => t + amount(m, c), 0))}`).join(', ')} (${usd(MONTHS.reduce((t, m) => t + amount(m), 0))} in all). Unknown is D1017, flagged in Tutorial 3.`,
      checklist: [
        `My summary tab shows May ${usd(F.may)} and June ${usd(F.june)}`,
        `It shows the change as +${F.change}%, with May as the base`,
        'It shows Peru, Kenya and Côte d\'Ivoire for May and June',
        `It reports the median walk (${F.walkMedian} minutes) and says why it beats the average here`,
        `It shows satisfaction as ${F.satisfiedOfAnswers}% of the households who answered`,
        `It shows the population-weighted access rate (${F.accessWeighted}%) and says what the plain average describes`,
      ],
      sources: [SRC.excelSumifs, SRC.sheetsSumifs, SRC.excelCountifs, SRC.sheetsCountifs, SRC.excelMedian, SRC.sheetsMedian, SRC.excelPivot, SRC.sheetsPivot],
    },
  ],
};

export default summaries;
