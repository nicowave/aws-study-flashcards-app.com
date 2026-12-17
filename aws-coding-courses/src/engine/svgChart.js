// Small, accessible SVG charts for lesson text, quiz questions and quiz options.
// svgChart(spec) returns one line of HTML (no blank lines, so Markdown keeps it
// whole, inline or as a block) holding an <svg role="img">:
//   - every label, value and tick is real <text>, never a picture of text;
//   - the accessible name says the title and every data point, so a screen
//     reader hears the data (the drawing itself is one image to it);
//   - colours come from the course's CSS (.chart in course.css), so the chart
//     follows the site's theme.
//
// spec: { type: 'bar' | 'hbar' | 'line' | 'pie', title, labels: [...], values: [...],
//         yMin?, yMax? (bar, hbar and line; yMin above 0 is a cut axis, on purpose),
//         prefix?: '$', suffix?: '%', decimals?: 0, showValues?: true, width?, height? }
// Any text may be both(en, es) or bothPt(en, pt): the result is then one svg per language.
import { I18N, isBoth, languagesIn, localize } from './i18n';

// Also * _ ` and ~, so Markdown around the chart never turns a label into emphasis or code
const esc = (s) => String(s).replace(/[&<>"'*_`~]/g, (c) => `&#${c.charCodeAt(0)};`);
const r1 = (n) => Math.round(n * 10) / 10;

const hasBoth = (v) => isBoth(v) || (Array.isArray(v) ? v.some(hasBoth) : !!(v && typeof v === 'object' && Object.values(v).some(hasBoth)));

/** A round step for about `count` ticks between lo and hi (1, 2 or 5 times a power of ten). */
export const niceStep = (lo, hi, count = 4) => {
  const raw = (hi - lo) / count || 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw);
};

/** Tick values: lo itself (where the axis starts, cut or not), then round steps up to at least hi. */
export const ticks = (lo, hi, count = 4) => {
  const step = niceStep(lo, hi, count);
  const out = [lo];
  for (let v = Math.ceil(lo / step) * step; v < hi + step / 2; v += step) {
    const t = Math.round(v * 1e6) / 1e6;
    if (t > lo + step / 4) out.push(t);
  }
  return out;
};

export const chartProblems = (spec) => {
  const out = [];
  if (!['bar', 'hbar', 'line', 'pie'].includes(spec.type)) out.push(`unknown chart type "${spec.type}"`);
  if (!spec.title) out.push('a chart needs a title (it is the chart\'s name for screen readers)');
  if (!Array.isArray(spec.labels) || !Array.isArray(spec.values) || spec.labels.length !== spec.values.length || !spec.values.length) out.push('labels and values must be lists of the same length');
  if ((spec.values || []).some((v) => !Number.isFinite(v))) out.push('every value must be a number');
  if (spec.type === 'pie' && (spec.values || []).some((v) => v < 0)) out.push('a pie can\'t show a negative value');
  return out;
};

const draw = (spec) => {
  const problems = chartProblems(spec);
  if (problems.length) throw new Error(`svgChart: ${problems.join('; ')}`);
  const { type, title, labels, values, prefix = '', suffix = '', decimals = 0, showValues = true } = spec;
  const fmt = (v) => `${prefix}${Number(v).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
  const W = spec.width || (type === 'pie' ? 320 : 360);
  const H = spec.height || (type === 'hbar' ? 28 * labels.length + 40 : 200);
  const name = `${title}: ${labels.map((l, i) => `${l} ${fmt(values[i])}`).join(', ')}`;
  const parts = [];
  const text = (x, y, s, cls = 'chart-label', anchor = 'middle') => parts.push(`<text x="${r1(x)}" y="${r1(y)}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`);

  if (type === 'pie') {
    const total = values.reduce((a, b) => a + b, 0) || 1;
    const cx = 90; const cy = H / 2; const r = Math.min(80, H / 2 - 10);
    let angle = -Math.PI / 2;
    values.forEach((v, i) => {
      const a2 = angle + (v / total) * 2 * Math.PI;
      const large = a2 - angle > Math.PI ? 1 : 0;
      const p = (a) => `${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`;
      parts.push(v >= total
        ? `<circle cx="${cx}" cy="${r1(cy)}" r="${r}" class="chart-s${i % 6}"/>`
        : `<path d="M ${cx} ${r1(cy)} L ${p(angle)} A ${r} ${r} 0 ${large} 1 ${p(a2)} Z" class="chart-s${i % 6}"/>`);
      angle = a2;
    });
    labels.forEach((l, i) => {
      const y = 24 + i * 22;
      parts.push(`<rect x="190" y="${y - 11}" width="12" height="12" class="chart-s${i % 6}"/>`);
      text(208, y, `${l} ${fmt(values[i])}`, 'chart-label', 'start');
    });
  } else {
    const lo = spec.yMin ?? Math.min(0, ...values);
    const hi = spec.yMax ?? Math.max(...values);
    const tickList = ticks(lo, hi);
    const top = Math.max(hi, tickList[tickList.length - 1]);
    if (type === 'hbar') {
      const left = 110; const right = W - 50; const scale = (v) => left + ((v - lo) / (top - lo || 1)) * (right - left);
      labels.forEach((l, i) => {
        const y = 16 + i * 28;
        text(left - 8, y + 14, l, 'chart-label', 'end');
        parts.push(`<rect x="${left}" y="${y}" width="${r1(Math.max(0, scale(values[i]) - left))}" height="20" class="chart-bar"/>`);
        if (showValues) text(scale(values[i]) + 6, y + 14, fmt(values[i]), 'chart-value', 'start');
      });
      parts.push(`<line x1="${left}" y1="8" x2="${left}" y2="${H - 22}" class="chart-axis"/>`);
      tickList.forEach((t) => text(scale(t), H - 6, fmt(t), 'chart-tick'));
    } else {
      // A line's value labels sit 8 px above its points: leave room for the highest one
      const left = 48; const bottom = H - 28; const topY = type === 'line' && showValues ? 22 : 14; const right = W - 10;
      const scale = (v) => bottom - ((v - lo) / (top - lo || 1)) * (bottom - topY);
      tickList.forEach((t) => {
        parts.push(`<line x1="${left}" y1="${r1(scale(t))}" x2="${right}" y2="${r1(scale(t))}" class="chart-grid"/>`);
        text(left - 6, scale(t) + 4, fmt(t), 'chart-tick', 'end');
      });
      const band = (right - left) / labels.length;
      const xs = labels.map((_, i) => left + band * (i + 0.5));
      if (type === 'bar') {
        values.forEach((v, i) => {
          const y = scale(Math.max(v, lo));
          parts.push(`<rect x="${r1(xs[i] - band * 0.32)}" y="${r1(y)}" width="${r1(band * 0.64)}" height="${r1(Math.max(0, bottom - y))}" class="chart-bar"/>`);
          if (showValues) text(xs[i], y - 4, fmt(v), 'chart-value');
        });
      } else {
        parts.push(`<polyline points="${values.map((v, i) => `${r1(xs[i])},${r1(scale(v))}`).join(' ')}" class="chart-line"/>`);
        values.forEach((v, i) => {
          parts.push(`<circle cx="${r1(xs[i])}" cy="${r1(scale(v))}" r="3.5" class="chart-dot"/>`);
          if (showValues) text(xs[i], scale(v) - 8, fmt(v), 'chart-value');
        });
      }
      parts.push(`<line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" class="chart-axis"/>`);
      labels.forEach((l, i) => text(xs[i], bottom + 16, l));
    }
  }
  return `<span class="chart chart-${type}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(name)}"><title>${esc(title)}</title>${parts.join('')}</svg></span>`;
};

/** One line of HTML with an accessible SVG chart, or a both() of one chart per language when any text is a both(). */
export const svgChart = (spec) => {
  if (!hasBoth(spec)) return draw(spec);
  const out = { [I18N]: true };
  for (const l of languagesIn(spec)) out[l] = draw(localize(spec, l));
  return out;
};
