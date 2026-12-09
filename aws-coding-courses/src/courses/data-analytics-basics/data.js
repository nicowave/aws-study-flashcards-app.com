// The course's sample files: made-up data for "Sample Co.", a small company that
// sells office supplies from two stores (North, South) and a website (Online).
// No real organization is in them. Each file is offered as a download (Start here)
// and shown in the page where a step needs it.
//
// sales.csv has problems on purpose, for Tutorials 2 and 3 to find. Keep them, and
// keep this list true when editing the file:
//   - order 1017: the region is blank
//   - order 1029: the date is written 03/15/2026 instead of 2026-03-15
//   - order 1041: the region is spelled "Nroth"
//   - order 1052: the same row appears twice
// Also on purpose: Dana asks "are sales down?", and the answer is mixed. Company revenue
// is higher in June than in May (one large desk order, 1056), while North and South fell
// and Online rose. Later tutorials use that: don't "fix" it.
import SALES_CSV from './samples/sales.csv?raw';
import TICKETS_CSV from './samples/tickets.csv?raw';

export { SALES_CSV, TICKETS_CSV };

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

export const SAMPLE_DOWNLOADS = [
  { filename: 'sales.csv', label: 'sales.csv (orders, January to June 2026)', content: () => SALES_CSV },
  { filename: 'tickets.csv', label: 'tickets.csv (support tickets, April to June 2026)', content: () => TICKETS_CSV },
];
