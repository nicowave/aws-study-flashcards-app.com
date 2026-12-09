// Tutorial 5: asking the map questions. Selections by attribute (QGIS expressions:
// quotes, NULL, AND before OR) and by space (location predicates, distance), in a
// map.json layer's "select" (engine/map/selection.js, engine/map/expression.js). The
// checks compare the learner's selection with the right one, feature by feature.
//
// Facts read on 2026-12-09 (QGIS 3.44 manual, QGIS-Documentation, branch
// release_3.44, read from its source):
// - Expressions: "single quotes return a literal ... Double quotes will give you the
//   value of that text so use them for fields ("myfield")".
// - Operators: "5 = NULL → NULL", "NULL = NULL → NULL"; IS compares anything; LIKE
//   (case-sensitive) and ILIKE with % and _; IN.
// - Vector selection: Select by expression; Select by location ("Default menu: Vector ►
//   Research Tools"; predicates intersect, contain, disjoint, equal, touch, overlap,
//   are within, cross; several are ORed); Select within distance ("within the
//   specified maximum distance from the features in an additional reference layer",
//   default 100); each with "Modify current selection by" (new, add, within, remove).
// - QGIS GUI: Edit ► Select ► Select Features by Expression… (Ctrl+F3); Vector ► Research
//   Tools ► Select by Location… and Select Within Distance…; Invert selection (Ctrl+R in
//   the attribute table). Creating layers: Export ► Save Selected Features As….
// - AND binds tighter than OR in QGIS expressions, as in SQL: pinned by
//   05-asking-questions.test.js on the engine, which follows that order.
// Re-read them when editing this tutorial: QGIS 4 changes menus, and the LTR moves on.
//
// The data is made up for "Sample Town" (real coordinates near the Chesapeake Bay).
import { turf } from '../../../engine/map/geometry';

const ATTRIBUTION = 'Made-up sample data for this course';
const feature = (properties, geometry) => ({ type: 'Feature', properties, geometry });
const point = (properties, at) => feature(properties, { type: 'Point', coordinates: at });
const collection = (features) => `${JSON.stringify({ type: 'FeatureCollection', features }, null, 2)}\n`;
const close = (ring) => [...ring, ring[0]];

const RIVERSIDE = close([[-76.497, 38.976], [-76.488, 38.976], [-76.488, 38.982], [-76.497, 38.982]]);
const POND = close([[-76.4945, 38.98], [-76.4945, 38.9812], [-76.4915, 38.9812], [-76.4915, 38.98]]);
const HILL = close([[-76.481, 38.984], [-76.476, 38.984], [-76.476, 38.988], [-76.481, 38.988]]);
const TRAIL = [[-76.502, 38.974], [-76.492, 38.979], [-76.484, 38.981], [-76.478, 38.986]];
const PARKS = collection([
  feature({ name: 'Riverside Park', opened: 1987, dogs_allowed: true }, { type: 'Polygon', coordinates: [RIVERSIDE, POND] }),
  feature({ name: 'Hill Park', opened: 2011, dogs_allowed: false }, { type: 'Polygon', coordinates: [HILL] }),
]);
const TRAILS = collection([feature({ name: 'River Trail', surface: 'gravel' }, { type: 'LineString', coordinates: TRAIL })]);

// Places with the attributes the questions need: some phones were never recorded (null)
const PLACE_LIST = [
  ['Visitor Center', 'visitor_center', 1995, '410-555-0101', [-76.495, 38.978]],
  ['Fountain', 'fountain', 1987, null, [-76.49, 38.98]],
  ['Town Library', 'library', 1962, '410-555-0102', [-76.484, 38.979]],
  ['Bayview Elementary', 'school', 1958, '410-555-0103', [-76.4995, 38.9855]],
  ['Harbor Middle School', 'school', 1994, '410-555-0104', [-76.4735, 38.9765]],
  ['Hill School', 'school', 2008, null, [-76.4855, 38.9875]],
  ['Main Street Clinic', 'clinic', 1979, '410-555-0105', [-76.4865, 38.9745]],
  ['Riverside Clinic', 'clinic', 2003, '410-555-0106', [-76.5015, 38.9795]],
  ['Corner Cafe', 'cafe', 2016, null, [-76.4815, 38.9775]],
  ['Fire Station 1', 'fire_station', 1971, '410-555-0107', [-76.4895, 38.9865]],
  ['Picnic Shelter', 'shelter', 1990, null, [-76.4785, 38.9862]],
];
const PLACES = collection(PLACE_LIST.map(([name, type, opened, phone, at]) => point({ name, type, opened, phone }, at)));

// Homes: a made-up street grid, each home a point with an address
const HOME_LIST = [];
let n = 0;
for (let r = 0; r < 7; r += 1) {
  for (let c = 0; c < 8; c += 1) {
    const lon = -76.5025 + c * 0.0036 + (r % 2) * 0.0012;
    const lat = 38.9722 + r * 0.0026;
    n += 1;
    const at = [Number(lon.toFixed(5)), Number(lat.toFixed(5))];
    // No homes in the parks
    if (turf.booleanPointInPolygon(at, turf.polygon([RIVERSIDE])) || turf.booleanPointInPolygon(at, turf.polygon([HILL]))) continue;
    HOME_LIST.push([`${100 + n * 2} ${['Bay', 'Mill', 'Oak', 'Harbor', 'Hill', 'Creek', 'Ridge'][r]} Street`, 1 + ((r + c) % 3), at]);
  }
}
const HOMES = collection(HOME_LIST.map(([address, floors, at]) => point({ address, floors }, at)));

const LAYER_STYLE = {
  'places.geojson': { name: 'Places', color: '#c2410c' },
  'homes.geojson': { name: 'Homes', color: '#0369a1' },
  'trails.geojson': { name: 'Trails', color: '#7c3aed' },
  'parks.geojson': { name: 'Parks', color: '#2e7d32', attribution: ATTRIBUTION },
};
const mapWith = (file, select, also = []) => `${JSON.stringify({
  title: 'Sample Town',
  layers: [file, ...also, 'trails.geojson', 'parks.geojson'].map((f) => ({ file: f, ...LAYER_STYLE[f], ...(f === file && select ? { select } : {}) })),
}, null, 2)}\n`;
const filesFor = (map, layerFiles) => [
  { path: 'map.json', starter: map },
  ...layerFiles.map((p) => ({ path: p, starter: { 'places.geojson': PLACES, 'homes.geojson': HOMES, 'trails.geojson': TRAILS, 'parks.geojson': PARKS }[p] })),
];
const PLACE_FILES = ['places.geojson', 'trails.geojson', 'parks.geojson'];
const HOME_FILES = ['homes.geojson', 'trails.geojson', 'parks.geojson'];

// The right answers, worked out here from the data without the engine's selection code
const placeNames = (keep) => PLACE_LIST.filter((p) => keep(p)).map((p) => p[0]);
const SCHOOLS = placeNames((p) => p[1] === 'school');
const NO_PHONE = placeNames((p) => p[3] === null);
const OLD_SCHOOLS_CLINICS = placeNames((p) => ['school', 'clinic'].includes(p[1]) && p[2] < 1990);
const IN_PARKS = placeNames((p) => [RIVERSIDE, HILL].some((ring) => turf.booleanPointInPolygon(p[4], turf.polygon([ring]))) && !turf.booleanPointInPolygon(p[4], turf.polygon([POND])));
const NEAR_TRAIL_M = 200;
const trailLine = turf.lineString(TRAIL);
const NEAR_TRAIL = HOME_LIST.filter((h) => turf.pointToLineDistance(h[2], trailLine, { units: 'meters' }) <= NEAR_TRAIL_M).map((h) => h[0]);

const unreadable = ({ errors, problems }) => {
  if (errors.length) {
    const e = errors[0];
    return `${e.file} can't be read${e.line ? ` (line ${e.line})` : ''}: ${e.message}`;
  }
  if (problems.length) return problems[0];
  return null;
};

// Judge a selection by the names (or addresses) it picked
const judge = (file, key, want, what) => (args) => {
  const cannot = unreadable(args);
  if (cannot) return cannot;
  const layer = args.layers.find((l) => l.file === file);
  if (!layer) return `map.json should still list ${file}.`;
  if (!layer.select) return `The ${layer.name} layer has no "select" yet in map.json.`;
  const features = args.drawn[file].features;
  const got = (args.selected[file] || []).map((i) => features[i].properties[key]);
  if (!got.length) return `Nothing is selected. ${what.none}`;
  const extra = got.filter((x) => !want.includes(x));
  const missing = want.filter((x) => !got.includes(x));
  if (extra.length) return `${got.length} selected, but ${extra[0]}${extra.length > 1 ? ` and ${extra.length - 1} more` : ''} ${extra.length > 1 ? 'are' : 'is'} not ${what.target}. ${what.extra || ''}`.trim();
  if (missing.length) return `${got.length} selected, but ${missing[0]}${missing.length > 1 ? ` and ${missing.length - 1} more` : ''} ${missing.length > 1 ? 'are' : 'is'} missing. ${what.missing || ''}`.trim();
  return true;
};

const askingQuestions = {
  slug: 'asking-the-map-questions',
  number: 5,
  title: 'Asking the map questions',
  situation: 'A storm is coming. The emergency manager wants lists by noon: every school, every place with no phone on file, the homes near the river for warning letters. Each list is a question to the map, and each has a classic trap that quietly gives a wrong list.',
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['select by expression', 'NULL', 'AND and OR', 'select by location', 'select within distance'],
  aws: [],
  overview: 'Select features by their attributes and by where they are, and dodge the traps that give a wrong list.',
  steps: [
    {
      id: 'selections',
      kind: 'read',
      runtime: 'map',
      title: 'Two kinds of question',
      minutes: 6,
      body: `A GIS answers two kinds of question, and you'll use both every day:

| Kind | Asks about | Example | QGIS tool |
|---|---|---|---|
| **Attribute query** | The facts in the table | Which places are schools? | Select by Expression |
| **Spatial query** | Where features are, compared with other features | Which homes are near the river? | Select by Location, Select Within Distance |

The answer is a **selection**: the features that match, drawn yellow, as QGIS draws them. Nothing is deleted or copied; you can then count them, read them in the attribute table, or save them as a new layer.

In this course a layer's selection is written in \`map.json\`, under \`"select"\`:

\`\`\`json
"select": {
  "expression": "\\"type\\" = 'school'",
  "location": { "predicate": "are within", "of": "parks.geojson" },
  "distance": { "of": "trails.geojson", "metres": 200 }
}
\`\`\`

Each part is optional; when you give several, a feature must pass them all. The **expression** is written as in QGIS's *Select by Expression*. In map.json it sits inside a JSON string, so each double quote around a field name is written \`\\"\`.

The map below already selects the schools: see "(${SCHOOLS.length} selected)" in the legend. Select a few places to read their attributes. The next steps ask the questions for real.`,
      files: filesFor(mapWith('places.geojson', { expression: `"type" = 'school'` }), PLACE_FILES),
      scenario: {},
    },
    {
      id: 'quotes',
      kind: 'try',
      runtime: 'map',
      title: 'Double quotes for fields, single for text',
      minutes: 6,
      task: `The emergency manager wants **every school**. A volunteer wrote \`"type" = "school"\` and got an error, not a list (see the notice on the map).

In QGIS expressions, **double quotes mean a field** and **single quotes mean text**. \`"school"\` asks for a field called *school*, and there isn't one. Fix the expression in \`map.json\` so it compares the *type* field with the text *school*. (In map.json, the double quotes around *type* stay written as \`\\"\`.)`,
      hint: 'The expression should read `"type" = \'school\'`, which in map.json is `"expression": "\\"type\\" = \'school\'"`.',
      files: filesFor(mapWith('places.geojson', { expression: `"type" = "school"` }), PLACE_FILES),
      solution: { 'map.json': mapWith('places.geojson', { expression: `"type" = 'school'` }) },
      scenario: {},
      check: judge('places.geojson', 'name', SCHOOLS, { target: 'a school', none: 'Compare "type" with \'school\', in single quotes.' }),
      success: `${SCHOOLS.length} schools. Remember it as: "double for the drawer (the field), single for the string". QGIS even accepts a field with no quotes at all (\`type = 'school'\`), but never text without single quotes.`,
    },
    {
      id: 'null',
      kind: 'try',
      runtime: 'map',
      title: 'Find the places with no phone on file',
      minutes: 6,
      task: `Next: **places with no phone number on file**, so someone can call round for one. The volunteer wrote \`"phone" = NULL\`. No error this time, but **nothing is selected**, though several places have no phone.

That's how QGIS treats NULL: *no value* is not equal to anything, not even to NULL, so \`"phone" = NULL\` is NULL (unknown) for every place, never true. Change the expression to ask whether the phone **IS NULL**.`,
      hint: 'The expression should read `"phone" IS NULL`.',
      files: filesFor(mapWith('places.geojson', { expression: '"phone" = NULL' }), PLACE_FILES),
      solution: { 'map.json': mapWith('places.geojson', { expression: '"phone" IS NULL' }) },
      scenario: {},
      check: judge('places.geojson', 'name', NO_PHONE, { target: 'missing a phone', none: 'With = NULL nothing ever matches. Use IS NULL.' }),
      success: `${NO_PHONE.length} places to call round for. The same rule holds in SQL databases: test for missing values with IS NULL and IS NOT NULL, never = or <>.`,
    },
    {
      id: 'and-before-or',
      kind: 'try',
      runtime: 'map',
      title: 'AND before OR',
      minutes: 7,
      task: `Now: **schools and clinics that opened before 1990**, whose buildings may need checking. The volunteer wrote:

\`"type" = 'school' OR "type" = 'clinic' AND "opened" < 1990\`

It runs, but the list is wrong: it has a school from ${PLACE_LIST.filter((p) => p[1] === 'school' && p[2] >= 1990).map((p) => p[2]).sort()[0]}. **AND is worked out before OR**, as in arithmetic × comes before +. So QGIS read it as *every school, plus clinics before 1990*.

Fix the expression so the date applies to both kinds. Brackets do it; so does \`IN\`.`,
      hint: 'Either `("type" = \'school\' OR "type" = \'clinic\') AND "opened" < 1990`, or `"type" IN (\'school\', \'clinic\') AND "opened" < 1990`.',
      files: filesFor(mapWith('places.geojson', { expression: `"type" = 'school' OR "type" = 'clinic' AND "opened" < 1990` }), PLACE_FILES),
      solution: { 'map.json': mapWith('places.geojson', { expression: `("type" = 'school' OR "type" = 'clinic') AND "opened" < 1990` }) },
      scenario: {},
      check: judge('places.geojson', 'name', OLD_SCHOOLS_CLINICS, { target: 'a school or clinic from before 1990', extra: 'Put brackets around the two types, so "opened" < 1990 applies to both.', none: 'Select schools and clinics, then keep those opened before 1990.' }),
      success: `${OLD_SCHOOLS_CLINICS.length} buildings to check. When an expression mixes AND and OR, add brackets even where they aren't needed: the next reader won't have to remember which comes first.`,
    },
    {
      id: 'inside-parks',
      kind: 'try',
      runtime: 'map',
      title: 'Which places are inside a park?',
      minutes: 6,
      task: `A spatial question now. The parks department will close the parks during the storm and wants **every place inside a park**. No attribute says which park a place is in, so the answer comes from the geometry.

In \`map.json\`, replace the Places layer's \`"select"\` with a **location** test: the places that **are within** the features of \`parks.geojson\`.`,
      hint: 'Make it `"select": { "location": { "predicate": "are within", "of": "parks.geojson" } }`.',
      files: filesFor(mapWith('places.geojson', null), PLACE_FILES),
      solution: { 'map.json': mapWith('places.geojson', { location: { predicate: 'are within', of: 'parks.geojson' } }) },
      scenario: {},
      check: judge('places.geojson', 'name', IN_PARKS, { target: 'inside a park', none: 'Use "location" with the predicate "are within" and "of": "parks.geojson".', extra: 'Is the predicate "are within"? "disjoint" picks the places outside every park.' }),
      success: `${IN_PARKS.length} places: ${IN_PARKS.join(', ')}. The map knew without any "park" field, because the shapes say so. That's the GIS's strength: questions about where, answered from the geometry itself.`,
    },
    {
      id: 'near-the-river',
      kind: 'try',
      runtime: 'map',
      title: 'Homes within 200 m of the river',
      minutes: 7,
      task: `Last list: **homes within ${NEAR_TRAIL_M} m of the River Trail**, which runs along the river, for flood warning letters. The volunteer's selection uses a distance of **0.002**, "because 0.002 degrees is about 200 m", and selects nothing.

Distance here is in **metres**, so 0.002 means 2 mm. (In QGIS the distance is in the layer's CRS units: degrees for EPSG:4326, so the Build it step reprojects first, as in Tutorial 3.) Fix the distance in \`map.json\`.`,
      hint: `Make it \`"distance": { "of": "trails.geojson", "metres": ${NEAR_TRAIL_M} }\`.`,
      files: filesFor(mapWith('homes.geojson', { distance: { of: 'trails.geojson', metres: 0.002 } }), HOME_FILES),
      solution: { 'map.json': mapWith('homes.geojson', { distance: { of: 'trails.geojson', metres: NEAR_TRAIL_M } }) },
      scenario: {},
      check: judge('homes.geojson', 'address', NEAR_TRAIL, { target: `within ${NEAR_TRAIL_M} m of the trail`, none: `0.002 metres is 2 mm. Write the distance in metres: ${NEAR_TRAIL_M}.`, missing: `Is the distance ${NEAR_TRAIL_M}?`, extra: `Is the distance ${NEAR_TRAIL_M}?` }),
      success: `${NEAR_TRAIL.length} letters to print. In QGIS you would now open the attribute table, show only the selected features, and export them (Export ► Save Selected Features As…) for the mail merge.`,
    },
    {
      id: 'check-yourself',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        { q: 'In a QGIS expression, what does `"school"` (double quotes) mean?', options: ['The text school', 'The value of a field named school', 'A comment', 'Either, QGIS guesses'], answer: 1, explain: 'Double quotes name a field; single quotes make text. \'school\' is the text.' },
        { q: 'What does `"phone" = NULL` return for a place whose phone is NULL?', options: ['TRUE', 'FALSE', 'NULL, so the place is not selected', 'An error'], answer: 2, explain: 'Comparing with NULL gives NULL (unknown), and only TRUE selects. Use "phone" IS NULL.' },
        { q: 'How does QGIS read `"a" = 1 OR "b" = 2 AND "c" = 3`?', options: ['("a" = 1 OR "b" = 2) AND "c" = 3', '"a" = 1 OR ("b" = 2 AND "c" = 3)', 'Left to right, whatever the words', 'It refuses mixed AND and OR'], answer: 1, explain: 'AND binds tighter than OR, as × before +. Add brackets to say what you mean.' },
        { q: 'You want the places that are inside a park. Which Select by Location predicate?', options: ['contain', 'disjoint', 'are within', 'touch'], answer: 2, explain: '"are within": the place is completely inside the park. "contain" is the other way round: the park would have to be inside the place.' },
        { q: 'Your layer is in EPSG:4326 and you run Select Within Distance with 200. What happens?', options: ['It selects within 200 m', 'It selects within 200 degrees: nearly everything', 'It refuses to run', 'It selects within 200 feet'], answer: 1, explain: 'QGIS measures in the layer\'s CRS units, degrees here. Reproject to a CRS in metres first (EPSG:26985 in Maryland).' },
        { q: 'After selecting, how do you keep the result as its own layer in QGIS?', options: ['Ctrl+C on the map', 'Right-click the layer ► Export ► Save Selected Features As…', 'Project ► Save', 'Delete the other features'], answer: 1, explain: 'Save Selected Features As writes only the selection to a new file; the original layer is unchanged.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'gis5-kinds', front: 'Attribute query vs spatial query', back: 'Attribute: asks about the facts in the table ("type" = \'school\'). Spatial: asks where features are compared with others (inside, near).', tags: ['queries'], difficulty: 'easy' },
        { id: 'gis5-selection', front: 'What is a selection?', back: 'The features that match a query, highlighted (yellow in QGIS). Nothing is deleted or copied until you export it.', tags: ['queries'], difficulty: 'easy' },
        { id: 'gis5-quotes', front: 'Quotes in QGIS expressions', back: '"double" = a field, \'single\' = text, numbers bare: "type" = \'school\' AND "opened" < 1990.', tags: ['expressions'], difficulty: 'medium' },
        { id: 'gis5-null', front: 'Testing for a missing value', back: '"field" IS NULL (or IS NOT NULL). "field" = NULL is NULL for every feature, so it selects nothing.', tags: ['expressions'], difficulty: 'medium' },
        { id: 'gis5-precedence', front: 'AND vs OR: which first?', back: 'AND. a OR b AND c means a OR (b AND c). Use brackets, or IN (\'x\', \'y\') for a list of values.', tags: ['expressions'], difficulty: 'medium' },
        { id: 'gis5-like', front: 'LIKE and ILIKE', back: 'Pattern match: % any text, _ one character. LIKE is case-sensitive; ILIKE is not. "name" ILIKE \'%clinic%\'.', tags: ['expressions'], difficulty: 'medium' },
        { id: 'gis5-predicates', front: 'Select by Location: are within vs contain', back: 'are within: the selected feature is inside the other. contain: the selected feature has the other inside it.', tags: ['spatial'], difficulty: 'hard' },
        { id: 'gis5-distance', front: 'Select Within Distance: the unit', back: 'The layer\'s CRS units. In EPSG:4326 that is degrees, so reproject to a metre CRS first.', tags: ['spatial', 'QGIS'], difficulty: 'hard' },
        { id: 'gis5-export', front: 'Keep a selection as a new layer', back: 'Right-click the layer ► Export ► Save Selected Features As…', tags: ['QGIS'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: the storm lists in QGIS',
      minutes: 30,
      body: `QGIS 3.44 LTR again, with the same town. Download the four files below into \`gis-course/tutorial-5\` and add them all (**Layer ► Add Layer ► Add Vector Layer…**).

**1. Select by expression.** Select *places* in the Layers panel, then **Edit ► Select ► Select Features by Expression…** (\`Ctrl\`+\`F3\`). Type \`"type" = 'school'\` and press **Select Features**: ${SCHOOLS.length} turn yellow. Try \`"type" = "school"\` too and read QGIS's message.

**2. NULL.** Try \`"phone" = NULL\` (nothing), then \`"phone" IS NULL\` (${NO_PHONE.length}). Open the attribute table (\`F6\`) and choose **Show Selected Features** at the bottom left to read them.

**3. AND before OR.** Try \`"type" = 'school' OR "type" = 'clinic' AND "opened" < 1990\`, then the version with brackets. Compare the counts.

**4. Select by location.** **Vector ► Research Tools ► Select by Location…**: select features from *places*, where the features **are within**, comparing to *parks*, **Run**: ${IN_PARKS.length} places.

**5. Reproject before measuring.** The files are in EPSG:4326, where a distance is in degrees. Run **Reproject layer** (Processing Toolbox) on *homes* and on *trails*, Target CRS **EPSG:26985**.

**6. Select within distance.** **Vector ► Research Tools ► Select Within Distance…**: select features from the reprojected homes, by comparing to the reprojected trails, within **${NEAR_TRAIL_M}** (metres, the CRS's unit), **Run**: ${NEAR_TRAIL.length} homes.

**7. Keep the list.** Right-click the reprojected homes ► **Export ► Save Selected Features As…**, format **GeoPackage** or **CSV**, file \`warning-letters\`. Only the selected homes are written.

**8. Save the project** next to the data.`,
      downloads: [
        { filename: 'places.geojson', label: 'places.geojson', content: () => PLACES },
        { filename: 'homes.geojson', label: 'homes.geojson', content: () => HOMES },
        { filename: 'trails.geojson', label: 'trails.geojson', content: () => TRAILS },
        { filename: 'parks.geojson', label: 'parks.geojson', content: () => PARKS },
      ],
      checklist: [
        `"type" = 'school' selected ${SCHOOLS.length} places; "type" = "school" gave an error`,
        `"phone" IS NULL selected ${NO_PHONE.length} places; = NULL selected none`,
        'The bracketed AND / OR expression gave a shorter, right list',
        `Select by Location (are within parks) selected ${IN_PARKS.length} places`,
        `Select Within Distance on the reprojected layers selected ${NEAR_TRAIL.length} homes`,
        'warning-letters holds only the selected homes',
      ],
    },
  ],
};

// For the tests: the answers worked out from the data
export const facts = { PLACE_LIST, HOME_LIST, SCHOOLS, NO_PHONE, OLD_SCHOOLS_CLINICS, IN_PARKS, NEAR_TRAIL, NEAR_TRAIL_M, mapWith };

export default askingQuestions;
