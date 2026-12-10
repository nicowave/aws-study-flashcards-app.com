// Data Analytics Basics: the sample files keep the problems later tutorials teach
// with, facts in the steps match the data, every outside fact cites a fresh source,
// and the made-up data is said to be made up.
import { describe, it, expect } from 'vitest';
import course from './index';
import { DISBURSEMENTS_CSV, SURVEY_CSV, INDICATORS_CSV, SAMPLE_DOWNLOADS, MADE_UP, parseCsv, columnsOf, cleanDisbursements } from './data';
import { monthsCovered } from './tutorials/01-ask-a-question';
import { blankSatisfied } from './tutorials/02-data-you-can-trust';
import { FACTS } from './tutorials/03-cleaning';
import { FACTS as SUMMARY } from './tutorials/04-summaries';
import { FACTS as CHARTS } from './tutorials/05-honest-charts';
import { FACTS as AI } from './tutorials/06-check-the-ai';
import { FACTS as BRIEF } from './tutorials/07-present-it';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const payments = parseCsv(DISBURSEMENTS_CSV);
const survey = parseCsv(SURVEY_CSV);
const indicators = parseCsv(INDICATORS_CSV);
const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));
const allText = JSON.stringify(course);

describe('sample files', () => {
  it('have the columns the lessons describe', () => {
    expect(columnsOf(DISBURSEMENTS_CSV)).toEqual(['disbursement_id', 'date', 'country', 'iso3', 'sector', 'amount_usd']);
    expect(columnsOf(SURVEY_CSV)).toEqual(['household_id', 'interview_date', 'mode', 'service', 'area', 'minutes_to_water', 'satisfied']);
    expect(columnsOf(INDICATORS_CSV)).toEqual(['country', 'iso3', 'year', 'access_electricity_pct', 'population_millions']);
  });

  it('keep the planted problems listed in data.js, and no others', () => {
    const byId = (id) => payments.filter((r) => r.disbursement_id === id);
    expect([byId('D1017')[0].country, byId('D1017')[0].iso3]).toEqual(['', '']);
    expect(byId('D1029')[0].date).toBe('03/15/2026');
    expect([byId('D1036')[0].country, byId('D1049')[0].country]).toEqual(["Cote d'Ivoire", 'Ivory Coast']);
    expect([byId('D1036')[0].iso3, byId('D1049')[0].iso3]).toEqual(['CIV', 'CIV']);
    expect(byId('D1023')[0].amount_usd).toBe('270');
    expect(byId('D1052')).toHaveLength(2);
    const NAMES = { PER: 'Peru', KEN: 'Kenya', CIV: "Côte d'Ivoire" };
    const odd = payments.filter((r) => NAMES[r.iso3] !== r.country || !/^2026-0[1-6]-\d{2}$/.test(r.date) || Number(r.amount_usd) < 1000);
    expect(odd.map((r) => r.disbursement_id).sort()).toEqual(['D1017', 'D1023', 'D1029', 'D1036', 'D1049']);
    const ids = payments.map((r) => r.disbursement_id);
    expect(ids.length - new Set(ids).size).toBe(1);
    // Whole dollars everywhere (the one slip is D1023)
    for (const r of payments) expect(/^\d+$/.test(r.amount_usd)).toBe(true);
  });

  it('cover the months and values the lessons say', () => {
    expect(monthsCovered).toBe(6);
    expect(payments.at(-1).date).toBe('2026-06-25');
    expect(new Set(survey.map((r) => r.interview_date.slice(0, 7)))).toEqual(new Set(['2026-04', '2026-05', '2026-06']));
    expect(new Set(survey.map((r) => r.satisfied))).toEqual(new Set(['Yes', 'No', '']));
    expect(blankSatisfied).toBe(4);
    // Tutorial 2's data dictionary check names these values
    expect([...new Set(survey.map((r) => r.mode))].sort()).toEqual(['In person', 'Phone', 'SMS']);
    expect([...new Set(survey.map((r) => r.service))].sort()).toEqual(['Credit', 'Sanitation', 'Training', 'Water']);
    expect([...new Set(survey.map((r) => r.area))].sort()).toEqual(['Peri-urban', 'Rural', 'Urban']);
    expect(survey[0].interview_date).toBe('2026-04-03');
    expect(columnsOf(SURVEY_CSV)).not.toContain('household_size');
    // indicators.csv: 3 countries × 5 years, one blank on purpose
    expect(indicators).toHaveLength(15);
    expect(indicators.filter((r) => r.access_electricity_pct === '').map((r) => `${r.iso3} ${r.year}`)).toEqual(['KEN 2021']);
  });

  it('Tutorial 3 quotes these', () => {
    expect(FACTS).toEqual({ rows: 65, duplicates: 1, duplicateAmount: 78000, badCountries: 3, spellings: 3, oddDates: 1, unitRows: 1, unitTyped: 270, unitShortfall: 269730, blankAmount: 92000, paymentsAfter: 64, totalBefore: 13943270, totalAfter: 14135000 });
    expect(FACTS.totalAfter - FACTS.totalBefore).toBe(FACTS.unitShortfall - FACTS.duplicateAmount);
    expect(cleanDisbursements()).toHaveLength(64);
    const [a, b] = ['D1005', 'D1006'].map((id) => payments.find((r) => r.disbursement_id === id));
    expect([a.country, b.country, a.sector !== b.sector, (Date.parse(b.date) - Date.parse(a.date)) / 86400000]).toEqual(['Peru', 'Peru', true, 3]);
  });

  it('Tutorial 4 quotes these (the answer to Dana: up overall, Peru and Kenya down)', () => {
    expect(SUMMARY).toMatchObject({ payments: 64, may: 1729000, june: 2865500, change: 65.7, wrongChange: 39.7, peruMay: 708000, peruJune: 181000, kenyaMay: 884500, kenyaJune: 605000, civShareJune: 72.6, walkMean: 22.7, walkMedian: 13, walkMax: 95, yes: 36, answered: 47, satisfiedOfAnswers: 76.6, satisfiedOfAll: 70.6, sevenMean: 21.4, sevenMedian: 9, accessPlain: 74.5, accessWeighted: 71.4, accessGainsSum: 12.4 });
    expect(SUMMARY.civJune).toBeGreaterThan(SUMMARY.civMay);
    // The weighted figure is the lower one, as the lesson says (Kenya, the lowest rate, has the most people)
    expect(SUMMARY.accessWeighted).toBeLessThan(SUMMARY.accessPlain);
    expect(SUMMARY.accessGainWeighted).toBeLessThan(SUMMARY.accessGainsSum);
  });
});

describe('lesson text', () => {
  it('cites a source read within the last year wherever it cites one', () => {
    const now = Date.now();
    for (const { t, s } of steps) {
      for (const src of s.sources || []) {
        const age = (now - Date.parse(`${src.checked}T00:00:00Z`)) / 86400000;
        expect([`${t.slug}/${s.id}`, src.url, age <= 365]).toEqual([`${t.slug}/${s.id}`, src.url, true]);
      }
    }
  });

  it('never calls a live AI, and says the practice answers are written in advance', () => {
    const start = course.tutorials[0].steps.find((s) => s.id === 'how-it-works').body;
    expect(start).toMatch(/written in advance/);
    expect(course.faq.map((f) => f.a).join(' ')).toMatch(/written in advance/);
  });

  it('says the data is made up wherever a step shows it, and names real organizations only as job context', () => {
    // Every step that shows rows of a sample file carries the made-up line
    for (const { t, s } of steps) {
      const shown = [s.body, s.task].filter(Boolean).join('\n');
      if (/\| (disbursement_id|household_id|country \| iso3) \|/.test(shown)) expect([`${t.slug}/${s.id}`, shown.includes(MADE_UP)]).toEqual([`${t.slug}/${s.id}`, true]);
    }
    // Real organizations appear only in the job-context sentence, with the disclaimer beside it
    const start = course.tutorials[0].steps.find((s) => s.id === 'how-it-works').body;
    expect(start).toMatch(/not affiliated with or endorsed by/);
    for (const org of ['World Bank', 'IDB', 'IMF', 'IFC']) {
      expect([org, allText.split(org).length - 1]).toEqual([org, start.split(org).length - 1]);
    }
    expect(allText).not.toMatch(/Sample Co|sales\.csv|tickets\.csv/);
  });

  it('turns down the rewrite answers that keep the vague request or count payments', () => {
    const write = steps.find(({ s }) => s.id === 'write-the-question').s;
    expect(checkRewrite('Are disbursements down?', write).ok).toBe(false);
    expect(checkRewrite('Did the number of payments in June 2026 fall compared with May 2026 for the whole portfolio?', write).ok).toBe(false);
    expect(checkRewrite('Was the amount disbursed in June 2026 lower than in May 2026, and why, for each country?', write).ok).toBe(false);
    expect(checkRewrite('Did the number of disbursements in June 2026 drop compared with May 2026 for each country?', write).ok).toBe(false);
    // Dana's own words give a direction ("down") and a deadline ("before"), not a baseline
    expect(checkRewrite('Are disbursements down this month for the whole fund? Can you pull the numbers before Thursday?', write).ok).toBe(false);
    expect(checkRewrite('Did the total amount paid out in dollars drop in June compared with May, for the whole portfolio and each country?', write).ok).toBe(true);
    expect(checkRewrite('Was June 2026 disbursed amount below May 2026 for the fund and by country?', write).ok).toBe(true);
    expect(checkRewrite('Was the total disbursed in Jun lower than in May, for the whole portfolio and each country?', write).ok).toBe(true);
  });

  it('keeps meta.json safe to put in the page\'s <meta> tags (no straight quotes or angle brackets)', () => {
    for (const key of ['title', 'pageTitle', 'description']) expect([key, /["<>]/.test(course[key])]).toEqual([key, false]);
  });

  it('accepts the months count with its unit, and either country column', () => {
    const qs = steps.find(({ s }) => s.id === 'read-the-file').s.questions;
    expect(['6', '6 months', ' 6 Months'].map((x) => checkAnswer(qs[2], x))).toEqual([true, true, true]);
    expect(checkAnswer(qs[2], '7')).toBe(false);
    expect(['iso3', 'country', 'the country column'].map((x) => checkAnswer(qs[1], x))).toEqual([true, true, true]);
    expect(checkAnswer(qs[1], 'sector')).toBe(false);
  });

  it('has a free Start here and a free Tutorial 1, then paid tutorials', () => {
    expect(course.tutorials.map((t) => [t.number, t.free])).toEqual([[0, true], [1, true], [2, false], [3, false], [4, false], [5, false], [6, false], [7, false]]);
  });

  it('offers the downloads as UTF-8 a spreadsheet can read (Côte d\'Ivoire keeps its ô)', () => {
    for (const d of SAMPLE_DOWNLOADS) expect(d.content().charCodeAt(0)).toBe(0xfeff);
    expect(parseCsv(DISBURSEMENTS_CSV)[0].disbursement_id).toBe('D1001');
  });
});

describe('Tutorial 4: the written answer for Dana', () => {
  const step = course.tutorials.find((t) => t.slug === 'summaries').steps.find((s) => s.id === 'write-the-answer');
  it('refuses "down 65.7%": the total rose', () => {
    expect(checkRewrite('Yes, disbursements are down 65.7% from May to June, and Peru fell from $708,000 to $181,000 as well this month.', step).ok).toBe(false);
  });
  it('accepts more decimals than the lesson shows', () => {
    expect(checkRewrite('No, disbursements rose 65.73% from May to June overall, but Peru fell from $708,000 to $181,000, so call the country teams.', step).ok).toBe(true);
  });
  it('wants Peru to fall and the total to rise, whatever words are used', () => {
    expect(checkRewrite('Disbursements are not down: they rose 65.7% from May to June, and Peru rose as well, along with every country.', step).ok).toBe(false);
    expect(checkRewrite('Disbursements are 65.7% lower in June than May; Peru fell from $708,000 to $181,000, with more cuts in Kenya.', step).ok).toBe(false);
    expect(checkRewrite('No: disbursements rose 65.7% from May to June overall, but Peru decreased from $708,000 to $181,000, so call the Peru team before July.', step).ok).toBe(true);
  });
});

describe('Tutorial 5: honest charts', () => {
  it('quotes the figures the data gives', () => {
    expect(CHARTS).toMatchObject({ peru: 3162000, kenya: 3641500, civ: 7239500, peruAboveCut: 162000, kenyaAboveCut: 641500, looksTimes: 4, kenyaMorePct: 15.2, unknown: 92000, may: 1729000, june: 2865500, change: 65.7, topSector: 'Health', sectors: 5, satRural: 77.8, satPeri: 76.2, satUrban: 75, urbanHouseholds: 9, urbanAnswered: 8 });
    expect(CHARTS.change).toBe(SUMMARY.change);
  });
  const step = course.tutorials.find((t) => t.slug === 'honest-charts').steps.find((s) => s.id === 'title-as-sentence');
  it('takes a title with the finding, and refuses a label or the wrong direction', () => {
    expect(checkRewrite('Disbursements jumped 65.7% from May to June', step).ok).toBe(true);
    expect(checkRewrite('Disbursements by month, January to June 2026', step).ok).toBe(false);
    expect(checkRewrite('June disbursements fell 65.7% compared with May', step).ok).toBe(false);
    expect(checkRewrite('Disbursements rose 65.7% in June after May\'s drop', step).ok).toBe(true);
    expect(checkRewrite('June disbursements 65.7% above May', step).ok).toBe(true);
    expect(checkRewrite('June payments up 66 % on May', step).ok).toBe(true);
  });
});

describe('Tutorial 6: check the AI', () => {
  it('quotes the figures the data gives', () => {
    expect(AI).toMatchObject({ payments: 64, total: 14135000, averagePayment: 220859, may: 1729000, june: 2865500, change: 65.7, households: 51, waterJune: 5, waterAll: 21, householdsJune: 17, inPerson: 27, sms: 18, smsYes: 16, smsAnswered: 16, smsMedian: 7, walkMedian: 13, kenya2019: 49.7, kenya2023: 56.5, kenyaYears: 5, kenyaKnownYears: 4, kenyaMean: 53.2, kenyaMeanAsZero: 42.6, mixedTotal: 7365500 });
    expect(AI.change).toBe(SUMMARY.change);
  });
  it('plants a number disbursements.csv has no column for', () => {
    expect(AI.disbursementColumns.some((c) => /benefic|people|household|reach/i.test(c))).toBe(false);
  });
  const step = course.tutorials.find((t) => t.slug === 'check-the-ai').steps.find((s) => s.id === 'corrected-findings');
  it('takes a correct reply and refuses the AI\'s claims', () => {
    expect(checkRewrite('June had 5 Water households; the 21 was all three months. Every SMS household that answered was satisfied, but that does not prove closer water points are the cause.', step).ok).toBe(true);
    expect(checkRewrite('June had 5 Water households, not 21 (that is all three months). SMS households are happy because they live close to water, and we reached 38,000 beneficiaries.', step).ok).toBe(false);
    expect(checkRewrite('Water had 5 households in June versus 9 in May; the 21 was all three months. SMS is great since those households live close to water, so closer water points make households satisfied.', step).ok).toBe(false);
    expect(checkRewrite('June had 5 Water households; the 21 covers all three months. SMS households were satisfied, but we can\'t say that\'s because of the water points.', step).ok).toBe(true);
    expect(checkRewrite('June had 5 Water households; the 21 covers all three months. SMS households were satisfied, but we cannot conclude the water points are why.', step).ok).toBe(true);
    expect(checkRewrite('June had 5 Water households; the 21 covers all three months. SMS households were satisfied; there is no evidence the water points caused it.', step).ok).toBe(true);
    expect(checkRewrite('June had 5 Water households; the 21 covers all three months. The link is clear for SMS: closer water points cause satisfaction.', step).ok).toBe(false);
    expect(checkRewrite('Water was big in June with 21 households over all three months; five SMS households said yes, and SMS and satisfaction go together, which is not proof.', step).ok).toBe(false);
  });
});

describe('Tutorial 7: present it', () => {
  it('quotes the figures the data gives', () => {
    expect(BRIEF).toMatchObject({ rawRows: 65, payments: 64, may: 1729000, june: 2865500, change: 65.7, peruMay: 708000, peruJune: 181000, kenyaMay: 884500, kenyaJune: 605000, civShareJune: 72.6, april: 3434500, bigPayment: 1440000, bigPaymentId: 'D1056', bigPaymentSector: 'Roads', bigPaymentCountry: "Côte d'Ivoire", bigPaymentShare: 50.3 });
    expect(BRIEF.civJune).toBeGreaterThan(BRIEF.civMay);
    expect(BRIEF.invented).toBe(AI.invented);
  });
  it('the course meta adds up the tutorials\' hours', () => {
    expect(course.tutorials.reduce((h, t) => h + t.hours, 0)).toBe(course.hours);
  });
  const step = course.tutorials.find((t) => t.slug === 'present-it').steps.find((s) => s.id === 'write-the-brief');
  it('takes a brief with a step and a limit, and refuses the AI\'s claims', () => {
    expect(checkRewrite('Disbursements rose 65.7% from May to June, so no. Peru fell from $708,000 to $181,000 and Kenya fell too; Côte d\'Ivoire carried the rise. I recommend calling the Peru team before the July plan. Six months of data can\'t tell us whether June is a trend or one big month.', step).ok).toBe(true);
    expect(checkRewrite('Disbursements should keep improving: they rose 65.7% and the trend is clearly up. Peru fell a bit, but Côte d\'Ivoire is strong and will carry the fund through July and beyond.', step).ok).toBe(false);
    expect(checkRewrite('Not every country grew: Peru fell from $708,000 to $181,000 and Kenya fell too, while Côte d\'Ivoire carried the rise; disbursements rose 65.7% overall. I recommend calling the Peru and Kenya teams before the July plan, since June may not repeat.', step).ok).toBe(true);
    expect(checkRewrite('Disbursements rose 65.7% from May to June. Peru fell but Côte d\'Ivoire grew because its projects reach 38,000 beneficiaries. We should move all new funding there. Six months is a short time.', step).ok).toBe(false);
    expect(checkRewrite('Disbursements rose 65.7% from May to June. Peru rose too and the rise came from Côte d\'Ivoire. I recommend calling the country teams before the July plan; one month is not a trend.', step).ok).toBe(false);
    expect(checkRewrite('Disbursements rose 65.7% from May to June; Peru fell, so I recommend moving the July money from Peru to Côte d\'Ivoire since its projects work best there. One month is not a trend.', step).ok).toBe(false);
    expect(checkRewrite('Total disbursements rose 65.7% from May to June. Peru\'s disbursements are down from $708,000 to $181,000; the increase came from Ivory Coast. I recommend calling the Peru team before the July plan, since one month is not a trend.', step).ok).toBe(true);
  });
});
