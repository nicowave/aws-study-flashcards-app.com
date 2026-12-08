// Tutorial 2: vector data, points, lines and polygons, and GeoJSON. Four broken
// features to fix on a live map, each judged by its geometry (engine/map/geometry.js),
// never by its text; then QGIS's own tools for the same problems, and a GeoPackage.
// The practice steps chain like React Tutorial 2's: each step starts from the one
// before's answer, so the town grows a layer at a time.
//
// Facts read on 2026-12-08:
// - RFC 7946 (GeoJSON), datatracker.ietf.org/doc/html/rfc7946:
//   3.1.1 a position has two or more numbers, "longitude and latitude ... precisely in
//   that order"; 3.1.4 a LineString has "two or more positions"; 3.1.6 "A linear ring is
//   a closed LineString with four or more positions", first and last "MUST contain
//   identical values", rings "MUST follow the right-hand rule ... exterior rings are
//   counterclockwise, and holes are clockwise", and "parsers SHOULD NOT reject Polygons
//   that do not follow the right-hand rule"; the first ring is the exterior, the others
//   holes; 4 coordinates are WGS 84 in decimal degrees; 11.2 "6 decimal places ...
//   amounts to about 10 centimeters".
// - QGIS 3.44 manual, Processing ► Vector geometry: "Check validity" (default menu
//   Vector ► Geometry Tools; Valid, Invalid (field `_errors`) and Error (point layer,
//   field `message`) outputs; method GEOS by default); "Fix geometries" ("Attempts to
//   create a valid representation of a given invalid geometry without losing any of the
//   input vertices", "Always outputs multi-geometry layer", repair method Structure by
//   default); "Swap X and Y coordinates" ("repair geometries which have accidentally had
//   their latitude and longitude values reversed"); "Force right-hand-rule": "the
//   exterior ring is oriented in a clockwise direction and any interior rings in a
//   counter-clockwise direction", the opposite of GeoJSON's.
// - QGIS 3.44 manual, Creating Layers: right-click a layer ► Export ► Save Features As…
//   (or Layer ► Save As…); File name can be a container such as a GeoPackage, with a
//   Layer name inside it.
// - GDAL GeoJSON driver (gdal.org, stable): layer option RFC7946 defaults to NO (GeoJSON
//   2008); with YES, polygons are written "counterclockwise external rings, clockwise
//   internal rings" and coordinates reprojected to WGS 84.
// - geopackage.org: "an open, standards-based, platform-independent, portable,
//   self-describing, compact format"; conventions for storing vector features, tile
//   matrix sets of imagery and raster maps, attributes and extensions "within an SQLite
//   database"; its FAQ: for simple exchange and display "something like GeoJSON may be
//   more appropriate".
// Re-read them when editing this tutorial: QGIS 4 changes menus, and the LTR moves on.
//
// The data continues Tutorial 1's made-up "Sample Town" (real coordinates near the
// Chesapeake Bay).
import { shapeProblems, windingProblems, insideBox, areaKm2, turf } from '../../../engine/map/geometry';

const ATTRIBUTION = 'Made-up sample data for this course';
// Everything in Sample Town lies inside this box: [west, south, east, north]
const TOWN = [-76.51, 38.97, -76.47, 38.99];

const feature = (properties, geometry) => ({ type: 'Feature', properties, geometry });
const collection = (features) => `${JSON.stringify({ type: 'FeatureCollection', features }, null, 2)}\n`;
const close = (ring) => [...ring, ring[0]];

// Tutorial 1's town, as it ended
const RIVERSIDE = close([[-76.497, 38.976], [-76.488, 38.976], [-76.488, 38.982], [-76.497, 38.982]]);
const HILL = close([[-76.481, 38.984], [-76.476, 38.984], [-76.476, 38.988], [-76.481, 38.988]]);
// The Duck Pond, a hole in Riverside Park: clockwise is right for a hole in GeoJSON
const POND_RIGHT = close([[-76.4945, 38.98], [-76.4945, 38.9812], [-76.4915, 38.9812], [-76.4915, 38.98]]);
const POND_WRONG = [...POND_RIGHT].reverse();

const parksWith = (pond) => collection([
  feature({ name: 'Riverside Park', opened: 1987, dogs_allowed: true }, { type: 'Polygon', coordinates: pond ? [RIVERSIDE, pond] : [RIVERSIDE] }),
  feature({ name: 'Hill Park', opened: 2011, dogs_allowed: false }, { type: 'Polygon', coordinates: [HILL] }),
]);
const PARKS = parksWith(null);
const PARKS_POND_WRONG = parksWith(POND_WRONG);
const PARKS_POND_RIGHT = parksWith(POND_RIGHT);

const TRAILS = collection([
  feature({ name: 'River Trail', surface: 'gravel' }, { type: 'LineString', coordinates: [[-76.502, 38.974], [-76.492, 38.979], [-76.484, 38.981], [-76.478, 38.986]] }),
]);

const PLACES = collection([
  feature({ name: 'Visitor Center', type: 'visitor_center', open_daily: true }, { type: 'Point', coordinates: [-76.495, 38.978] }),
  feature({ name: 'Fountain', type: 'fountain', open_daily: true }, { type: 'Point', coordinates: [-76.49, 38.98] }),
  feature({ name: 'Town Library', type: 'library', open_daily: false }, { type: 'Point', coordinates: [-76.484, 38.979] }),
]);

// Bus stops: one typed latitude first, the way people say coordinates out loud
const GATE_STOP = [-76.4975, 38.9755];
const stopsWith = (gate) => collection([
  feature({ name: 'Library Stop', routes: '1, 4', shelter: true }, { type: 'Point', coordinates: [-76.4835, 38.9785] }),
  feature({ name: 'Park Gate Stop', routes: '1', shelter: false }, { type: 'Point', coordinates: gate }),
  feature({ name: 'Hill Stop', routes: '4', shelter: true }, { type: 'Point', coordinates: [-76.4785, 38.9835] }),
]);
const STOPS_SWAPPED = stopsWith([GATE_STOP[1], GATE_STOP[0]]);
const STOPS = stopsWith(GATE_STOP);

// New areas: the Dog Park, then the Community Garden
const DOG_CORNERS = [[-76.482, 38.976], [-76.479, 38.976], [-76.479, 38.978], [-76.482, 38.978]];
const DOG_OPEN = DOG_CORNERS;
const DOG_CLOSED = close(DOG_CORNERS);
const GARDEN_SW = [-76.4875, 38.9825];
const GARDEN_SE = [-76.485, 38.9825];
const GARDEN_NE = [-76.485, 38.984];
const GARDEN_NW = [-76.4875, 38.984];
const GARDEN_RIGHT = close([GARDEN_SW, GARDEN_SE, GARDEN_NE, GARDEN_NW]);
const GARDEN_BOWTIE = close([GARDEN_SW, GARDEN_SE, GARDEN_NW, GARDEN_NE]);

const dogPark = (ring) => feature({ name: 'Dog Park', kind: 'dog_park', fenced: true }, { type: 'Polygon', coordinates: [ring] });
const garden = (ring) => feature({ name: 'Community Garden', kind: 'garden', plots: 24 }, { type: 'Polygon', coordinates: [ring] });
const AREAS_OPEN = collection([dogPark(DOG_OPEN)]);
const AREAS_DOG = collection([dogPark(DOG_CLOSED)]);
const AREAS_BOWTIE = collection([dogPark(DOG_CLOSED), garden(GARDEN_BOWTIE)]);
const AREAS = collection([dogPark(DOG_CLOSED), garden(GARDEN_RIGHT)]);

const LAYERS = {
  'stops.geojson': { name: 'Bus stops', color: '#0369a1' },
  'places.geojson': { name: 'Places', color: '#c2410c' },
  'trails.geojson': { name: 'Trails', color: '#7c3aed' },
  'areas.geojson': { name: 'Areas', color: '#b45309' },
  'parks.geojson': { name: 'Parks', color: '#2e7d32', attribution: ATTRIBUTION },
};
// Points, then lines, then polygons (Tutorial 1): the small things stay on top
const doc = (paths) => `${JSON.stringify({ title: 'Sample Town', layers: paths.map((file) => ({ file, ...LAYERS[file] })) }, null, 2)}\n`;
const MAP_STOPS = doc(['stops.geojson', 'places.geojson', 'trails.geojson', 'parks.geojson']);
const MAP_AREAS = doc(['stops.geojson', 'places.geojson', 'trails.geojson', 'areas.geojson', 'parks.geojson']);

// The step's files: the one to edit first, then the others to read
const files = (first, layers, map) => {
  const all = [...Object.entries(layers).map(([path, starter]) => ({ path, starter })), { path: 'map.json', starter: map }];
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

const featuresIn = (data, path) => {
  const fs = data[path]?.features;
  return Array.isArray(fs) ? fs : null;
};
const named = (features, name) => features.find((f) => f?.properties?.name === name);
const same = (a, b) => Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a[1] === b[1];
const sameGeometry = (a, b) => JSON.stringify(a?.geometry) === JSON.stringify(b?.geometry);
// The distinct corners of a ring (the closing repeat left out), as text to compare as sets
const cornersOf = (ring) => {
  const open = ring.length > 1 && same(ring[0], ring[ring.length - 1]) ? ring.slice(0, -1) : ring;
  return open.map((p) => `${p[0]},${p[1]}`).sort();
};
const sameCorners = (ring, expected) => JSON.stringify(cornersOf(ring)) === JSON.stringify(cornersOf(expected));

// The other features of a layer must come through untouched
const othersKept = (features, expectedText, except) => {
  const expected = JSON.parse(expectedText).features;
  if (features.length !== expected.length) return `The layer should still have ${expected.length} features. It has ${features.length}.`;
  for (const want of expected) {
    if (want.properties.name === except) continue;
    const got = named(features, want.properties.name);
    if (!got) return `${want.properties.name} is missing. Change only ${except}.`;
    if (!sameGeometry(got, want)) return `${want.properties.name} changed shape. Change only ${except}.`;
  }
  return null;
};

const GARDEN_KM2 = areaKm2(garden(GARDEN_RIGHT));
const DOG_KM2 = areaKm2(dogPark(DOG_CLOSED));

const vectorData = {
  slug: 'vector-data-geojson',
  number: 2,
  title: 'Vector data: points, lines, polygons and GeoJSON',
  situation: 'A volunteer sends you the town\'s new bus stops and two new areas as GeoJSON. One stop shows up in Antarctica, one area has a gap in its outline, one is shaped like a bow tie, and the park\'s new pond has its ring wound the wrong way. The map draws most of it anyway, which is how bad data spreads. You fix each one and prove it by its geometry.',
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['GeoJSON', 'geometry types', 'linear rings', 'valid geometry', 'GeoPackage'],
  aws: [],
  overview: 'Read GeoJSON\'s geometry and fix the four mistakes everyone meets.',
  steps: [
    {
      id: 'inside-geojson',
      kind: 'read',
      runtime: 'map',
      title: 'How GeoJSON writes a shape',
      minutes: 7,
      body: `In Tutorial 1 every feature had a **geometry** (where and what shape) and **attributes** (facts). This is how GeoJSON, the text format web maps exchange features in, writes the geometry. Its rules are in a short standard, **RFC 7946** (an RFC is an internet standard, a "Request for Comments").

**Why learn the text at all, if QGIS draws it for you?** Because data comes from people and other programs, and the map draws many broken shapes without a word. Knowing the rules lets you see the problem in the file before a client sees it on their map.

**A position** is the smallest piece: \`[longitude, latitude]\`, in that order, in decimal degrees (WGS 84, the system GPS uses). Six decimal places are about 10 cm, already finer than GPS measures, so more digits only make the file bigger.

Each geometry type nests positions one level deeper than the one before it:

| Type | \`"coordinates"\` holds | Example in this town |
|---|---|---|
| **Point** | one position | \`[-76.4835, 38.9785]\`: Library Stop |
| **LineString** | a list of 2 or more positions | the River Trail |
| **Polygon** | a list of **rings**; each ring a list of positions | Riverside Park |

A **ring** is the outline of an area, and it has three rules:

1. **At least 4 positions**: 3 corners, then the first one again.
2. **Closed**: the last position repeats the first, exactly.
3. **Wound the right way**: the outer ring runs **counterclockwise**; any **holes**, listed after it, run **clockwise**.

There are also **MultiPoint**, **MultiLineString** and **MultiPolygon**: one feature made of several parts, such as an island chain that is one county. The map below shows the town as Tutorial 1 left it, plus a new layer of **bus stops**. Look how far the map had to zoom out to fit every feature: one stop is nowhere near the town. The next step brings it back.`,
      files: files('stops.geojson', { 'stops.geojson': STOPS_SWAPPED, 'places.geojson': PLACES, 'trails.geojson': TRAILS, 'parks.geojson': PARKS }, MAP_STOPS),
      scenario: {},
    },
    {
      id: 'swapped-coordinates',
      kind: 'try',
      runtime: 'map',
      title: 'Bring the bus stop home from Antarctica',
      minutes: 6,
      task: `The map zoomed out to fit every layer (the scale bar reads thousands of kilometres), and one bus stop, **Park Gate Stop**, sits near the South Pole. The whole town is the other dot. Its position was typed latitude first, the way people say coordinates out loud ("38.97 north, 76.49 west"). Read as GeoJSON, longitude first, that is about 39 °E, 76.5 °S: valid numbers, the wrong place on Earth.

In \`stops.geojson\`, swap Park Gate Stop's two numbers so longitude comes first, then press **Show on the map**. The map should zoom back to the town.`,
      hint: 'Longitudes in Sample Town are about -76.5 (west of Greenwich is negative), latitudes about 38.98. Park Gate Stop should read `[-76.4975, 38.9755]`.',
      files: files('stops.geojson', { 'stops.geojson': STOPS_SWAPPED, 'places.geojson': PLACES, 'trails.geojson': TRAILS, 'parks.geojson': PARKS }, MAP_STOPS),
      solution: { 'stops.geojson': STOPS },
      scenario: {},
      check: ({ data, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const stops = featuresIn(data, 'stops.geojson');
        if (!stops) return 'stops.geojson should still be a FeatureCollection with its "features" list.';
        const gate = named(stops, 'Park Gate Stop');
        if (!gate) return 'Park Gate Stop is missing. Keep its "name" and change only its coordinates.';
        const shape = shapeProblems(gate, 'Park Gate Stop');
        if (shape.length) return shape[0];
        if (gate.geometry.type !== 'Point') return 'Park Gate Stop should still be a Point.';
        if (!insideBox(gate, TOWN)) {
          const [x, y] = gate.geometry.coordinates;
          if (Math.abs(x - GATE_STOP[1]) < 0.01 && Math.abs(y - GATE_STOP[0]) < 0.01) return 'Park Gate Stop is still at latitude -76.5, near the South Pole. Put -76.4975 (the longitude) first.';
          return 'Park Gate Stop isn\'t in Sample Town yet. Its position should be about [-76.4975, 38.9755], longitude first.';
        }
        if (!same(gate.geometry.coordinates, GATE_STOP)) return 'Park Gate Stop is in town, but not where it was surveyed. Swap the two original numbers rather than typing new ones: [-76.4975, 38.9755].';
        return othersKept(stops, STOPS, 'Park Gate Stop') || true;
      },
      success: 'Back in town. Nothing in the file was "invalid": -76.49 is a perfectly good latitude. Only a check on *where* a feature should be catches a swap, which is why the checks in this course, and the ones you should write at work, test place as well as format.',
    },
    {
      id: 'close-the-ring',
      kind: 'try',
      runtime: 'map',
      title: 'Close the Dog Park\'s outline',
      minutes: 6,
      task: `A new **Areas** layer has the **Dog Park**. It looks fine on the map, because the map closes an open outline for you. The file doesn't: its ring lists four corners and stops, so it breaks rule 2 (and, with no repeat, rule 1 as well). Tools that read files strictly refuse a ring like that, and nobody notices until they do.

In \`areas.geojson\`, close the Dog Park's ring: add its first position again at the end. Keep the four corners where they are.`,
      hint: 'The ring starts with `[-76.482, 38.976]`. Add a comma after the last position, then `[-76.482, 38.976]` before the closing `]`.',
      files: files('areas.geojson', { 'stops.geojson': STOPS, 'places.geojson': PLACES, 'trails.geojson': TRAILS, 'areas.geojson': AREAS_OPEN, 'parks.geojson': PARKS }, MAP_AREAS),
      solution: { 'areas.geojson': AREAS_DOG },
      scenario: {},
      check: ({ data, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const areas = featuresIn(data, 'areas.geojson');
        if (!areas) return 'areas.geojson should still be a FeatureCollection with its "features" list.';
        const dog = named(areas, 'Dog Park');
        if (!dog) return 'The Dog Park is missing. Keep its "name" and change only its ring.';
        if (dog.geometry?.type !== 'Polygon') return 'The Dog Park should still be a Polygon.';
        const shape = shapeProblems(dog, 'The Dog Park');
        if (shape.length) return shape[0];
        const rings = dog.geometry.coordinates;
        if (rings.length !== 1) return 'The Dog Park has one outline and no holes: its "coordinates" should hold exactly one ring.';
        if (!sameCorners(rings[0], DOG_CLOSED)) return 'The ring is closed, but its corners moved. Keep the four corners as they were and only repeat the first at the end.';
        if (Math.abs(areaKm2(dog) - DOG_KM2) > DOG_KM2 * 0.01) return 'The corners are all there but in another order, which changes the shape. Keep their order and only add the first one at the end.';
        return othersKept(areas, AREAS_DOG, 'Dog Park') || true;
      },
      success: `Closed. The map looked the same before and after: the preview, like most web maps, quietly closes an open ring when it draws it. The file was still broken, and the next program to read it may not be so forgiving. The Dog Park measures about ${(DOG_KM2 * 100).toFixed(1)} hectares.`,
    },
    {
      id: 'untie-the-bow-tie',
      kind: 'try',
      runtime: 'map',
      title: 'Untie the Community Garden',
      minutes: 7,
      task: `The **Community Garden** is a rectangle on paper, but on the map it is a **bow tie**: two triangles touching at a point. Two of its corners are listed in the wrong order, so the outline crosses itself. A ring that crosses itself is **invalid** in GIS: its area can't be measured reliably, and tools such as QGIS's *Check validity* flag it.

In \`areas.geojson\`, reorder the garden's positions so the outline goes around the edge without crossing: south-west, south-east, north-east, north-west, then south-west again. Move positions, don't type new numbers.`,
      hint: 'Swap the third and fourth positions: `[-76.4875, 38.984]` and `[-76.485, 38.984]`. The first and last stay `[-76.4875, 38.9825]`.',
      files: files('areas.geojson', { 'stops.geojson': STOPS, 'places.geojson': PLACES, 'trails.geojson': TRAILS, 'areas.geojson': AREAS_BOWTIE, 'parks.geojson': PARKS }, MAP_AREAS),
      solution: { 'areas.geojson': AREAS },
      scenario: {},
      check: ({ data, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const areas = featuresIn(data, 'areas.geojson');
        if (!areas) return 'areas.geojson should still be a FeatureCollection with its "features" list.';
        const plot = named(areas, 'Community Garden');
        if (!plot) return 'The Community Garden is missing. Keep its "name" and change only the order of its positions.';
        if (plot.geometry?.type !== 'Polygon') return 'The Community Garden should still be a Polygon.';
        const shape = shapeProblems(plot, 'The Community Garden');
        if (shape.length) return shape[0];
        const rings = plot.geometry.coordinates;
        if (rings.length !== 1) return 'The garden has one outline and no holes: its "coordinates" should hold exactly one ring.';
        if (!sameCorners(rings[0], GARDEN_RIGHT)) return 'The garden\'s corners changed. Keep the same four corners and only change their order.';
        if (rings[0].length !== 5) return 'List each of the four corners once, then the first one again: five positions in all.';
        if (Math.abs(areaKm2(plot) - GARDEN_KM2) > GARDEN_KM2 * 0.01) return 'The outline no longer crosses itself, but its area isn\'t the rectangle\'s yet. Go around the edge: SW, SE, NE, NW, SW.';
        return othersKept(areas, AREAS, 'Community Garden') || true;
      },
      success: `A rectangle again, about ${(GARDEN_KM2 * 10000).toFixed(0)} m². Notice that you used the same four corners: only their order was wrong. That is why automatic repair can't always help. QGIS's *Fix geometries* keeps every corner and makes the bow tie valid as two triangles, because it can't know you meant a rectangle. You'll see that in the Build it step.`,
    },
    {
      id: 'wind-the-hole',
      kind: 'try',
      runtime: 'map',
      title: 'Wind the Duck Pond the right way',
      minutes: 7,
      task: `Riverside Park now has a hole, the **Duck Pond**: in \`parks.geojson\` the park's \`"coordinates"\` hold two rings, the park's outline first and the pond second. The map shows the hole correctly. The file still breaks rule 3: the pond's ring runs **counterclockwise**, and GeoJSON wants holes **clockwise** (the outer ring stays counterclockwise).

Why bother, if the map looks right? The standard asks for it so that a program can tell a hole from an island by its direction alone, and some programs do: there, a ring wound the wrong way can come out inside out. The standard also asks readers not to reject such files, so nothing warns you. A check like this one is how you find out.

Reverse the order of the pond's positions. It must still start and end on the same position.`,
      hint: 'Write the pond\'s five positions from last to first. Leave the park\'s own ring (the first one) as it is.',
      files: files('parks.geojson', { 'stops.geojson': STOPS, 'places.geojson': PLACES, 'trails.geojson': TRAILS, 'areas.geojson': AREAS, 'parks.geojson': PARKS_POND_WRONG }, MAP_AREAS),
      solution: { 'parks.geojson': PARKS_POND_RIGHT },
      scenario: {},
      check: ({ data, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const parks = featuresIn(data, 'parks.geojson');
        if (!parks) return 'parks.geojson should still be a FeatureCollection with its "features" list.';
        const park = named(parks, 'Riverside Park');
        if (!park) return 'Riverside Park is missing. Keep its "name" and change only the pond\'s ring.';
        if (park.geometry?.type !== 'Polygon') return 'Riverside Park should still be one Polygon, with the pond as its second ring.';
        const shape = shapeProblems(park, 'Riverside Park');
        if (shape.length) return shape[0];
        const rings = park.geometry.coordinates;
        if (rings.length !== 2) return `Riverside Park should have two rings, its outline and then the pond. It has ${rings.length}.`;
        if (JSON.stringify(rings[0]) !== JSON.stringify(RIVERSIDE)) return 'The park\'s outline, the first ring, changed. Put it back and reverse only the second ring, the pond.';
        if (!sameCorners(rings[1], POND_RIGHT)) return 'The pond\'s corners changed. Keep the same positions and only reverse their order.';
        if (!turf.booleanValid(park)) return 'The pond has to lie inside the park, as a hole in it.';
        const winding = windingProblems(park, 'Riverside Park');
        if (winding.length) return `${winding[0]} Write its positions from last to first.`;
        return othersKept(parks, PARKS_POND_RIGHT, 'Riverside Park') || true;
      },
      success: 'Outer ring counterclockwise, hole clockwise: the file now follows RFC 7946 to the letter. Watch out at work: QGIS\'s *Force right-hand-rule* tool winds the other way (outer clockwise), which is the convention of other formats. To get GeoJSON\'s order from QGIS, export with the **RFC7946** option instead, as the Build it step shows.',
    },
    {
      id: 'check-yourself',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        { q: 'A point from a spreadsheet lands in Antarctica instead of Maryland. What is the most likely cause?', options: ['The file uses metres', 'Latitude and longitude were written in the wrong order', 'The ring is not closed', 'The layer is drawn under another one'], answer: 1, explain: 'GeoJSON writes longitude first. Maryland\'s [-76.49, 38.98] written the other way round, [38.98, -76.49], is read as latitude -76.49: near the South Pole.' },
        { q: 'What is the smallest number of positions a valid polygon ring can have in GeoJSON?', options: ['3', '4', '5', 'Any number, if it is closed'], answer: 1, explain: 'RFC 7946: "A linear ring is a closed LineString with four or more positions": three corners and the first one again.' },
        { q: 'Which way do GeoJSON\'s rings run?', options: ['Outer clockwise, holes counterclockwise', 'Outer counterclockwise, holes clockwise', 'Any direction, as long as they are closed', 'All rings clockwise'], answer: 1, explain: 'RFC 7946 3.1.6: exterior rings counterclockwise, holes clockwise. It also says readers should not reject the other order, so a check has to look for it.' },
        { q: 'You run QGIS\'s Fix geometries on a bow-tie polygon. What do you get?', options: ['The rectangle you meant', 'A valid shape that keeps every corner: two triangles, as a multi-geometry', 'The feature is deleted', 'An error, because it cannot be fixed'], answer: 1, explain: 'The manual: it creates "a valid representation ... without losing any of the input vertices" and "Always outputs multi-geometry layer". It can\'t guess your intent, so you check its result.' },
        { q: 'What is a GeoPackage?', options: ['A zipped folder of GeoJSON files', 'An OGC standard: one SQLite database file that can hold many vector layers, rasters and plain tables', 'QGIS\'s project file', 'A web service for maps'], answer: 1, explain: 'geopackage.org: conventions for storing vector features, raster tiles and attributes "within an SQLite database". QGIS\'s project file is the .qgz.' },
        { q: 'A layer in QGIS has every point swapped (latitude first). Which Processing tool fixes it in one go?', options: ['Fix geometries', 'Swap X and Y coordinates', 'Force right-hand-rule', 'Check validity'], answer: 1, explain: 'Swap X and Y coordinates exists "to repair geometries which have accidentally had their latitude and longitude values reversed". The swapped points are valid, so Check validity would not even flag them.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'gis2-position', front: 'A GeoJSON position', back: '[longitude, latitude], in that order, in decimal degrees on WGS 84. An optional third number is height in metres.', tags: ['GeoJSON'], difficulty: 'easy' },
        { id: 'gis2-nesting', front: 'Point, LineString, Polygon: what "coordinates" holds', back: 'Point: one position. LineString: a list of 2 or more positions. Polygon: a list of rings, each a list of positions.', tags: ['GeoJSON', 'geometry'], difficulty: 'medium' },
        { id: 'gis2-ring', front: 'The rules of a polygon ring in GeoJSON', back: 'At least 4 positions; closed (the last repeats the first exactly); outer ring counterclockwise, holes clockwise.', tags: ['GeoJSON', 'geometry'], difficulty: 'medium' },
        { id: 'gis2-holes', front: 'Where does a hole go in a GeoJSON Polygon?', back: 'After the outer ring, in the same "coordinates" list: the first ring is the outline, every later ring is a hole.', tags: ['GeoJSON'], difficulty: 'medium' },
        { id: 'gis2-multi', front: 'When do you use MultiPolygon?', back: 'When one feature has several separate parts, such as a county made of islands. Same for MultiPoint and MultiLineString.', tags: ['geometry'], difficulty: 'easy' },
        { id: 'gis2-invalid', front: 'Invalid geometry: two common causes', back: 'A ring that crosses itself (a bow tie), and a ring that isn\'t closed. QGIS: Vector ► Geometry Tools ► Check validity finds them.', tags: ['QGIS', 'geometry'], difficulty: 'medium' },
        { id: 'gis2-fix', front: 'QGIS Fix geometries on a bow tie', back: 'Two triangles (multi-geometry): it keeps every vertex. It can\'t know you meant a rectangle, so look at the result.', tags: ['QGIS'], difficulty: 'hard' },
        { id: 'gis2-rhr', front: 'QGIS "Force right-hand-rule" vs GeoJSON', back: 'Opposite directions: QGIS\'s tool makes the outer ring clockwise; GeoJSON wants it counterclockwise. For GeoJSON, export with the RFC7946 layer option.', tags: ['QGIS', 'GeoJSON'], difficulty: 'hard' },
        { id: 'gis2-gpkg', front: 'GeoPackage (.gpkg)', back: 'An OGC standard: one SQLite file holding many layers (vector, raster tiles, tables). Good for working data; GeoJSON is good for exchange.', tags: ['formats'], difficulty: 'easy' },
        { id: 'gis2-precision', front: 'How many decimal places of a degree do you need?', back: 'Six is about 10 cm (RFC 7946), more than a phone\'s GPS can tell. More only makes the file bigger.', tags: ['GeoJSON'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: check, fix and package the data in QGIS',
      minutes: 35,
      body: `In QGIS the same problems are found and fixed by tools, so you can do it for a thousand features, not four. This step follows **QGIS 3.44 LTR**, as in Tutorial 1.

**1. Get the data.** Download the two files below into a new folder, for example \`gis-course/tutorial-2\`. They come straight from the volunteer: **every** bus stop was typed latitude first this time, and the garden is still a bow tie.

**2. Add both layers.** **Layer ► Add Layer ► Add Vector Layer…** (\`Ctrl\`+\`Shift\`+\`V\`), or drag them in from the **Browser** panel. Right-click *stops* ► **Zoom to Layer**: the stops are near the South Pole.

**3. Swap every stop at once.** Open the **Processing Toolbox** (**Processing ► Toolbox**, \`Ctrl\`+\`Alt\`+\`T\`), search for **Swap X and Y coordinates**, choose *stops* as the input and **Run**. A new temporary layer, *Swapped*, appears in town. Zoom to it.

**4. Check validity.** **Vector ► Geometry Tools ► Check validity**, input *areas*, **Run**. You get up to three new layers: *Valid output* (the Dog Park), *Invalid output* (the garden, with an \`_errors\` field) and *Error output*, a point exactly where the outline crosses itself, with a \`message\` field saying why. Open the error layer's attribute table (\`F6\`) and read it.

**5. Let QGIS fix it, then look.** In the Processing Toolbox run **Fix geometries** on *areas*. Select the garden in the result with **Identify Features**: it is valid now, but it is **two triangles**, not a rectangle. The tool keeps every vertex and can't know what you meant. For this one feature, the right fix is the one you made by hand: edit the order of the corners. Keep the *Fixed geometries* result anyway, to compare.

**6. Package it as a GeoPackage.** A **GeoPackage** (\`.gpkg\`) is one file that holds many layers, like a small database (it *is* an SQLite database). Right-click *Swapped* ► **Export ► Save Features As…**: Format **GeoPackage**, File name \`sample-town.gpkg\`, Layer name \`stops\`, **OK**. Do the same for *Fixed geometries* into the **same** file, Layer name \`areas\`. QGIS asks before it changes an existing file: choose to **add a new layer** to it, never to overwrite the file.

**7. Open the GeoPackage.** In the **Browser** panel, find \`sample-town.gpkg\` and expand it: both layers are inside one file. Drag them onto the map.

**8. Export GeoJSON the standard way.** Right-click the GeoPackage's *areas* ► **Export ► Save Features As…**, Format **GeoJSON**. Under **Layer Options**, set **RFC7946** to **YES**. With it, GDAL (the library QGIS writes files with) winds the rings the GeoJSON way and writes WGS 84 coordinates. Without it, the default follows the older 2008 GeoJSON, which had no rule on winding.

**GeoJSON or GeoPackage?** GeoJSON is plain text: easy to read, to put in a web page and to compare in Git, but one layer per file and slow when it grows large. A GeoPackage holds many layers and rasters in one file and reads fast, but you can't read it in a text editor. The GeoPackage site's own advice: for simple exchange and display, GeoJSON may be more appropriate. A common habit: GeoPackage while you work, GeoJSON to hand data to a web map.

**9. Save the project** (**Project ► Save As…**) next to the data.`,
      downloads: [
        { filename: 'stops.geojson', label: 'stops.geojson (all swapped)', content: () => collection(JSON.parse(STOPS).features.map((f) => ({ ...f, geometry: { ...f.geometry, coordinates: [f.geometry.coordinates[1], f.geometry.coordinates[0]] } }))) },
        { filename: 'areas.geojson', label: 'areas.geojson (garden still a bow tie)', content: () => AREAS_BOWTIE },
      ],
      checklist: [
        'Swap X and Y coordinates brought every stop back to Sample Town',
        'Check validity found the garden, and its error point marks where the outline crosses',
        'Fix geometries made the garden valid, as two triangles',
        'sample-town.gpkg holds two layers, stops and areas',
        'A GeoJSON export with RFC7946 set to YES',
        'The project is saved next to the data',
      ],
    },
  ],
};

export default vectorData;
