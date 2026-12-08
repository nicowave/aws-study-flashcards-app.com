// Tutorial 1 (free): what a GIS is. Places plus facts about them, layers, the
// attribute table, and the order layers are drawn in. Two map steps
// (runtime: 'map'), then QGIS on the learner's own computer.
//
// Facts read on 2026-12-08:
// - qgis.org/download: the current release is QGIS 4.4.0 'Auckland' (2026-11-20); the
//   Long Term Release (LTR) is 3.44.16 'Solothurn'; "If you are unsure which version is
//   best for you, download the LTR." The steps follow the 3.44 manual.
// - QGIS 3.44 manual, Opening Data: Layer ► Add Layer ► Add Vector Layer (Ctrl+Shift+V);
//   the Browser panel can drag files onto the map or the Layers panel.
// - QGIS 3.44 manual, General Tools: Identify Features is View ► Identify Features
//   (Ctrl+Shift+I, Cmd+Shift+I on a Mac); "the higher a layer is in the panel, the higher
//   (hence, more visible) it'll be in the map view"; a new layer lands in the panel by the
//   order points, lines, polygons, ...; F7 opens the Layer Styling panel.
// - QGIS 3.44 manual, QGIS GUI: Open Attribute Table is F6.
// - RFC 7946 (GeoJSON) 3.1.1: "The first two elements are longitude and latitude ...
//   precisely in that order"; 3.2: a Feature has "geometry" and "properties"; 4: GeoJSON
//   coordinates are WGS 84, in decimal degrees.
// Re-read them when editing this tutorial: QGIS 4 changes menus, and the LTR moves on.
//
// The data is made up: "Sample Town" is not a real place, though its coordinates are
// real ones (near the Chesapeake Bay), so the scale bar and the coordinates make sense.

const ATTRIBUTION = 'Made-up sample data for this course';

const feature = (properties, geometry) => ({ type: 'Feature', properties, geometry });
const collection = (features) => `${JSON.stringify({ type: 'FeatureCollection', features }, null, 2)}\n`;

// Riverside Park: a polygon the trail crosses, with two places inside it
const RIVERSIDE = [[-76.497, 38.976], [-76.488, 38.976], [-76.488, 38.982], [-76.497, 38.982], [-76.497, 38.976]];
const HILL = [[-76.481, 38.984], [-76.476, 38.984], [-76.476, 38.988], [-76.481, 38.988], [-76.481, 38.984]];

const PARKS = collection([
  feature({ name: 'Riverside Park', opened: 1987, dogs_allowed: true }, { type: 'Polygon', coordinates: [RIVERSIDE] }),
  feature({ name: 'Hill Park', opened: 2011, dogs_allowed: false }, { type: 'Polygon', coordinates: [HILL] }),
]);

const TRAILS = collection([
  feature({ name: 'River Trail', surface: 'gravel' }, { type: 'LineString', coordinates: [[-76.502, 38.974], [-76.492, 38.979], [-76.484, 38.981], [-76.478, 38.986]] }),
]);

const LIBRARY_AT = [-76.484, 38.979];
const placesWith = (libraryName) => collection([
  feature({ name: 'Visitor Center', type: 'visitor_center', open_daily: true }, { type: 'Point', coordinates: [-76.495, 38.978] }),
  feature({ name: 'Fountain', type: 'fountain', open_daily: true }, { type: 'Point', coordinates: [-76.490, 38.980] }),
  feature({ name: libraryName, type: 'library', open_daily: false }, { type: 'Point', coordinates: LIBRARY_AT }),
]);
const PLACES = placesWith(null);
const PLACES_FIXED = placesWith('Town Library');

const doc = (order) => `${JSON.stringify({
  title: 'Sample Town',
  layers: order.map((file) => ({
    file,
    name: { 'places.geojson': 'Places', 'trails.geojson': 'Trails', 'parks.geojson': 'Parks' }[file],
    color: { 'places.geojson': '#c2410c', 'trails.geojson': '#7c3aed', 'parks.geojson': '#2e7d32' }[file],
    ...(file === 'parks.geojson' ? { attribution: ATTRIBUTION } : {}),
  })),
}, null, 2)}\n`;
const RIGHT_ORDER = ['places.geojson', 'trails.geojson', 'parks.geojson'];
const MAP_RIGHT = doc(RIGHT_ORDER);
const MAP_WRONG = doc(['parks.geojson', 'trails.geojson', 'places.geojson']);

// Every layer file, as a step's files list. The one to edit comes first; the others are there to read.
const files = (first, map, places) => {
  const all = [
    { path: 'places.geojson', starter: places },
    { path: 'trails.geojson', starter: TRAILS },
    { path: 'parks.geojson', starter: PARKS },
    { path: 'map.json', starter: map },
  ];
  return [all.find((f) => f.path === first), ...all.filter((f) => f.path !== first)];
};

const unreadable = ({ errors, problems }) => {
  if (errors.length) {
    const e = errors[0];
    return `${e.file} can't be read${e.line ? ` (line ${e.line})` : ''}: ${e.message}`;
  }
  if (problems.length) return problems[0];
  return null;
};

const sameShape = (a, b) => JSON.stringify(a?.geometry) === JSON.stringify(b?.geometry);

const whatAGisIs = {
  slug: 'what-a-gis-is',
  number: 1,
  title: 'What a GIS is: places, plus facts about them',
  situation: 'A colleague keeps the town\'s parks, trails and places in a spreadsheet and a folder of PDF maps. Someone asks which places are inside a park, and nobody can answer without squinting at a map. A GIS keeps where things are and what is true about them together, so the map can answer.',
  level: 'Beginner',
  hours: 1,
  free: true,
  skills: ['features', 'layers', 'attribute table', 'layer order'],
  aws: [],
  overview: 'Read a map like a GIS does: features, attributes and layers.',
  steps: [
    {
      id: 'places-and-facts',
      kind: 'read',
      runtime: 'map',
      title: 'Features, attributes and layers',
      minutes: 6,
      body: `A **GIS** (geographic information system) is software that stores *where* things are together with *what is true about them*, and then draws and queries both at once.

Why not just a spreadsheet with an address column? A spreadsheet can't tell which places are *inside* a park, which homes are *within 500 metres* of a river, or what a trail *crosses*. Those are questions about shape and position. A GIS stores the shape itself, so it can answer them.

Every thing on a GIS map is a **feature**, and every feature has two parts:

| Part | What it holds | Example |
|---|---|---|
| **Geometry** | Where it is and what shape it has | A point, a line or an area (a polygon) |
| **Attributes** | Facts about it, in named fields | \`name\`: Riverside Park, \`opened\`: 1987 |

Features of one kind live together in a **layer**: all the parks in one layer, all the trails in another. A layer's attributes form a table, the **attribute table**, with one row per feature and one column per field.

Three geometry types cover most maps:

| Geometry | Good for | In this town |
|---|---|---|
| **Point** | Things you'd mark with a pin | Places: a library, a fountain |
| **Line** | Things you follow | A trail |
| **Polygon** | Things with an area | Parks |

The map below is **Sample Town**, made-up data with three layers. **Select any feature** to see its attributes, the way QGIS's *Identify Features* tool shows them. The files above it are the layers themselves, in **GeoJSON**, a text format for features: every feature has a \`"geometry"\` and \`"properties"\` (GeoJSON's name for attributes). You'll read more of it in Tutorial 2.

One thing to notice already: two places inside the park can't be selected. That's the next step.`,
      files: files('map.json', MAP_WRONG, PLACES),
      scenario: {},
    },
    {
      id: 'layer-order',
      kind: 'try',
      runtime: 'map',
      title: 'Put the layers in the order a reader needs',
      minutes: 8,
      task: `Try to select the **Fountain** or the **Visitor Center**: you can't, because the park is drawn over them. In \`map.json\`, the map document, the first layer listed is drawn **on top**, as in QGIS's *Layers* panel, where the layer higher in the list is drawn over the ones below it.

Reorder the \`layers\` list so **Places** are on top, then **Trails**, then **Parks** at the bottom. Move whole entries (each \`{ ... }\` with its comma), and keep all three. Then select the Fountain to check. Every place can be selected now, which the next step needs.`,
      hint: 'The list should read places.geojson, then trails.geojson, then parks.geojson. Every entry except the last ends with a comma.',
      files: files('map.json', MAP_WRONG, PLACES),
      solution: { 'map.json': MAP_RIGHT },
      scenario: {},
      check: ({ layers, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const order = layers.map((l) => l.file);
        for (const f of RIGHT_ORDER) if (!order.includes(f)) return `${f} is no longer in map.json's "layers". Keep all three: move entries, don't delete them.`;
        if (order.length !== RIGHT_ORDER.length) return 'map.json should list each layer once.';
        if (order[0] !== 'places.geojson') return `The top layer is ${order[0]}. Put places.geojson first, so the places are drawn over everything else.`;
        if (order[1] !== 'trails.geojson') return 'Places are on top now. Put trails.geojson next, above parks.geojson, so the trail shows across the park.';
        return true;
      },
      success: 'Points over lines over polygons: small things on top, big areas at the bottom. QGIS uses the same order when it adds new layers, for the same reason.',
    },
    {
      id: 'fill-the-gap',
      kind: 'try',
      runtime: 'map',
      title: 'Find the missing attribute and fill it in',
      minutes: 8,
      task: `With the layers in order, every place can be selected. One of the three has no name: its \`name\` is \`null\`, which a GIS shows as **NULL**, meaning *no value recorded* (not zero, not empty text). Select each place on the map to find it.

Then, in \`places.geojson\`, give that place the name **Town Library**, and press **Show on the map**. Change only that one value: the place stays where it is.`,
      hint: 'The place with `"type": "library"` has `"name": null`. Write `"name": "Town Library"` instead, with double quotes around the text and no quotes around `null` when it was there.',
      files: files('places.geojson', MAP_RIGHT, PLACES),
      solution: PLACES_FIXED,
      scenario: {},
      check: ({ data, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const features = data['places.geojson']?.features;
        if (!Array.isArray(features)) return 'places.geojson should still be a FeatureCollection with its "features" list.';
        const before = JSON.parse(PLACES).features;
        if (features.length !== before.length) return `places.geojson should still have ${before.length} places. It has ${features.length}.`;
        const library = features.find((f) => f?.properties?.type === 'library');
        if (!library) return 'The place with "type": "library" is missing. Change only its name.';
        if (!sameShape(library, before[2])) return 'The library moved: its "geometry" changed. Put its coordinates back and change only "name".';
        const name = library.properties.name;
        if (name === null || name === undefined) return 'The library\'s "name" is still empty. Select it on the map: its name shows NULL.';
        if (typeof name !== 'string') return 'A name is text, so it goes in double quotes: "name": "Town Library".';
        if (name !== 'Town Library') return `The library is now called "${name}". Spell it exactly: Town Library.`;
        for (let i = 0; i < 2; i += 1) {
          if (features[i]?.properties?.name !== before[i].properties.name || !sameShape(features[i], before[i])) return `Change only the library: ${before[i].properties.name} should stay as it was.`;
        }
        return true;
      },
      success: 'The library has its name, and its geometry didn\'t move. That split is the heart of a GIS: you can correct a fact without touching the shape, or move a shape without losing its facts.',
    },
    {
      id: 'check-yourself',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        { q: 'What two things does a GIS keep for every feature?', options: ['A name and a colour', 'Its geometry (where and what shape) and its attributes (facts about it)', 'A latitude and a photo', 'A layer and a legend'], answer: 1, explain: 'Geometry is where the feature is and its shape; attributes are the facts in its row of the attribute table.' },
        { q: 'Which geometry type fits a bus stop, a road and a lake, in that order?', options: ['Polygon, line, point', 'Point, line, polygon', 'Point, polygon, line', 'Line, line, polygon'], answer: 1, explain: 'A bus stop is a spot (point), a road is something you follow (line), and a lake covers an area (polygon). At another scale the answer can change: a lake on a world map may be just a point.' },
        { q: 'In QGIS\'s Layers panel, which layer is drawn on top of the others?', options: ['The one added first', 'The one higher in the list', 'The one with the most features', 'Polygons always'], answer: 1, explain: 'The QGIS manual: "the higher a layer is in the panel, the higher (hence, more visible) it\'ll be in the map view." Drag a layer up or down to change it.' },
        { q: 'A field shows NULL for one feature. What does that mean?', options: ['The value is 0', 'The value is empty text', 'No value was recorded', 'The feature has no geometry'], answer: 2, explain: 'NULL means unknown or missing. It is not zero and not an empty string, and queries treat it differently from both.' },
        { q: 'In GeoJSON, a point is written [-76.49, 38.98]. Which number is the longitude?', options: ['38.98', '-76.49', 'Either: GeoJSON accepts both orders', 'Neither: GeoJSON uses metres'], answer: 1, explain: 'The GeoJSON standard (RFC 7946) puts longitude first, then latitude, in decimal degrees. Many people say "lat, long" out loud, which is why swapped coordinates are such a common mistake.' },
        { q: 'You select a park on the map and a box lists its name, opening year and whether dogs are allowed. Which QGIS tool does that?', options: ['Identify Features', 'Measure Line', 'Add Vector Layer', 'Layer Styling'], answer: 0, explain: 'Identify Features (View ► Identify Features, or Ctrl+Shift+I) shows the attributes of the feature you click.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'gis1-gis', front: 'What is a GIS?', back: 'A geographic information system: software that stores where things are (geometry) with facts about them (attributes), and draws and queries both together.', tags: ['basics'], difficulty: 'easy' },
        { id: 'gis1-feature', front: 'What is a feature?', back: 'One thing on the map: a geometry plus its attributes. One row in its layer\'s attribute table.', tags: ['basics'], difficulty: 'easy' },
        { id: 'gis1-layer', front: 'What is a layer?', back: 'A set of features of one kind with the same fields, such as all the parks. Drawn and styled together.', tags: ['basics'], difficulty: 'easy' },
        { id: 'gis1-types', front: 'The three common geometry types', back: 'Point (a spot), line (something you follow), polygon (an area).', tags: ['geometry'], difficulty: 'easy' },
        { id: 'gis1-null', front: 'NULL in an attribute table', back: 'No value recorded. Not zero, not empty text.', tags: ['attributes'], difficulty: 'medium' },
        { id: 'gis1-order', front: 'Which layer does QGIS draw on top?', back: 'The one higher in the Layers panel. Usual order: points, then lines, then polygons.', tags: ['layers', 'QGIS'], difficulty: 'easy' },
        { id: 'gis1-lonlat', front: 'Coordinate order in GeoJSON', back: 'Longitude, then latitude, in decimal degrees (RFC 7946).', tags: ['GeoJSON'], difficulty: 'medium' },
        { id: 'gis1-identify', front: 'QGIS: see a feature\'s attributes by clicking it', back: 'Identify Features: View ► Identify Features, or Ctrl+Shift+I (Cmd+Shift+I on a Mac).', tags: ['QGIS'], difficulty: 'easy' },
        { id: 'gis1-table', front: 'QGIS: open a layer\'s attribute table', back: 'Select the layer, then F6 (or right-click it ► Open Attribute Table).', tags: ['QGIS'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: the same map in QGIS',
      minutes: 30,
      body: `Now do it in the tool GIS teams use every day. **QGIS** is free and open source, and runs on Windows, macOS and Linux.

**1. Install QGIS.** On [qgis.org/download](https://qgis.org/download/) you'll see two versions. On 8 December 2026 they were **QGIS 4.4** (the newest) and **3.44 LTR** (Long Term Release). QGIS's own advice: *"If you are unsure which version is best for you, download the LTR."* This course follows **3.44 LTR**. Version 4 moved some menus.

**2. Get the data.** Download the three layers with the buttons below. Put them in one folder, for example \`gis-course/tutorial-1\`.

**3. Add the layers.** In QGIS: **Layer ► Add Layer ► Add Vector Layer…** (\`Ctrl\`+\`Shift\`+\`V\`), choose a file, then **Add**. Do it for all three. You can also drag the files from the **Browser** panel onto the map.

**4. Check the order.** Look at the **Layers** panel. QGIS lists new layers points first, then lines, then polygons, so the places should already be on top. Drag *parks* to the top and watch it cover the other layers, then drag it back.

**5. Identify a feature.** Choose **View ► Identify Features** (\`Ctrl\`+\`Shift\`+\`I\`; \`Cmd\`+\`Shift\`+\`I\` on a Mac), then click the library. You'll see the same attributes you saw on the practice map.

**6. Open the attribute table.** Select the *places* layer and press \`F6\`. One row per place, one column per field. If your file still has \`null\` for the library's name, the table shows **NULL**.

**7. Style one layer.** Press \`F7\` to open **Layer Styling**, select *parks*, and change the fill colour. Style is how a layer is drawn: it never changes the data.

**8. Save the project.** **Project ► Save As…** writes a \`.qgz\` file that remembers the layers, their order and their styles, but not the data itself. Keep the GeoJSON files next to it.`,
      downloads: [
        { filename: 'places.geojson', label: 'places.geojson', content: () => PLACES_FIXED },
        { filename: 'trails.geojson', label: 'trails.geojson', content: () => TRAILS },
        { filename: 'parks.geojson', label: 'parks.geojson', content: () => PARKS },
      ],
      checklist: [
        'QGIS 3.44 LTR is installed and opens',
        'The three layers are on the map, places on top and parks at the bottom',
        'Identify Features showed the library\'s attributes',
        'The places attribute table is open, with one row per place',
        'The parks layer has a new fill colour',
        'The project is saved as a .qgz next to the data',
      ],
    },
  ],
};

export default whatAGisIs;
