// svgChart(): accessible SVG charts with real text, for quiz questions and options.
import { describe, it, expect } from 'vitest';
import { svgChart, chartProblems, ticks } from './svgChart';
import { both, isBoth } from './i18n';
import { Marked } from 'marked';

const SALES = { type: 'bar', title: 'Sales by month', labels: ['Jan', 'Feb', 'Mar'], values: [120, 95, 140] };

describe('svgChart', () => {
  it('names the chart and every data point for screen readers, and draws real text', () => {
    const html = svgChart(SALES);
    expect(html).toMatch(/^<span class="chart chart-bar"><svg [^>]*role="img"/);
    expect(html).toContain('aria-label="Sales by month: Jan 120, Feb 95, Mar 140"');
    expect(html).toContain('<title>Sales by month</title>');
    for (const label of ['Jan', 'Feb', 'Mar', '120', '95', '140']) expect(html).toContain(`>${label}</text>`);
    expect(html).not.toMatch(/\n/);
    expect(html.match(/class="chart-bar"/g)).toHaveLength(3);
  });

  it('draws every type, with prefix, suffix and decimals', () => {
    for (const type of ['bar', 'hbar', 'line', 'pie']) {
      const html = svgChart({ ...SALES, type, prefix: '$', decimals: 1 });
      expect(html).toContain(`chart-${type}`);
      expect(html).toContain('$120.0');
    }
    expect(svgChart({ ...SALES, type: 'pie', suffix: '%' })).toContain('Feb 95%');
  });

  it('can start the axis above zero, as a misleading chart does on purpose', () => {
    const cut = svgChart({ ...SALES, yMin: 90 });
    expect(cut).toContain('>90</text>');
    expect(cut).not.toContain('>0</text>');
    expect(svgChart(SALES)).toContain('>0</text>');
  });

  it('escapes text and keeps Markdown from touching labels', () => {
    const html = svgChart({ ...SALES, title: 'A <b> & "c"', labels: ['a_b', '*x*', 'ok'] });
    expect(html).toContain('&#60;b&#62; &#38; &#34;c&#34;');
    const parsed = new Marked().parseInline(`Which chart? ${html}`);
    expect(parsed).not.toMatch(/<em>|<strong>/);
    expect(new Marked().parse(`Look:\n\n${html}\n\nThen answer.`)).toContain('role="img"');
  });

  it('makes one chart per language from both() texts', () => {
    const chart = svgChart({ ...SALES, title: both('Sales by month', 'Ventas por mes'), labels: [both('Jan', 'Ene'), 'Feb', 'Mar'] });
    expect(isBoth(chart)).toBe(true);
    expect(chart.en).toContain('Jan 120');
    expect(chart.es).toContain('aria-label="Ventas por mes: Ene 120');
  });

  it('refuses a chart it cannot draw honestly', () => {
    expect(() => svgChart({ ...SALES, values: [1, 2] })).toThrow(/same length/);
    expect(chartProblems({ ...SALES, type: 'donut' })).toEqual(['unknown chart type "donut"']);
    expect(chartProblems({ ...SALES, title: '' }).join()).toMatch(/needs a title/);
    expect(chartProblems({ ...SALES, type: 'pie', values: [1, -2, 3] }).join()).toMatch(/negative/);
    expect(chartProblems({ ...SALES, values: [1, NaN, 3] }).join()).toMatch(/number/);
  });

  it('puts ticks on round numbers', () => {
    expect(ticks(0, 140)).toEqual([0, 50, 100, 150]);
    expect(ticks(90, 140)).toEqual([90, 100, 120, 140]);
    expect(ticks(95, 140)).toEqual([95, 120, 140]);
    expect(ticks(0, 1)).toEqual([0, 0.5, 1]);
  });
});
