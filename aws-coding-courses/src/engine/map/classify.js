// Graduated symbology for map steps: a map.json layer's "classify" colours each
// feature by the range its value falls in, as QGIS's Graduated renderer does.
//
//   "classify": { "value": "\"no_broadband\" / \"households\" * 100",
//                 "ranges": [[0, 10, "#fee5d9"], [10, 20, "#fcae91"], ...] }
//
// "value" is a field name or an expression (QGIS's Value box takes either;
// expression.js). The rules follow QGIS 3.44's source
// (src/core/symbology/qgsgraduatedsymbolrenderer.cpp, read 2026-12-09):
// - a value is in a range when lower <= value <= upper, and the first range that
//   holds it wins (rangeForValue), so a value on a shared break goes to the lower class;
// - a NULL value gets no symbol ("Null values should not be categorized");
// - a value in no range gets no symbol either: the feature is not drawn at all.
// The practice map says so in a notice instead of leaving features out silently.

import { parseExpression, evaluate, fieldsOf } from './expression';

const COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Problems with a layer's "classify", each a sentence; [] when it can be used. */
export const classifyProblems = (classify, features, where) => {
  if (!classify || typeof classify !== 'object' || Array.isArray(classify)) return [`${where}: "classify" needs { "value": ..., "ranges": [...] }.`];
  const out = [];
  if (typeof classify.value !== 'string' || !classify.value.trim()) out.push(`${where}: "classify" needs a "value": a field name, or an expression in a string.`);
  else {
    try {
      const tree = parseExpression(classify.value);
      const known = new Set(features.flatMap((f) => Object.keys(f?.properties || {})));
      const unknown = fieldsOf(tree).find((f) => !known.has(f.name));
      if (unknown) out.push(`${where}: the classify "value" reads a field "${unknown.name}" that no feature has.`);
    } catch (e) {
      out.push(`${where}: the classify "value" can't be read: ${e.message}`);
    }
  }
  const { ranges } = classify;
  if (!Array.isArray(ranges) || !ranges.length) out.push(`${where}: "classify" needs "ranges", a list of [lower, upper, "#colour"].`);
  else {
    ranges.forEach((r, i) => {
      const at = `${where}, range ${i + 1}`;
      if (!Array.isArray(r) || r.length !== 3) { out.push(`${at}: write it as [lower, upper, "#colour"].`); return; }
      const [lo, hi, color] = r;
      if (typeof lo !== 'number' || typeof hi !== 'number') out.push(`${at}: lower and upper must be numbers.`);
      else if (lo > hi) out.push(`${at}: the lower value ${lo} is above the upper value ${hi}.`);
      if (typeof color !== 'string' || !COLOR.test(color)) out.push(`${at}: the colour must be written like "#fcae91".`);
    });
  }
  return out;
};

/** The index of the range a value is in (first match wins, both ends included), or -1. */
export const rangeIndex = (ranges, value) => ranges.findIndex(([lo, hi]) => lo <= value && value <= hi);

/**
 * Each feature's value and range: [{ value, range }] in feature order. range is the
 * index into ranges, or null when the value is NULL or in no range (not drawn).
 */
export const classifyFeatures = (classify, features) => {
  const tree = parseExpression(classify.value);
  return features.map((f) => {
    const v = evaluate(tree, f?.properties || {});
    const value = v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
    if (value === null) return { value: null, range: null };
    const i = rangeIndex(classify.ranges, value);
    return { value, range: i === -1 ? null : i };
  });
};

/** Relative luminance (WCAG) of "#rgb" or "#rrggbb", 0 for black to 1 for white. */
export const luminance = (color) => {
  let hex = color.slice(1);
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const featuresOf = (v) => (v && v.type === 'FeatureCollection' && Array.isArray(v.features) ? v.features : v && v.type === 'Feature' ? [v] : []);

/**
 * Every layer's classes: { classes: { path: [{ value, range }] }, problems }. A layer
 * whose "classify" has a problem gets no classes (and is drawn in its single colour).
 */
export const classesOf = (layers, drawn) => {
  const classes = {};
  const problems = [];
  for (const l of layers) {
    if (!l.classify) continue;
    const features = featuresOf(drawn[l.file]);
    const found = classifyProblems(l.classify, features, `map.json, ${l.file}`);
    if (found.length) { problems.push(...found); continue; }
    classes[l.file] = classifyFeatures(l.classify, features);
  }
  return { classes, problems };
};
