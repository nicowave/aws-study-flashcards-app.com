// Tutorial 6, the last: free data, licences, and a map people can read. Where free
// data comes from and what its licence asks; a choropleth (graduated colours, a map
// layer's "classify": engine/map/classify.js) of rates rather than counts, with no
// gap between its ranges and colours that run light to dark; checking an AI's advice
// on credits; then the finished map in a QGIS print layout, exported as a PDF.
//
// Facts read on 2026-12-09:
// - OpenStreetMap's copyright page, from its source (openstreetmap-website,
//   config/locales/en.yml, master): "licensed under the Open Data Commons Open Database
//   License (ODbL)"; "You are free to copy, distribute, transmit and adapt our data, as
//   long as you credit OpenStreetMap and its contributors. If you alter or build upon our
//   data, you may distribute the result only under the same license."; "you are required
//   to do the following two things: Provide credit to OpenStreetMap by displaying our
//   attribution notice. Make clear that the data is available under the Open Database
//   License."; the notice reads "© OpenStreetMap contributors"; "In media where links are
//   not possible (e.g. printed works), please include the full URL on the page".
// - Natural Earth's terms (natural-earth-vector, LICENSE.md, master): "All versions of
//   Natural Earth raster + vector map data ... are in the public domain"; "No permission
//   is needed to use Natural Earth. Crediting the authors is unnecessary."; suggested
//   credit "Made with Natural Earth."
// - QGIS 3.44 (QGIS-Documentation, branch release_3.44, from its source): Graduated
//   renderer (Value: a field or an expression; modes Equal Count (Quantile), Equal
//   Interval, Fixed Interval, Logarithmic scale, Natural Breaks (Jenks), Pretty Breaks,
//   Standard Deviation; Classify; double-click a class to change it); Print layouts
//   (Project ► New Print Layout…; Add Item: Add Map, Add Label, Add Legend, Add Scale
//   Bar, Add North Arrow; legend "Auto update"; scale bar Units: Map Units by default,
//   Meters, Feet...; Layout ► Export as PDF…); the Browser panel's XYZ Tiles include
//   OpenStreetMap by default.
// - QGIS's source (src/core/symbology/qgsgraduatedsymbolrenderer.cpp, release-3_44):
//   a value is in a range when lower <= value <= upper, first range wins; a NULL value,
//   or one in no range, gets no symbol: the feature is not drawn.
// Re-read them when editing this tutorial.
//
// The data is made up for "Sample Town" (real coordinates near the Chesapeake Bay).
import { luminance } from '../../../engine/map/classify';

const ATTRIBUTION = 'Made-up sample data for this course';
const close = (ring) => [...ring, ring[0]];

// Six neighbourhoods on a 3 × 2 grid, each ring counterclockwise (RFC 7946)
const AREA_LIST = [
  // name, households, households without home broadband
  ['Bayside', 3200, 384],
  ['Millbrook', 450, 153],
  ['Oak Hill', 1800, 126],
  ['Harbor View', 2600, 442],
  ['Creekside', 600, 168],
  ['Ridgeway', 1200, 108],
];
const W = -76.505;
const S = 38.972;
const DX = 0.012;
const DY = 0.009;
const ring = (k) => {
  const [c, r] = [k % 3, Math.floor(k / 3)];
  const [w, s] = [Number((W + c * DX).toFixed(3)), Number((S + r * DY).toFixed(3))];
  const [e, n] = [Number((w + DX).toFixed(3)), Number((s + DY).toFixed(3))];
  return close([[w, s], [e, s], [e, n], [w, n]]);
};
const AREAS = `${JSON.stringify({
  type: 'FeatureCollection',
  features: AREA_LIST.map(([name, households, noBroadband], k) => ({
    type: 'Feature',
    properties: { name, households, no_broadband: noBroadband },
    geometry: { type: 'Polygon', coordinates: [ring(k)] },
  })),
}, null, 2)}\n`;

// Each neighbourhood's share, in percent: the numbers the map should show
const RATE = Object.fromEntries(AREA_LIST.map(([name, h, nb]) => [name, Math.round((nb / h) * 10000) / 100]));
const RATE_EXPR = '"no_broadband" / "households" * 100';
const LIGHT_TO_DARK = ['#fee5d9', '#fcae91', '#de2d26'];
const RANGES = [[0, 10, LIGHT_TO_DARK[0]], [10, 20, LIGHT_TO_DARK[1]], [20, 40, LIGHT_TO_DARK[2]]];
const classOf = (v) => RANGES.findIndex(([lo, hi]) => lo <= v && v <= hi);
const WANT = Object.fromEntries(AREA_LIST.map(([name]) => [name, classOf(RATE[name])]));
const MOST_COUNT = AREA_LIST.reduce((a, b) => (b[2] > a[2] ? b : a))[0];
const MOST_RATE = AREA_LIST.reduce((a, b) => (b[2] / b[1] > a[2] / a[1] ? b : a))[0];

const mapWith = (classify) => `${JSON.stringify({
  title: 'Sample Town: homes without broadband',
  layers: [{ file: 'neighbourhoods.geojson', name: 'Neighbourhoods', color: '#64748b', attribution: ATTRIBUTION, ...(classify ? { classify } : {}) }],
}, null, 2)}\n`;
const filesFor = (map) => [
  { path: 'map.json', starter: map },
  { path: 'neighbourhoods.geojson', starter: AREAS },
];
const COUNT_CLASSIFY = { value: 'no_broadband', ranges: [[0, 150, LIGHT_TO_DARK[0]], [150, 300, LIGHT_TO_DARK[1]], [300, 450, LIGHT_TO_DARK[2]]] };
const RATE_CLASSIFY = { value: RATE_EXPR, ranges: RANGES };
const GAP_CLASSIFY = { value: RATE_EXPR, ranges: [[0, 10, LIGHT_TO_DARK[0]], [15, 20, LIGHT_TO_DARK[1]], [20, 40, LIGHT_TO_DARK[2]]] };
const DARK_FIRST = { value: RATE_EXPR, ranges: RANGES.map(([lo, hi], i) => [lo, hi, LIGHT_TO_DARK[2 - i]]) };
const GAP_VICTIM = AREA_LIST.map((a) => a[0]).find((n) => RATE[n] > 10 && RATE[n] < 15);

const unreadable = ({ errors, problems }) => {
  if (errors.length) {
    const e = errors[0];
    return `${e.file} can't be read${e.line ? ` (line ${e.line})` : ''}: ${e.message}`;
  }
  if (problems.length) return problems[0];
  return null;
};

// What every classify check needs first: the layer, its classify, and each area's class
const classified = (args) => {
  const cannot = unreadable(args);
  if (cannot) return { fail: cannot };
  const layer = args.layers.find((l) => l.file === 'neighbourhoods.geojson');
  if (!layer) return { fail: 'map.json should still list neighbourhoods.geojson.' };
  if (!layer.classify) return { fail: 'The Neighbourhoods layer has no "classify" in map.json.' };
  const features = args.drawn['neighbourhoods.geojson'].features;
  const found = args.classes['neighbourhoods.geojson'];
  return { layer, ranges: layer.classify.ranges, byName: Object.fromEntries(features.map((f, i) => [f.properties.name, found[i]])) };
};

// The areas are coloured by their share, in the three classes, all drawn
const ratesRight = ({ ranges, byName }) => {
  const values = Object.values(byName).map((c) => c.value);
  if (values.every((v) => v !== null && v <= 1)) return 'Every value is a fraction below 1, so every area lands in the first class. Multiply by 100 to get a percentage.';
  const counts = AREA_LIST.every(([name, , nb]) => byName[name].value === nb);
  if (counts) return `The value is still the count. ${MOST_COUNT} looks worst only because it has the most homes. Divide by "households" and multiply by 100.`;
  const off = AREA_LIST.find(([name]) => byName[name].value === null || Math.abs(byName[name].value - RATE[name]) > 0.01);
  if (off) return `${off[0]}'s value is ${byName[off[0]].value === null ? 'NULL' : Math.round(byName[off[0]].value * 100) / 100}, but its share is ${Math.round(RATE[off[0]] * 10) / 10} %. The value should be "no_broadband" / "households" * 100.`;
  const lost = AREA_LIST.find(([name]) => byName[name].range === null);
  if (lost) return `${lost[0]} (${Math.round(RATE[lost[0]] * 10) / 10} %) is in no range, so it isn't drawn. Are the ranges in percent: 0 to 10, 10 to 20, 20 to 40?`;
  const wrongClass = AREA_LIST.find(([name]) => {
    // Judged by the range's bounds, not its place in the list: the order of the rows doesn't matter
    const [lo, hi] = ranges[byName[name].range];
    return lo !== RANGES[WANT[name]][0] || hi !== RANGES[WANT[name]][1];
  });
  if (wrongClass) return `${wrongClass[0]} (${Math.round(RATE[wrongClass[0]] * 10) / 10} %) isn't in the class it should be. Use the ranges 0 to 10, 10 to 20 and 20 to 40.`;
  return true;
};

const ratesNotCounts = (args) => {
  const c = classified(args);
  if (c.fail) return c.fail;
  if (c.ranges.length !== 3) return 'Keep three classes: 0 to 10, 10 to 20 and 20 to 40.';
  return ratesRight(c);
};

const noGap = (args) => {
  const c = classified(args);
  if (c.fail) return c.fail;
  const sorted = c.ranges.slice().sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i][0] > sorted[i - 1][1]) return `A range starts at ${sorted[i][0]} but the one below ends at ${sorted[i - 1][1]}: a neighbourhood between them would vanish from the map. Make each range start where the one below ends.`;
  }
  return ratesNotCounts(args);
};

const lightToDark = (args) => {
  const c = classified(args);
  if (c.fail) return c.fail;
  const right = noGap(args);
  if (right !== true) return right;
  const sorted = c.ranges.slice().sort((a, b) => a[0] - b[0]);
  const lum = sorted.map((r) => luminance(r[2]));
  for (let i = 1; i < lum.length; i += 1) {
    if (lum[i] >= lum[i - 1]) return `The range from ${sorted[i][0]} is no darker than the one below it. Readers take darker for "more": order the colours from light (lowest) to dark (highest).`;
  }
  return true;
};

const REASONS = ['Gets a fact wrong', 'Breaks a data licence', 'Makes the map mislead'];
const [FACT, LICENCE, MISLEAD] = [0, 1, 2];

const freeDataAndMaps = {
  slug: 'free-data-and-maps',
  number: 6,
  title: 'Free data, licences and a map people can read',
  situation: `The library will lend Wi-Fi hotspots in the neighbourhoods that need them most, and wants a map for the council. The first draft colours ${MOST_COUNT} darkest, because it has the most homes without broadband. But it also has the most homes. And nobody has checked what the street map underneath allows.`,
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['open data licences', 'attribution', 'choropleth maps', 'rates and counts', 'class breaks', 'print layouts'],
  aws: [],
  overview: 'Find free data and follow its licence, colour a map by rates rather than counts, and finish it in a QGIS print layout with a legend, a scale bar and its sources.',
  steps: [
    {
      id: 'free-data',
      kind: 'read',
      runtime: 'map',
      title: 'Free data, and what its licence asks',
      minutes: 7,
      body: `Most maps start from data someone else made. Free is not the same as *no rules*: each source has a **licence**, and it answers three questions:

| Question | OpenStreetMap | Natural Earth |
|---|---|---|
| What is it? | Streets, buildings, places, mapped by volunteers worldwide | World and country base maps (borders, coasts, rivers) at small scales |
| May I use it, also for work? | Yes | Yes |
| Must I credit it? | **Yes**: "© OpenStreetMap contributors", and say the data is under the **Open Database License (ODbL)** | No: it is public domain. "Made with Natural Earth" is welcome |
| If I change it, must I share it under the same licence? | **Yes**, for data you alter or build upon and then distribute | No |

On a web map the OSM credit goes in the corner of the map, with a link to its copyright page. On a **printed** map, where there are no links, OpenStreetMap asks you to print the full address: \`openstreetmap.org/copyright\`.

For any other source (a county's open data portal, a government agency, a company), open its licence or terms page before you download, and look for the same three answers. No licence at all does not mean free: it means you haven't been given permission.

Two habits make every map trustworthy:

- **Name your sources on the map**, with the date you downloaded them. Data changes.
- **Keep the licence text** next to the data in your project folder.

The map below is this tutorial's data: six made-up neighbourhoods of Sample Town, with the number of households and of households without home broadband. Its credit, in the corner, says so. Select a neighbourhood to read its numbers.`,
      files: filesFor(mapWith(null)),
      scenario: {},
    },
    {
      id: 'rates-not-counts',
      kind: 'try',
      runtime: 'map',
      title: 'Colour by the share, not the count',
      minutes: 8,
      task: `The draft map is a **choropleth**: areas coloured by a value, in classes, as QGIS's *Graduated* symbology does. It colours by \`no_broadband\`, the **count** of households without broadband, so ${MOST_COUNT} (${AREA_LIST.find((a) => a[0] === MOST_COUNT)[2]} of ${AREA_LIST.find((a) => a[0] === MOST_COUNT)[1].toLocaleString('en-US')} homes) comes out darkest, while ${MOST_RATE}, where ${AREA_LIST.find((a) => a[0] === MOST_RATE)[2]} of ${AREA_LIST.find((a) => a[0] === MOST_RATE)[1]} homes have none, gets only a middle colour.

A count mostly shows **where many people live**. To compare areas of different sizes, colour by a **rate**: the share of homes without broadband, in percent.

In \`map.json\`, change the classify **value** to the expression \`"no_broadband" / "households" * 100\` (in map.json each \`"\` around a field is written \`\\"\`), and the **ranges** to percent: 0 to 10, 10 to 20 and 20 to 40, keeping the three colours.`,
      hint: `Make it \`"classify": { "value": "\\"no_broadband\\" / \\"households\\" * 100", "ranges": [[0, 10, "${LIGHT_TO_DARK[0]}"], [10, 20, "${LIGHT_TO_DARK[1]}"], [20, 40, "${LIGHT_TO_DARK[2]}"]] }\`.`,
      files: filesFor(mapWith(COUNT_CLASSIFY)),
      solution: { 'map.json': mapWith(RATE_CLASSIFY) },
      scenario: {},
      check: ratesNotCounts,
      success: `Now ${MOST_RATE} (${Math.round(RATE[MOST_RATE])} %) is darkest and ${MOST_COUNT} sits in the middle (${Math.round(RATE[MOST_COUNT])} %). Same data, opposite story. A choropleth of raw counts is the most common mistake in published maps: use a rate, a density (per km²) or a share whenever areas differ in size.`,
    },
    {
      id: 'no-gaps',
      kind: 'try',
      runtime: 'map',
      title: 'A neighbourhood vanished',
      minutes: 6,
      task: `Someone edited the classes, and now **${GAP_VICTIM} is missing** from the map (see the notice). Its share is ${Math.round(RATE[GAP_VICTIM] * 10) / 10} %, and the ranges are 0 to 10, **15** to 20 and 20 to 40: nothing holds it.

QGIS does the same: a value in no range gets **no symbol**, and the feature is simply not drawn, with no warning. A blank on a choropleth reads as *no data*, or *nobody lives there*.

Fix the ranges in \`map.json\` so each one starts where the one below it ends.`,
      hint: 'The second range should be `[10, 20, ...]`.',
      files: filesFor(mapWith(GAP_CLASSIFY)),
      solution: { 'map.json': mapWith(RATE_CLASSIFY) },
      scenario: {},
      check: noGap,
      success: `${GAP_VICTIM} is back. Where two ranges share a break (10), QGIS puts a value of exactly 10 in the **lower** class: the first range that holds it wins. Say so in the legend if your data has values right on a break.`,
    },
    {
      id: 'light-to-dark',
      kind: 'try',
      runtime: 'map',
      title: 'Darker means more',
      minutes: 5,
      task: `The classes are right now, but the colours run the wrong way: the **lowest** shares are dark red and the highest are pale. Readers take darker for *more*, so at a glance the map says the opposite of its legend.

Reorder the three colours in \`map.json\` so they run **from light (0 to 10) to dark (20 to 40)**. (In QGIS, the colour ramp menu has *Invert Color Ramp*.)`,
      hint: `Lightest first: \`${LIGHT_TO_DARK[0]}\`, then \`${LIGHT_TO_DARK[1]}\`, then \`${LIGHT_TO_DARK[2]}\`.`,
      files: filesFor(mapWith(DARK_FIRST)),
      solution: { 'map.json': mapWith(RATE_CLASSIFY) },
      scenario: {},
      check: lightToDark,
      success: 'Light to dark, one hue: a **sequential** ramp, right for values that go from low to high. Keep a two-hue (**diverging**) ramp for values with a meaningful middle, such as change from last year, above or below zero.',
    },
    {
      id: 'rate-maths',
      kind: 'answer',
      title: 'Rates by hand',
      minutes: 6,
      body: 'Type each answer as a number.',
      questions: [
        { q: `${MOST_RATE} has **${AREA_LIST.find((a) => a[0] === MOST_RATE)[2]}** households without broadband out of **${AREA_LIST.find((a) => a[0] === MOST_RATE)[1]}**. What percentage is that?`, answer: RATE[MOST_RATE], tolerance: 0.05, unit: '%', hint: 'Part ÷ whole × 100.', explain: `${AREA_LIST.find((a) => a[0] === MOST_RATE)[2]} ÷ ${AREA_LIST.find((a) => a[0] === MOST_RATE)[1]} × 100 = ${RATE[MOST_RATE]} %.` },
        { q: `${MOST_COUNT} has **${AREA_LIST.find((a) => a[0] === MOST_COUNT)[2]}** out of **${AREA_LIST.find((a) => a[0] === MOST_COUNT)[1].toLocaleString('en-US')}**. What percentage is that?`, answer: RATE[MOST_COUNT], tolerance: 0.05, unit: '%', explain: `${AREA_LIST.find((a) => a[0] === MOST_COUNT)[2]} ÷ ${AREA_LIST.find((a) => a[0] === MOST_COUNT)[1]} × 100 = ${RATE[MOST_COUNT]} %: the most homes, but a middling share.` },
        { q: `How many times ${MOST_COUNT}'s share is ${MOST_RATE}'s?`, answer: RATE[MOST_RATE] / RATE[MOST_COUNT], tolerance: 0.01, hint: `${RATE[MOST_RATE]} ÷ ${RATE[MOST_COUNT]}.`, explain: `${RATE[MOST_RATE]} ÷ ${RATE[MOST_COUNT]} = ${RATE[MOST_RATE] / RATE[MOST_COUNT]}: twice the share, though it has only about a third as many homes without broadband.` },
        { q: 'Bayside has 384 households without broadband out of 3,200. How many is that **per 1,000 households**?', answer: (384 / 3200) * 1000, tolerance: 0.5, unit: 'per 1,000', explain: '384 ÷ 3,200 × 1,000 = 120. "Per 1,000" is the same share as 12 %, written for small numbers: health and crime rates are often per 1,000 or per 100,000 people.' },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: sharing the map',
      minutes: 5,
      task: 'Before printing, a colleague asked an AI chat: *"I made a map of broadband in our neighbourhoods on top of an OpenStreetMap background. What do I need to do before I share it?"* The answer below was written for this lesson; no live AI is used. Mark every line that is wrong, and say why.',
      reasons: REASONS,
      lines: [
        { text: 'OpenStreetMap data is free, so you can share the map without mentioning it.', wrong: true, reason: LICENCE, explain: 'Free to use, with conditions: OpenStreetMap requires the credit "© OpenStreetMap contributors" and a note that the data is under the Open Database License. On print, add the address openstreetmap.org/copyright.' },
        { text: 'Put the credit "© OpenStreetMap contributors" on the map, and say the data is available under the Open Database License (ODbL).' },
        { text: 'For country borders or coastlines you can use Natural Earth: it is public domain, and a credit is welcome but not required.' },
        { text: 'Colour each neighbourhood by how many households lack broadband: the biggest numbers show where help is needed most.', wrong: true, reason: MISLEAD, explain: 'Counts mostly show where many people live. To compare areas of different sizes, colour by the share (or a rate per 1,000).' },
        { text: 'A street map you found in an image search makes a nicer background, and anything on the internet is fine to reuse.', wrong: true, reason: LICENCE, explain: 'Being online gives no permission. An image with no licence you can see is one you may not reuse: use a source whose licence you have read, such as OpenStreetMap with its credit.' },
        { text: 'Natural Earth is run by OpenStreetMap, so the same credit covers both.', wrong: true, reason: FACT, explain: 'They are separate projects with different terms: Natural Earth is public domain, made by its own authors; OpenStreetMap is ODbL, made by its contributors.' },
        { text: 'Add a legend, a scale bar, the date and your data sources, so a reader can check what they see.' },
      ],
      success: 'Right: credit what the licence asks for, reuse only what you have permission to use, and map shares, not counts.',
    },
    {
      id: 'check-yourself',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        { q: 'You use OpenStreetMap data on a printed map. What does OpenStreetMap ask for?', options: ['Nothing: it is free', 'The credit "© OpenStreetMap contributors", the ODbL, and the address openstreetmap.org/copyright printed on the page', 'A paid licence for print', 'Permission by email first'], answer: 1, explain: 'Credit OpenStreetMap and its contributors and make clear the data is under the ODbL; on print, where links are impossible, include the full address.' },
        { q: 'You fix and add streets in an OpenStreetMap extract, then publish the improved data. Under which licence?', options: ['Any licence you like', 'Public domain', 'The same licence, the ODbL', 'None: altered data is yours'], answer: 2, explain: 'Share-alike: "If you alter or build upon our data, you may distribute the result only under the same license."' },
        { q: 'Which map is the most misleading?', options: ['Percent of households without broadband, by neighbourhood', 'Households without broadband per 1,000 households', 'Number of households without broadband, by neighbourhood', 'Households without broadband per km²'], answer: 2, explain: 'A raw count on areas of different sizes mostly maps population. Shares, rates and densities can be compared area to area.' },
        { q: 'In QGIS\'s Graduated symbology, a feature\'s value is in no class range. What happens?', options: ['It goes in the nearest class', 'It is drawn grey', 'It is not drawn at all', 'QGIS adds a class'], answer: 2, explain: 'The renderer finds no symbol for it, so the feature is left off the map, with no warning. Check that the ranges leave no gaps.' },
        { q: 'Which classification mode puts the same number of features in each class?', options: ['Equal Interval', 'Equal Count (Quantile)', 'Natural Breaks (Jenks)', 'Pretty Breaks'], answer: 1, explain: 'Equal Count (Quantile) fills each class with the same number of features. Equal Interval gives each class the same width of values; Natural Breaks groups similar values.' },
        { q: 'Which belongs on every map you share?', options: ['A north arrow, always, even on a world map', 'A legend, the data sources and the date', 'The QGIS logo', 'Every attribute of every feature'], answer: 1, explain: 'A reader needs to know what the colours mean and where the data came from, and when. A north arrow helps only where north is not up or not obvious.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'gis6-licence', front: 'Three questions to ask a data licence', back: 'May I use it (also for work)? Must I credit it? If I change it, must I share it under the same licence?', tags: ['licences'], difficulty: 'easy' },
        { id: 'gis6-osm', front: 'OpenStreetMap: licence and credit', back: 'ODbL (Open Database License). Credit "© OpenStreetMap contributors" and say the data is under the ODbL; on print, add openstreetmap.org/copyright.', tags: ['licences'], difficulty: 'medium' },
        { id: 'gis6-sharealike', front: 'Share-alike (OSM)', back: 'Data you alter or build upon may be distributed only under the same licence, the ODbL.', tags: ['licences'], difficulty: 'medium' },
        { id: 'gis6-ne', front: 'Natural Earth', back: 'Public domain world and country base maps. No permission or credit needed; "Made with Natural Earth" is welcome.', tags: ['licences'], difficulty: 'easy' },
        { id: 'gis6-choropleth', front: 'Choropleth map', back: 'Areas coloured by a value in classes (QGIS: Graduated symbology). Map rates, shares or densities, not raw counts.', tags: ['cartography'], difficulty: 'easy' },
        { id: 'gis6-modes', front: 'Equal Interval vs Equal Count vs Natural Breaks', back: 'Equal Interval: classes of the same width. Equal Count (Quantile): the same number of features per class. Natural Breaks (Jenks): groups of similar values.', tags: ['cartography', 'QGIS'], difficulty: 'hard' },
        { id: 'gis6-gap', front: 'A gap between class ranges', back: 'A value in no range gets no symbol in QGIS: the feature disappears from the map without a warning.', tags: ['cartography', 'QGIS'], difficulty: 'medium' },
        { id: 'gis6-ramp', front: 'Sequential vs diverging colours', back: 'Sequential (light to dark, one hue): low to high. Diverging (two hues around a middle): change, above or below a value.', tags: ['cartography'], difficulty: 'medium' },
        { id: 'gis6-layout', front: 'What a shared map needs', back: 'Title, the map, a legend, a scale bar, the data sources with their credits, and the date. North arrow when it helps.', tags: ['cartography', 'QGIS'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: the hotspot map, ready to print',
      minutes: 40,
      body: `QGIS 3.44 LTR. Download the file below into \`gis-course/tutorial-6\` and add it (**Layer ► Add Layer ► Add Vector Layer…**).

**1. A street map underneath.** In the **Browser** panel, open **XYZ Tiles** and drag **OpenStreetMap** into the map, under *neighbourhoods* in the Layers panel. It comes with QGIS, and its licence comes with it: you'll credit it in step 7.

**2. Graduated colours.** Right-click *neighbourhoods* ► **Properties… ► Symbology**, and choose **Graduated** at the top. Next to **Value**, click the expression button (ε) and enter \`"no_broadband" / "households" * 100\`. Pick the **Reds** colour ramp, set **Classes** to 3 and **Mode** to **Equal Interval**, then press **Classify**.

**3. Your own breaks.** Double-click each class's values and make them 0 to 10, 10 to 20 and 20 to 40, as in the practice map. Press **Apply**. Then try **Natural Breaks (Jenks)** and **Equal Count (Quantile)** with **Classify**, and watch the map's story change; put your breaks back.

**4. A CRS in metres for the scale bar.** Set the project CRS to **EPSG:26985** (bottom right of the window), as in Tutorial 3, so the layout's scale bar measures in metres.

**5. A print layout.** **Project ► New Print Layout…**, name it \`Hotspot map\`. With **Add Item ► Add Map**, drag a rectangle over most of the page.

**6. Legend, scale bar, north arrow.** **Add Item ► Add Legend**, then in its Item Properties untick **Auto update** and remove the OpenStreetMap entry. **Add Item ► Add Scale Bar**, and set its **Units** to **Meters** (or Kilometers). **Add Item ► Add North Arrow**.

**7. Title and sources.** **Add Item ► Add Label** for a title: *Homes without broadband, by neighbourhood*. Add a second label for the sources: *Neighbourhoods: made-up sample data for a course. Background: © OpenStreetMap contributors, ODbL, openstreetmap.org/copyright*, and today's date.

**8. Export.** **Layout ► Export as PDF…**, file \`hotspot-map.pdf\`. Open the PDF and check that every word is readable at its printed size.

**9. Your portfolio piece.** That PDF, together with the projects from Tutorials 2 to 5, shows the whole job: valid data, the right CRS, rasters, queries and a finished map. Remake it with real open data from your own town, credit it as its licence asks, and share it.`,
      downloads: [
        { filename: 'neighbourhoods.geojson', label: 'neighbourhoods.geojson', content: () => AREAS },
      ],
      checklist: [
        'The OpenStreetMap background is under the neighbourhoods',
        `The neighbourhoods are graduated by "no_broadband" / "households" * 100, with ${MOST_RATE} darkest`,
        'The classes run 0 to 10, 10 to 20 and 20 to 40, light to dark, with no gap',
        'The layout has a title, the map, a legend, a scale bar in metres and a north arrow',
        'The sources label credits © OpenStreetMap contributors, the ODbL and openstreetmap.org/copyright',
        'hotspot-map.pdf is exported and readable',
      ],
    },
  ],
};

// For the tests: the data and the answers worked out from it
export const facts = { AREA_LIST, RATE, WANT, RANGES, RATE_EXPR, LIGHT_TO_DARK, MOST_COUNT, MOST_RATE, GAP_VICTIM, mapWith };

export default freeDataAndMaps;
