// Data Analytics Basics: the sample files keep the problems later tutorials teach
// with, facts in the steps match the data, and every outside fact cites a fresh source.
import { describe, it, expect } from 'vitest';
import course from './index';
import { SALES_CSV, TICKETS_CSV, parseCsv, columnsOf } from './data';
import { monthsCovered } from './tutorials/01-ask-a-question';
import { blankSatisfied } from './tutorials/02-data-you-can-trust';
import { FACTS } from './tutorials/03-cleaning';
import { FACTS as SUMMARY } from './tutorials/04-summaries';
import { FACTS as CHARTS } from './tutorials/05-honest-charts';
import { FACTS as AI } from './tutorials/06-check-the-ai';
import { FACTS as BRIEF } from './tutorials/07-present-it';
import { checkRewrite } from '../../engine/steps/rewriteCheck';
import { checkAnswer } from '../../engine/steps/answerCheck';

const sales = parseCsv(SALES_CSV);
const tickets = parseCsv(TICKETS_CSV);
const steps = course.tutorials.flatMap((t) => t.steps.map((s) => ({ t, s })));

describe('sample files', () => {
  it('have the columns the lessons describe', () => {
    expect(columnsOf(SALES_CSV)).toEqual(['order_id', 'order_date', 'region', 'product', 'units', 'unit_price', 'revenue']);
    expect(columnsOf(TICKETS_CSV)).toEqual(['ticket_id', 'opened', 'channel', 'category', 'priority', 'minutes_to_first_reply', 'satisfied']);
  });

  it('keep the planted problems listed in data.js, and no others', () => {
    const byId = (id) => sales.filter((r) => r.order_id === id);
    expect(byId('1017')[0].region).toBe('');
    expect(byId('1029')[0].order_date).toBe('03/15/2026');
    expect(byId('1041')[0].region).toBe('Nroth');
    expect(byId('1052')).toHaveLength(2);
    const odd = sales.filter((r) => !['North', 'South', 'Online'].includes(r.region) || !/^2026-0[1-6]-\d{2}$/.test(r.order_date));
    expect(odd.map((r) => r.order_id).sort()).toEqual(['1017', '1029', '1041']);
    const ids = sales.map((r) => r.order_id);
    expect(ids.length - new Set(ids).size).toBe(1);
    // revenue is units × unit price on every row
    for (const r of sales) expect(Number(r.revenue)).toBeCloseTo(Number(r.units) * Number(r.unit_price), 2);
  });

  it('cover the months the lessons say', () => {
    expect(monthsCovered).toBe(6);
    expect(sales.at(-1).order_date).toBe('2026-06-25');
    expect(new Set(tickets.map((r) => r.opened.slice(0, 7)))).toEqual(new Set(['2026-04', '2026-05', '2026-06']));
    expect(new Set(tickets.map((r) => r.satisfied))).toEqual(new Set(['Yes', 'No', '']));
    expect(blankSatisfied).toBe(4);
    // Tutorial 2's data dictionary check names these values
    expect([...new Set(tickets.map((r) => r.channel))].sort()).toEqual(['Chat', 'Email', 'Phone']);
    expect([...new Set(tickets.map((r) => r.category))].sort()).toEqual(['Account', 'Billing', 'Delivery', 'Product']);
    expect([...new Set(tickets.map((r) => r.priority))].sort()).toEqual(['High', 'Low', 'Normal']);
    expect(tickets[0].opened).toBe('2026-04-03');
    expect(columnsOf(TICKETS_CSV)).not.toContain('resolved_on');
    // Tutorial 3 quotes these
    // Tutorial 4 quotes these (the answer to Dana: up overall, North and South down)
    expect(SUMMARY).toMatchObject({ orders: 64, may: 1729, june: 2865.5, change: 65.7, wrongChange: 39.7, northMay: 708, northJune: 181, southMay: 884.5, southJune: 605, onlineShareJune: 72.6, replyMean: 22.7, replyMedian: 13, yes: 36, answered: 47, satisfiedOfAnswers: 76.6, satisfiedOfAll: 70.6, sevenMean: 21.4, sevenMedian: 9 });
    expect(SUMMARY.onlineJune).toBeGreaterThan(SUMMARY.onlineMay);
    expect(FACTS).toEqual({ rows: 65, duplicates: 1, duplicateRevenue: 78, badRegions: 2, oddDates: 1, ordersAfter: 64 });
    expect(sales.find((r) => r.order_id === '1041').revenue).toBe('36.00');
    expect(sales.find((r) => r.order_id === '1017').revenue).toBe('92.00');
    const [a, b] = ['1005', '1006'].map((id) => sales.find((r) => r.order_id === id));
    expect([a.region, b.region, a.product !== b.product, (Date.parse(b.order_date) - Date.parse(a.order_date)) / 86400000]).toEqual(['North', 'North', true, 3]);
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

  it('turns down the rewrite answers that keep the vague request or count orders', () => {
    const write = steps.find(({ s }) => s.id === 'write-the-question').s;
    expect(checkRewrite('Are sales down?', write).ok).toBe(false);
    expect(checkRewrite('Did the number of orders in June 2026 fall compared with May 2026 for the whole company?', write).ok).toBe(false);
    expect(checkRewrite('Was revenue in June 2026 lower than in May 2026, and why, for each region?', write).ok).toBe(false);
    expect(checkRewrite('Did the number of sales in June 2026 drop compared with May 2026 for each region?', write).ok).toBe(false);
    // Dana's own words give a direction ("down") and a deadline ("before"), not a baseline
    expect(checkRewrite('Are sales down this month for the whole company? Can you pull the numbers before Thursday?', write).ok).toBe(false);
    expect(checkRewrite('Did total sales in dollars drop in June compared with May, for the whole company and each region?', write).ok).toBe(true);
    expect(checkRewrite('Was June 2026 revenue below May 2026 revenue for the company and by region?', write).ok).toBe(true);
    expect(checkRewrite('Was total revenue in Jun lower than in May, for the whole company and each region?', write).ok).toBe(true);
  });

  it('keeps meta.json safe to put in the page\'s <meta> tags (no straight quotes or angle brackets)', () => {
    for (const key of ['title', 'pageTitle', 'description']) expect([key, /["<>]/.test(course[key])]).toEqual([key, false]);
  });

  it('accepts the months count with its unit', () => {
    const q = steps.find(({ s }) => s.id === 'read-the-file').s.questions[2];
    expect(['6', '6 months', ' 6 Months'].map((x) => checkAnswer(q, x))).toEqual([true, true, true]);
    expect(checkAnswer(q, '7')).toBe(false);
  });

  it('has a free Start here and a free Tutorial 1, then paid tutorials', () => {
    expect(course.tutorials.map((t) => [t.number, t.free])).toEqual([[0, true], [1, true], [2, false], [3, false], [4, false], [5, false], [6, false], [7, false]]);
  });
});

describe('Tutorial 4: the written answer for Dana', () => {
  const step = course.tutorials.find((t) => t.slug === 'summaries').steps.find((s) => s.id === 'write-the-answer');
  it('refuses "down 65.7%": the total rose', () => {
    expect(checkRewrite('Yes, sales are down 65.7% from May to June, and North fell from $708 to $181 as well this month.', step).ok).toBe(false);
  });
  it('accepts more decimals than the lesson shows', () => {
    expect(checkRewrite('No, revenue rose 65.73% from May to June overall, but North fell from $708 to $181, so watch the regions.', step).ok).toBe(true);
  });
});

describe('Tutorial 5: honest charts', () => {
  it('quotes the figures the data gives', () => {
    expect(CHARTS).toMatchObject({ north: 3162, south: 3641.5, online: 7239.5, northAboveCut: 162, southAboveCut: 641.5, looksTimes: 4, southMorePct: 15.2, may: 1729, june: 2865.5, change: 65.7, topProduct: 'Ink', products: 5, satLow: 77.8, satNormal: 76.2, satHigh: 75, highTickets: 9 });
    expect(CHARTS.change).toBe(SUMMARY.change);
  });
  const step = course.tutorials.find((t) => t.slug === 'honest-charts').steps.find((s) => s.id === 'title-as-sentence');
  it('takes a title with the finding, and refuses a label or the wrong direction', () => {
    expect(checkRewrite('Revenue jumped 65.7% from May to June', step).ok).toBe(true);
    expect(checkRewrite('Revenue by month, January to June 2026', step).ok).toBe(false);
    expect(checkRewrite('June revenue fell 65.7% compared with May', step).ok).toBe(false);
    expect(checkRewrite('Revenue rose 65.7% in June after May\'s drop', step).ok).toBe(true);
    expect(checkRewrite('June revenue 65.7% above May', step).ok).toBe(true);
    expect(checkRewrite('June revenue up 66 % on May', step).ok).toBe(true);
  });
});

describe('Tutorial 6: check the AI', () => {
  it('quotes the figures the data gives', () => {
    expect(AI).toMatchObject({ orders: 64, total: 14135, averageOrder: 220.86, may: 1729, june: 2865.5, change: 65.7, tickets: 51, deliveryJune: 5, deliveryAll: 21, ticketsJune: 17, email: 27, chatYes: 16, chatAnswered: 16, chatMedian: 7, replyMedian: 13 });
    expect(AI.change).toBe(SUMMARY.change);
  });
  it('plants a number sales.csv has no column for', () => {
    expect(AI.salesColumns.some((c) => /customer/i.test(c))).toBe(false);
  });
  const step = course.tutorials.find((t) => t.slug === 'check-the-ai').steps.find((s) => s.id === 'corrected-findings');
  it('takes a correct reply and refuses the AI\'s claims', () => {
    expect(checkRewrite('June had 5 Delivery tickets; the 21 was all three months. Chat customers who answered were all satisfied, but that does not prove chat is the cause.', step).ok).toBe(true);
    expect(checkRewrite('June had 5 Delivery tickets, not 21 (that is all three months). Chat customers are happy because chat is fast, and 38% are repeat customers.', step).ok).toBe(false);
    expect(checkRewrite('Delivery had 5 tickets in June versus 9 in May; the 21 was all three months. Chat is great since replies are fast, so we should move everyone to chat.', step).ok).toBe(false);
    expect(checkRewrite('June had 5 Delivery tickets; the 21 covers all three months. Chat customers were satisfied, but we can\'t say that\'s because chat is faster.', step).ok).toBe(true);
  });
});

describe('Tutorial 7: present it', () => {
  it('quotes the figures the data gives', () => {
    expect(BRIEF).toMatchObject({ rawRows: 65, orders: 64, may: 1729, june: 2865.5, change: 65.7, northMay: 708, northJune: 181, southMay: 884.5, southJune: 605, onlineShareJune: 72.6, april: 3434.5, bigOrder: 1440, bigOrderId: '1056', bigOrderShare: 50.3 });
    expect(BRIEF.onlineJune).toBeGreaterThan(BRIEF.onlineMay);
    expect(BRIEF.invented).toBe(AI.invented);
  });
  it('the course meta adds up the tutorials\' hours', () => {
    expect(course.tutorials.reduce((h, t) => h + t.hours, 0)).toBe(course.hours);
  });
  const step = course.tutorials.find((t) => t.slug === 'present-it').steps.find((s) => s.id === 'write-the-brief');
  it('takes a brief with a step and a limit, and refuses the AI\'s claims', () => {
    expect(checkRewrite('Revenue rose 65.7% from May to June, so no. North fell from $708 to $181 and South fell too; Online carried the rise. I recommend asking the North lead what changed before the July order. Six months of data can\'t tell us whether June is a trend or one good month.', step).ok).toBe(true);
    expect(checkRewrite('Sales should keep improving: revenue rose 65.7% and the trend is clearly up. North fell a bit, but Online is strong and will carry us through July and beyond.', step).ok).toBe(false);
    expect(checkRewrite('Not every region grew: North fell from $708 to $181 and South fell too, while Online carried the rise; revenue rose 65.7% overall. I recommend asking the North and South leads before the July order, since June may not repeat.', step).ok).toBe(true);
    expect(checkRewrite('Revenue rose 65.7% from May to June. North fell but Online grew because its customers are loyal, and 38% of orders are repeat customers. We should move marketing online. Six months is a short time.', step).ok).toBe(false);
  });
});
