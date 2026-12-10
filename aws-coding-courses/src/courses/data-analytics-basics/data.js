// The course's sample files: made-up data, for practice only. No real organization is
// in them, and no figure in them is a real statistic.
//   - disbursements.csv: the "Meridian Development Fund" (made up), a small fund that pays
//     out project money in three countries, January to June 2026, one row per payment.
//   - survey.csv: a household survey by "Fundación Horizonte" (made up), a non-profit
//     running water, sanitation, training and small-credit services, April to June 2026.
//   - indicators.csv: access to electricity by country and year, 2019 to 2023, with one
//     year missing (Kenya 2021) on purpose. Invented figures in a plausible range.
// Real country names are used; the figures are invented, and the course says so
// wherever data is shown (MADE_UP).
//
// disbursements.csv has problems on purpose, for Tutorials 2 and 3 to find. Keep them,
// and keep this list true when editing the file:
//   - D1017: the country and its code are blank
//   - D1029: the date is written 03/15/2026 instead of 2026-03-15
//   - D1036 and D1049: Côte d'Ivoire is spelled "Cote d'Ivoire" and "Ivory Coast"
//     (the code, CIV, is right on both)
//   - D1023: the amount was typed in thousands (270 for 270,000)
//   - D1052: the same row appears twice
// Also on purpose: Dana asks "are disbursements down?", and the answer is mixed. The
// fund paid out more in June than in May (one large road-works payment, D1056), while
// Peru and Kenya fell and Côte d'Ivoire rose. Later tutorials use that: don't "fix" it.
import DISBURSEMENTS_CSV from './samples/disbursements.csv?raw';
import SURVEY_CSV from './samples/survey.csv?raw';
import INDICATORS_CSV from './samples/indicators.csv?raw';

export { DISBURSEMENTS_CSV, SURVEY_CSV, INDICATORS_CSV };

/** Rows of a CSV with no quoted commas (ours have none), as objects keyed by the header. */
export const parseCsv = (text) => {
  const [head, ...lines] = text.trim().split('\n');
  const cols = head.split(',');
  return lines.map((line) => Object.fromEntries(line.split(',').map((v, i) => [cols[i], v])));
};

export const columnsOf = (text) => text.split('\n')[0].split(',');

/** The first n rows of a CSV as a Markdown table, to show in a step. */
export const previewTable = (text, n = 5) => {
  const cols = columnsOf(text);
  const rows = parseCsv(text).slice(0, n);
  return [
    `| ${cols.join(' | ')} |`,
    `|${cols.map(() => '---').join('|')}|`,
    ...rows.map((r) => `| ${cols.map((c) => r[c] || ' ').join(' | ')} |`),
  ].join('\n');
};

/** The line every step that shows data puts next to it. */
export const MADE_UP = '*Sample data, made up for practice: the organizations and every figure are invented.*';

// The downloads start with a byte-order mark so a spreadsheet reads the files as UTF-8
// (the ô in Côte d'Ivoire); the page and the checks read the files without it.
const BOM = '﻿';
export const SAMPLE_DOWNLOADS = [
  { filename: 'disbursements.csv', label: 'disbursements.csv (payments, January to June 2026)', content: () => BOM + DISBURSEMENTS_CSV },
  { filename: 'survey.csv', label: 'survey.csv (household survey, April to June 2026)', content: () => BOM + SURVEY_CSV },
  { filename: 'indicators.csv', label: 'indicators.csv (access to electricity, 2019 to 2023)', content: () => BOM + INDICATORS_CSV },
];

// ---------- shared by the tutorials that work on the cleaned file ----------

/** Tutorial 3's cleanup: drop the duplicate, one spelling per code, fix the date and the unit, flag the blank. */
export const cleanDisbursements = () => {
  const seen = new Set();
  return parseCsv(DISBURSEMENTS_CSV).filter((r) => {
    const key = JSON.stringify(r);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((r) => ({
    ...r,
    country: r.iso3 === 'CIV' ? "Côte d'Ivoire" : r.country || 'Unknown',
    date: r.date === '03/15/2026' ? '2026-03-15' : r.date,
    amount_usd: r.disbursement_id === 'D1023' ? Number(r.amount_usd) * 1000 : Number(r.amount_usd),
  }));
};

/** Whole dollars, as people write them: $1,729,000. */
export const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
