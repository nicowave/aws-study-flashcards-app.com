// Tutorial 3: where on Earth. Datums, coordinate reference systems (CRS) and
// projections: why degrees aren't metres, why the web's map makes the north look big,
// and how to tell a GIS which system a file's numbers are in. Map steps judged by
// geometry (engine/map/geometry.js) and by where a layer lands once its "crs" is
// applied (engine/map/projection.js), an answer step for the numbers, then QGIS.
//
// Facts read on 2026-12-09:
// - QGIS 3.44 manual (QGIS-Documentation, branch release_3.44, read from its source):
//   Working with Projections: "Every project in QGIS also has an associated Coordinate
//   Reference System"; QGIS reprojects layers "on the fly" into the project CRS; new
//   projects start in EPSG:4326 by default; the project CRS is set in Project ►
//   Properties… ► CRS and shown at the lower right of the status bar; a layer without a
//   known CRS can be left unknown, prompted for, or given the project's or a default CRS,
//   and "a wrong choice will place your layer in the wrong position on the Earth's
//   surface". Processing ► Vector general: "Assign projection" assigns a CRS without
//   reprojecting ("can be used to repair layers which have been assigned an incorrect
//   projection"); "Reproject layer" makes a copy in another CRS; "Find projection" makes
//   a shortlist of candidate CRSs for a layer with an unknown projection, from a target
//   area. Map view, Measuring: "Unlike most other GIS, the default measurement metric
//   is ellipsoidal", using the ellipsoid in Project ► Properties… ► General; the Measure
//   Line and Measure Area tools can show Cartesian or Ellipsoidal; Vector ► Geometry
//   Tools ► Add Geometry Attributes… is planimetric unless you choose ellipsoidal.
// - EPSG codes and definitions: npm's epsg-index 2.0.0 (the EPSG dataset): 4326 WGS 84
//   (degrees); 3857 WGS 84 / Pseudo-Mercator (metres, 85.06°S to 85.06°N); 32618
//   WGS 84 / UTM zone 18N (78°W to 72°W); 26985 NAD83 / Maryland (metres); 2248 NAD83 /
//   Maryland (ftUS); 5070 NAD83 / Conus Albers (an equal-area projection).
// - Numbers in the text are computed with the same tools as the checks (Turf on a
//   sphere of radius 6 371 008.8 m, proj4 with the definitions above), rounded;
//   03-where-on-earth.test.js recomputes each one.
// Re-read them when editing this tutorial: QGIS 4 changes menus, and the LTR moves on.
//
// The data continues "Sample Town" (made up, real coordinates near the Chesapeake Bay).
import { shapeProblems, areaKm2, turf } from '../../../engine/map/geometry';
import { project, WGS84 } from '../../../engine/map/projection';

const ATTRIBUTION = 'Made-up sample data for this course';
const TOWN = [-76.51, 38.97, -76.47, 38.99];

const feature = (properties, geometry) => ({ type: 'Feature', properties, geometry });
const collection = (features) => `${JSON.stringify({ type: 'FeatureCollection', features }, null, 2)}\n`;
const close = (ring) => [...ring, ring[0]];
const metres = (a, b) => turf.distance(a, b, { units: 'meters' });
const round = (n, places) => Number(n.toFixed(places));

// The town as Tutorial 2 left it (the layers this tutorial shows)
const RIVERSIDE = close([[-76.497, 38.976], [-76.488, 38.976], [-76.488, 38.982], [-76.497, 38.982]]);
const POND = close([[-76.4945, 38.98], [-76.4945, 38.9812], [-76.4915, 38.9812], [-76.4915, 38.98]]);
const HILL = close([[-76.481, 38.984], [-76.476, 38.984], [-76.476, 38.988], [-76.481, 38.988]]);
const PARKS = collection([
  feature({ name: 'Riverside Park', opened: 1987, dogs_allowed: true }, { type: 'Polygon', coordinates: [RIVERSIDE, POND] }),
  feature({ name: 'Hill Park', opened: 2011, dogs_allowed: false }, { type: 'Polygon', coordinates: [HILL] }),
]);
const PLACES = collection([
  feature({ name: 'Visitor Center', type: 'visitor_center', open_daily: true }, { type: 'Point', coordinates: [-76.495, 38.978] }),
  feature({ name: 'Fountain', type: 'fountain', open_daily: true }, { type: 'Point', coordinates: [-76.49, 38.98] }),
  feature({ name: 'Town Library', type: 'library', open_daily: false }, { type: 'Point', coordinates: [-76.484, 38.979] }),
]);
const TRAILS = collection([
  feature({ name: 'River Trail', surface: 'gravel' }, { type: 'LineString', coordinates: [[-76.502, 38.974], [-76.492, 38.979], [-76.484, 38.981], [-76.478, 38.986]] }),
]);

// --- The playing field: 100 m by 100 m, from a fixed south-west corner --------------
const FIELD_SW = [-76.48, 38.974];
// The size of one degree here, on the checks' sphere
const DEG_LAT_M = metres(FIELD_SW, [FIELD_SW[0], FIELD_SW[1] + 1]);
const DEG_LON_M = metres(FIELD_SW, [FIELD_SW[0] + 1, FIELD_SW[1]]);
const D_LAT = round(100 / DEG_LAT_M, 6);
const D_LON = round(100 / DEG_LON_M, 6);
const fieldRing = (dLon, dLat) => {
  const [x, y] = FIELD_SW;
  return close([[x, y], [round(x + dLon, 6), y], [round(x + dLon, 6), round(y + dLat, 6)], [x, round(y + dLat, 6)]]);
};
const field = (ring) => feature({ name: 'Sports Field', surface: 'grass', size: '100 m x 100 m' }, { type: 'Polygon', coordinates: [ring] });
// The volunteer used 0.0009 degrees both ways: right north-south, too narrow east-west
const FIELDS_WRONG = collection([field(fieldRing(0.0009, 0.0009))]);
const FIELDS_RIGHT = collection([field(fieldRing(D_LON, D_LAT))]);
const WRONG_WIDTH = Math.round(0.0009 * DEG_LON_M);

// --- Web Mercator: three squares the same size on the ground --------------------------
const SQUARE_HALF_KM = 250;
const groundSquare = (lon, lat, name) => {
  const north = turf.destination([lon, lat], SQUARE_HALF_KM, 0, { units: 'kilometers' }).geometry.coordinates[1];
  const south = turf.destination([lon, lat], SQUARE_HALF_KM, 180, { units: 'kilometers' }).geometry.coordinates[1];
  const halfLon = (SQUARE_HALF_KM * 1000) / metres([lon, lat], [lon + 1, lat]);
  const ring = close([[round(lon - halfLon, 4), round(south, 4)], [round(lon + halfLon, 4), round(south, 4)], [round(lon + halfLon, 4), round(north, 4)], [round(lon - halfLon, 4), round(north, 4)]]);
  const f = feature({ name, centre_latitude: lat }, { type: 'Polygon', coordinates: [ring] });
  f.properties.area_km2 = Math.round(areaKm2(f) / 1000) * 1000;
  return f;
};
const SQUARES = collection([
  groundSquare(-76, 0, 'Square at the equator'),
  groundSquare(-76, 40, 'Square at 40° N'),
  groundSquare(-76, 65, 'Square at 65° N'),
]);
const MAP_SQUARES = `${JSON.stringify({ title: 'Three squares, each 500 km by 500 km on the ground', layers: [{ file: 'squares.geojson', name: 'Equal squares', color: '#b45309', attribution: ATTRIBUTION }] }, null, 2)}\n`;

// Riverside Park's area, true and as measured in Web Mercator's "metres"
const shoelace = (ring) => Math.abs(ring.slice(0, -1).reduce((s, p, i) => s + p[0] * ring[i + 1][1] - ring[i + 1][0] * p[1], 0)) / 2;
const RIVERSIDE_KM2 = round(areaKm2(feature({}, { type: 'Polygon', coordinates: [RIVERSIDE] })), 2);
const RIVERSIDE_3857_KM2 = round(shoelace(RIVERSIDE.map((p) => project(p, WGS84, 'EPSG:3857'))) / 1e6, 2);
const DOG_PARK_WIDTH_M = Math.round(metres([-76.482, 38.976], [-76.479, 38.976]));

// --- The surveyor's file: NAD83 / Maryland, metres -----------------------------------
const MARKS = [
  ['SM-1', 'Riverside Park gate', [-76.4972, 38.9758]],
  ['SM-2', 'Library steps', [-76.4841, 38.9789]],
  ['SM-3', 'Hill Park corner', [-76.4811, 38.9839]],
];
const SURVEY_CRS = 'EPSG:26985';
const MARKS_MD = MARKS.map(([id, at, lonLat]) => [id, at, project(lonLat, WGS84, SURVEY_CRS).map((n) => round(n, 2))]);
const SURVEY = collection(MARKS_MD.map(([id, at, xy]) => feature({ mark: id, description: at }, { type: 'Point', coordinates: xy })));
const surveyLayer = (crs) => ({ file: 'survey.geojson', name: 'Survey marks', color: '#0f766e', ...(crs ? { crs } : {}) });
const townLayers = [
  { file: 'places.geojson', name: 'Places', color: '#c2410c' },
  { file: 'trails.geojson', name: 'Trails', color: '#7c3aed' },
  { file: 'parks.geojson', name: 'Parks', color: '#2e7d32', attribution: ATTRIBUTION },
];
const surveyMap = (crs) => `${JSON.stringify({ title: 'Sample Town', layers: [surveyLayer(crs), ...townLayers] }, null, 2)}\n`;
const MAP_SURVEY_NONE = surveyMap(null);
const MAP_SURVEY_RIGHT = surveyMap(SURVEY_CRS);

const townDoc = (first) => `${JSON.stringify({ title: 'Sample Town', layers: [first, ...townLayers] }, null, 2)}\n`;
const MAP_TOWN = `${JSON.stringify({ title: 'Sample Town', layers: townLayers }, null, 2)}\n`;
const MAP_FIELDS = townDoc({ file: 'fields.geojson', name: 'Sports fields', color: '#1d4ed8' });

const unreadable = ({ errors, problems }) => {
  if (errors.length) {
    const e = errors[0];
    return `${e.file} can't be read${e.line ? ` (line ${e.line})` : ''}: ${e.message}`;
  }
  if (problems.length) return problems[0];
  return null;
};

const where = ([lon, lat]) => {
  if (lat < -60) return 'near Antarctica';
  if (Math.abs(lat) < 5 && lon > -20 && lon < 15) return 'in the Gulf of Guinea, off West Africa';
  if (Math.abs(lat) < 5 && lon < -70 && lon > -82) return 'near the equator, off Colombia and Ecuador';
  return `about ${Math.round(metres([lon, lat], [-76.49, 38.98]) / 1000)} km from Sample Town`;
};

const whereOnEarth = {
  slug: 'where-on-earth',
  number: 3,
  title: 'Where on Earth: datums, coordinate systems and projections',
  situation: 'A volunteer draws a sports field "100 metres square" and it comes out 78 metres wide. A colleague measures a park on the web map and gets an area two thirds too big. A surveyor sends points that land in the Pacific. All three are the same problem: numbers without the system they belong to.',
  level: 'Beginner',
  hours: 1,
  free: false,
  skills: ['coordinate reference systems', 'EPSG codes', 'projections', 'measuring', 'assign vs reproject'],
  aws: [],
  overview: 'Why a degree isn\'t a distance, why web maps make the north look big, and how to give data its CRS.',
  steps: [
    {
      id: 'numbers-need-a-system',
      kind: 'read',
      runtime: 'map',
      title: 'Coordinates are numbers in a system',
      minutes: 7,
      body: `Every coordinate is two numbers, and two numbers mean nothing until you know the **system** they belong to. A GIS calls it a **coordinate reference system**, or **CRS**. It answers three questions:

| Question | Part of the CRS | Example |
|---|---|---|
| What shape is the Earth, and where is the model pinned? | **Datum** (with its **ellipsoid**, a slightly squashed sphere) | WGS 84, the datum GPS uses; NAD83, used across North America |
| Are the numbers angles or distances? | **Geographic** (degrees) or **projected** (metres or feet on a flat map) | Longitude and latitude are angles |
| If flat, how was the curved Earth flattened? | **Projection** | Mercator, UTM, Lambert conformal conic |

Each CRS has a code in the **EPSG** registry (a public list of coordinate systems, named after the group that started it). You'll see these all the time:

| Code | Name | Units | Good for |
|---|---|---|---|
| **EPSG:4326** | WGS 84 | degrees | Storing and exchanging: GeoJSON always uses it |
| **EPSG:3857** | WGS 84 / Pseudo-Mercator ("Web Mercator") | metres | Drawing web maps, never measuring |
| **EPSG:32618** | WGS 84 / UTM zone 18N | metres | Measuring in a 6° strip from 78° W to 72° W |
| **EPSG:26985** | NAD83 / Maryland | metres | Measuring in Maryland, as its surveyors do |

**Why can't you measure in degrees?** A degree of latitude (north-south) is about the same size everywhere: about **${(DEG_LAT_M / 1000).toFixed(0)} km**. A degree of longitude (east-west) shrinks as the meridians come together toward the poles: **${(DEG_LON_M / 1000).toFixed(0)} km** in Sample Town, and nothing at the North Pole. So "0.001 degrees" is a different distance depending on direction and place.

> **Analogy:** a coordinate without its CRS is like a price without its currency. "100" could be dollars or yen; "38.98" could be degrees or kilometres.

The map below is Sample Town. Leaflet, like nearly every web map, draws it in Web Mercator, so the scale bar is only true near the map's middle latitude. Keep that in mind: the next steps measure the town and find out why.`,
      files: [
        { path: 'map.json', starter: MAP_TOWN },
        { path: 'places.geojson', starter: PLACES },
        { path: 'trails.geojson', starter: TRAILS },
        { path: 'parks.geojson', starter: PARKS },
      ],
      scenario: {},
    },
    {
      id: 'one-hectare-field',
      kind: 'try',
      runtime: 'map',
      title: 'Draw a field that is really 100 m by 100 m',
      minutes: 8,
      task: `A volunteer added a **Sports Field** in \`fields.geojson\`, meant to be 100 m by 100 m (one hectare). They used **0.0009°** for both sides, because 100 m is about 0.0009° of latitude. North-south that's right. East-west it isn't: a degree of longitude here is only **${(DEG_LON_M / 1000).toFixed(1)} km**, so the field came out about **${WRONG_WIDTH} m** wide.

Fix the field so each side is 100 m on the ground. Keep its south-west corner at \`[-76.48, 38.974]\`, and change only the longitudes of its two eastern corners.

The sum: 100 m ÷ ${Math.round(DEG_LON_M).toLocaleString('en-US')} m per degree = how many degrees? Six decimal places is plenty (about 10 cm).`,
      hint: `100 / ${Math.round(DEG_LON_M)} ≈ ${D_LON.toFixed(6)}. The eastern corners' longitude is -76.48 + ${D_LON.toFixed(6)} = ${(FIELD_SW[0] + D_LON).toFixed(6)}. Leave the latitudes as they are.`,
      files: [
        { path: 'fields.geojson', starter: FIELDS_WRONG },
        { path: 'map.json', starter: MAP_FIELDS },
        { path: 'places.geojson', starter: PLACES },
        { path: 'trails.geojson', starter: TRAILS },
        { path: 'parks.geojson', starter: PARKS },
      ],
      solution: { 'fields.geojson': FIELDS_RIGHT },
      scenario: {},
      check: ({ data, errors, problems }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const fs = data['fields.geojson']?.features;
        if (!Array.isArray(fs)) return 'fields.geojson should still be a FeatureCollection with its "features" list.';
        const f = fs.find((x) => x?.properties?.name === 'Sports Field');
        if (!f) return 'The Sports Field is missing. Keep its "name" and change only its corners.';
        if (f.geometry?.type !== 'Polygon') return 'The Sports Field should still be a Polygon.';
        const shape = shapeProblems(f, 'The Sports Field');
        if (shape.length) return shape[0];
        const ring = f.geometry.coordinates[0];
        if (f.geometry.coordinates.length !== 1 || ring.length !== 5) return 'Keep the field a simple rectangle: four corners and the first again, five positions in one ring.';
        if (!ring.some((p) => metres(p, FIELD_SW) < 1)) return 'The south-west corner moved. Keep it at [-76.48, 38.974].';
        const xs = ring.map((p) => p[0]);
        const ys = ring.map((p) => p[1]);
        const [w, s, e, n] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        const width = metres([w, s], [e, s]);
        const height = metres([w, s], [w, n]);
        if (Math.abs(height - 100) > 3) return `North-south the field is now ${Math.round(height)} m. That side was right: keep the latitudes as they were.`;
        if (Math.abs(width - 100) > 3) {
          if (Math.abs(width - WRONG_WIDTH) < 3) return `East-west the field is still about ${WRONG_WIDTH} m. A degree of longitude is shorter than a degree of latitude here, so 100 m takes more than 0.0009° east-west.`;
          return `East-west the field is ${Math.round(width)} m. Aim for 100 m: 100 ÷ ${Math.round(DEG_LON_M)} degrees.`;
        }
        const ha = areaKm2(f) * 100;
        if (Math.abs(ha - 1) > 0.06) return `The sides are right but the area is ${ha.toFixed(2)} ha. Make sure the four corners form a rectangle.`;
        return true;
      },
      success: `One hectare: 100 m each way, though east-west takes **${D_LON.toFixed(6)}°** and north-south **${D_LAT.toFixed(6)}°**. That's why a GIS measures on the ellipsoid, or in a projected CRS in metres, never in raw degrees.`,
    },
    {
      id: 'web-mercator-stretch',
      kind: 'read',
      runtime: 'map',
      title: 'Why the web map makes the north look big',
      minutes: 6,
      body: `The three squares on this map are **the same size on the ground**: each is 500 km by 500 km, about ${(SQUARE_HALF_KM * SQUARE_HALF_KM * 4).toLocaleString('en-US')} km² (select one to see its area). On the map, the further north, the bigger they look.

That's the **Web Mercator** projection (**EPSG:3857**), which nearly every web map uses, this one included. It keeps shapes right in a small area, so streets cross at true right angles, which is why web maps chose it. The price is size: at latitude *φ*, it draws distances **1 ÷ cos *φ*** times too long:

| Latitude | Distances drawn | Areas drawn |
|---|---|---|
| 0° (equator) | × 1 | × 1 |
| 39° (Sample Town) | × 1.29 | × 1.66 |
| 60° | × 2 | × 4 |

So a park measured in EPSG:3857's "metres" in Sample Town comes out about two thirds too big. The fix isn't a better web map. Draw in Web Mercator if you like, but **measure** on the ellipsoid or in a projected CRS made for the place (UTM, or a State Plane zone).

For comparing areas across a whole country, use an **equal-area** projection, such as **EPSG:5070** (NAD83 / Conus Albers) for the lower 48 states: it bends shapes a little so that every area stays true.`,
      files: [
        { path: 'map.json', starter: MAP_SQUARES },
        { path: 'squares.geojson', starter: SQUARES },
      ],
      scenario: {},
    },
    {
      id: 'measure-it',
      kind: 'answer',
      title: 'Work out the distortion',
      minutes: 6,
      body: 'Type each answer as a number. Round as the question says.',
      questions: [
        { q: 'At 60° N, Web Mercator draws distances twice as long as at the equator. How many times **larger** does it draw an area there?', answer: 4, explain: 'Areas grow with the square of the stretch: 2 × 2 = 4.' },
        { q: `In EPSG:3857's metres, Riverside Park (without its pond) measures **${RIVERSIDE_3857_KM2} km²**. Its areas are drawn 1.66 times too big at Sample Town's latitude. What is its true area, in km², to two decimals?`, answer: RIVERSIDE_KM2, tolerance: 0.01, unit: 'km²', hint: `Divide by 1.66: ${RIVERSIDE_3857_KM2} ÷ 1.66.`, explain: `${RIVERSIDE_3857_KM2} ÷ 1.66 ≈ ${RIVERSIDE_KM2} km². Measured on the ellipsoid, the park is ${RIVERSIDE_KM2} km².` },
        { q: `The Dog Park is **0.003°** of longitude wide, at a latitude where one degree of longitude is **${Math.round(DEG_LON_M).toLocaleString('en-US')} m**. How wide is it in metres, to the nearest metre?`, answer: DOG_PARK_WIDTH_M, tolerance: 1, unit: 'm', hint: `0.003 × ${Math.round(DEG_LON_M)}.`, explain: `0.003 × ${Math.round(DEG_LON_M)} ≈ ${DOG_PARK_WIDTH_M} m. The same 0.003° north-south would be ${Math.round(0.003 * DEG_LAT_M)} m.` },
        { q: 'UTM splits the world into 60 zones, each 6° of longitude wide, numbered eastward from 180° W. Zone 1 runs from 180° W to 174° W. Which zone holds Sample Town, at 76.49° W?', answer: 18, hint: 'Zone = floor((longitude + 180) ÷ 6) + 1, with west longitudes negative.', explain: '(-76.49 + 180) ÷ 6 = 17.25, so floor 17, plus 1: zone 18 (78° W to 72° W). Its northern half is EPSG:32618.' },
      ],
    },
    {
      id: 'assign-the-crs',
      kind: 'try',
      runtime: 'map',
      title: 'Give the surveyor\'s file its CRS',
      minutes: 8,
      task: `A surveyor sent three survey marks in \`survey.geojson\`, with a note: *"Coordinates are NAD83 / Maryland State Plane, in metres."* Look at the numbers: \`${MARKS_MD[0][2][0]}\`, \`${MARKS_MD[0][2][1]}\`. They aren't degrees, so the map can't draw them (see the notice on the map).

Don't change the numbers: they are right, in their own system. Tell the map which system they are in. In \`map.json\`, give the *Survey marks* layer a \`"crs"\`, the EPSG code for **NAD83 / Maryland (metres)**, written like \`"crs": "EPSG:4326"\`. Then press **Show on the map**: the marks should land on the park gate, the library steps and the Hill Park corner.

Careful: NAD83 / Maryland also exists in **US survey feet** (EPSG:2248). The note says metres.`,
      hint: 'The layer becomes `{ "file": "survey.geojson", "name": "Survey marks", "color": "#0f766e", "crs": "EPSG:26985" }`. Remember the comma before the new `"crs"`.',
      files: [
        { path: 'map.json', starter: MAP_SURVEY_NONE },
        { path: 'survey.geojson', starter: SURVEY },
        { path: 'places.geojson', starter: PLACES },
        { path: 'trails.geojson', starter: TRAILS },
        { path: 'parks.geojson', starter: PARKS },
      ],
      solution: { 'map.json': MAP_SURVEY_RIGHT },
      scenario: {},
      check: ({ data, errors, problems, layers, drawn }) => {
        const cannot = unreadable({ errors, problems });
        if (cannot) return cannot;
        const layer = layers.find((l) => l.file === 'survey.geojson');
        if (!layer) return 'map.json should still list survey.geojson as a layer.';
        const marks = data['survey.geojson']?.features;
        if (!Array.isArray(marks) || marks.length !== MARKS.length) return `survey.geojson should still have its ${MARKS.length} survey marks.`;
        const original = JSON.parse(SURVEY).features;
        for (const want of original) {
          const got = marks.find((m) => m?.properties?.mark === want.properties.mark);
          if (!got) return `${want.properties.mark} is missing from survey.geojson.`;
          if (JSON.stringify(got.geometry) !== JSON.stringify(want.geometry)) return `${want.properties.mark}'s coordinates changed. The surveyor's numbers are right in their own system: put them back and set the layer's "crs" in map.json instead.`;
        }
        if (layer.crs === WGS84) return 'The Survey marks layer has no "crs" yet, so its metres are read as degrees. Add "crs" to it in map.json.';
        const first = drawn['survey.geojson'].features.find((m) => m.properties.mark === 'SM-1').geometry.coordinates;
        if (layer.crs === 'EPSG:2248') return `With EPSG:2248 the marks land ${where(first)}: that code reads the numbers as US survey feet. The note says metres.`;
        if (layer.crs !== SURVEY_CRS) return `With ${layer.crs} the marks land ${where(first)}. The note says NAD83 / Maryland, in metres.`;
        for (const [id, , lonLat] of MARKS) {
          const at = drawn['survey.geojson'].features.find((m) => m.properties.mark === id).geometry.coordinates;
          if (metres(at, lonLat) > 1 || !turf.booleanPointInPolygon(at, turf.bboxPolygon(TOWN))) return `${id} landed ${Math.round(metres(at, lonLat))} m from where it was surveyed.`;
        }
        return true;
      },
      success: 'The marks are home, and their numbers never changed. This is what QGIS calls **assigning** a CRS (*Assign projection*, or *Set Layer CRS*): you tell it what the numbers already mean. **Reprojecting** (*Reproject layer*) is different: it computes new numbers in another CRS. Assign when the CRS is missing or wrong; reproject when you need the data in another system.',
    },
    {
      id: 'check-yourself',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        { q: 'Which CRS do GeoJSON files always use?', options: ['EPSG:3857, Web Mercator', 'EPSG:4326, WGS 84 longitude and latitude', 'The local UTM zone', 'Whatever the file says in a "crs" member'], answer: 1, explain: 'RFC 7946 fixes GeoJSON to WGS 84 longitude and latitude in decimal degrees. The old "crs" member was removed from the standard.' },
        { q: 'You need the area of every park in a Maryland county, in square metres. Which CRS fits best?', options: ['EPSG:4326 (degrees)', 'EPSG:3857 (Web Mercator)', 'EPSG:26985 (NAD83 / Maryland, metres), or the ellipsoid', 'Any: area doesn\'t depend on the CRS'], answer: 2, explain: 'A projected CRS made for the place, or an ellipsoidal measurement, gives true areas. Web Mercator overstates area by about 1.66 times at Maryland\'s latitude.' },
        { q: 'You want to compare the land area of US states on one map. Which projection keeps areas true?', options: ['Web Mercator (EPSG:3857)', 'An equal-area projection such as NAD83 / Conus Albers (EPSG:5070)', 'UTM zone 18N (EPSG:32618)', 'WGS 84 (EPSG:4326)'], answer: 1, explain: 'An equal-area projection keeps every area in proportion. UTM is only accurate within its 6° zone, and Web Mercator inflates the north.' },
        { q: 'A layer\'s points are in the right system but QGIS was told the wrong CRS, so they appear in the ocean. Which tool fixes it?', options: ['Reproject layer', 'Assign projection (or Set Layer CRS)', 'Fix geometries', 'Swap X and Y coordinates'], answer: 1, explain: 'Assign projection gives the layer the right CRS without changing its numbers. Reproject layer would compute new numbers from the wrong starting system, so the points would stay in the wrong place.' },
        { q: 'Why does a degree of longitude cover fewer metres in Maryland than at the equator?', options: ['Maryland uses NAD83', 'The meridians come together toward the poles', 'Web Mercator stretches it', 'GPS is less accurate there'], answer: 1, explain: 'Lines of longitude meet at the poles, so the east-west distance of one degree shrinks with latitude (roughly with its cosine). A degree of latitude stays about 111 km.' },
        { q: 'In QGIS, where do you set the CRS of the whole project?', options: ['Layer ► Layer Properties… ► Source', 'Project ► Properties… ► CRS (or the CRS button at the lower right of the status bar)', 'Settings ► Options… ► Map Tools', 'Processing ► Toolbox ► Assign projection'], answer: 1, explain: 'The project CRS is how QGIS draws the map; every layer is reprojected on the fly into it. A layer\'s own CRS is a separate setting.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'gis3-crs', front: 'CRS (coordinate reference system)', back: 'The system that gives coordinates their meaning: a datum, geographic or projected, and a projection if flat.', tags: ['CRS'], difficulty: 'easy' },
        { id: 'gis3-datum', front: 'Datum', back: 'A model of the Earth\'s shape (an ellipsoid) and how it is pinned to the real Earth. WGS 84 and NAD83 are datums.', tags: ['CRS'], difficulty: 'medium' },
        { id: 'gis3-epsg', front: 'EPSG code', back: 'An ID for a coordinate system in the public EPSG registry: EPSG:4326 is WGS 84, EPSG:3857 is Web Mercator.', tags: ['CRS'], difficulty: 'easy' },
        { id: 'gis3-geo-proj', front: 'Geographic vs projected CRS', back: 'Geographic: angles in degrees (longitude, latitude). Projected: distances in metres or feet on a flat map.', tags: ['CRS'], difficulty: 'easy' },
        { id: 'gis3-degree', front: 'How long is a degree?', back: 'Of latitude: about 111 km everywhere. Of longitude: about 111 km at the equator, shrinking toward the poles (about 86 km in Maryland).', tags: ['measuring'], difficulty: 'medium' },
        { id: 'gis3-3857', front: 'Web Mercator (EPSG:3857)', back: 'The projection of web maps. Keeps local shapes, stretches size by 1 ÷ cos(latitude): fine for drawing, wrong for measuring.', tags: ['projections'], difficulty: 'medium' },
        { id: 'gis3-utm', front: 'UTM', back: '60 zones of 6° longitude, each a projected CRS in metres, accurate inside its zone. Maryland is zone 18 (EPSG:32618 for the north half).', tags: ['projections'], difficulty: 'medium' },
        { id: 'gis3-equal-area', front: 'Equal-area projection', back: 'Keeps every area in proportion (shapes bend a little). For comparing sizes across a country: EPSG:5070 for the lower 48 US states.', tags: ['projections'], difficulty: 'hard' },
        { id: 'gis3-assign', front: 'Assign vs reproject', back: 'Assign: tell the GIS what the numbers already mean (no new numbers). Reproject: compute new numbers in another CRS.', tags: ['QGIS'], difficulty: 'hard' },
        { id: 'gis3-measure', front: 'How QGIS measures by default', back: 'On the ellipsoid set in Project ► Properties… ► General, whatever the project\'s CRS. Choose None/Planimetric for flat measurements.', tags: ['QGIS', 'measuring'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: projections in QGIS',
      minutes: 30,
      body: `QGIS 3.44 LTR again. You'll see the project's CRS, give a layer its CRS, reproject it, and measure the same park three ways.

**1. Get the data.** Download the two files below into a new folder, for example \`gis-course/tutorial-3\`.

**2. Look at the project's CRS.** Start a new project (**Project ► New**). The button at the lower right of the status bar shows its CRS: **EPSG:4326** for a new project, unless your settings say otherwise.

**3. Add both layers.** **Layer ► Add Layer ► Add Vector Layer…** (\`Ctrl\`+\`Shift\`+\`V\`). GeoJSON is WGS 84 by its standard, so QGIS takes both files as EPSG:4326 (check it in **Layer Properties… ► Information**). *parks* lands in Maryland; the *survey* marks land nowhere sensible, because their metres are read as degrees. Right-click *survey* ► **Zoom to Layer** to see how far off they are.

**4. Assign the right CRS.** Open the **Processing Toolbox** (\`Ctrl\`+\`Alt\`+\`T\`), search for **Assign projection**, input *survey*, Assigned CRS **EPSG:26985** (type the code in the CRS selector's filter), **Run**. The new *Assigned projection* layer sits on the park gate, the library steps and the Hill Park corner. The numbers didn't change; only their meaning did.

**5. Reproject a copy.** Run **Reproject layer** on *Assigned projection*, Target CRS **EPSG:4326**. Select the same mark in both layers with **Identify Features** and compare the coordinates it shows: the same place, different numbers. That is the difference between assigning and reprojecting.

**6. Change the project's CRS.** Click the CRS button in the status bar (or **Project ► Properties… ► CRS**) and choose **EPSG:26985**. The map redraws: every layer is reprojected *on the fly*, and nothing in the files changes.

**7. Measure Riverside Park three ways.** Use **Measure Area** (the drop-down arrow next to the ruler in the Attributes toolbar) around the park's outline:
- with **Ellipsoidal** chosen in the measure window: about **${RIVERSIDE_KM2} km²**;
- set the project to **EPSG:3857**, choose **Cartesian**: about **${RIVERSIDE_3857_KM2} km²**, two thirds too big;
- set the project to **EPSG:26985**, **Cartesian**: close to the ellipsoidal figure again.

**8. Save the project** next to the data. The \`.qgz\` remembers the project's CRS and each layer's.`,
      downloads: [
        { filename: 'survey.geojson', label: 'survey.geojson (NAD83 / Maryland, metres)', content: () => SURVEY },
        { filename: 'parks.geojson', label: 'parks.geojson', content: () => PARKS },
      ],
      checklist: [
        'The survey marks appeared far off when read as WGS 84',
        'Assign projection with EPSG:26985 put them on the park gate, library and Hill Park',
        'Reproject layer to EPSG:4326 gave the same places with new numbers',
        'The project CRS is EPSG:26985 and every layer still lines up',
        'Riverside Park measured about the same on the ellipsoid and in EPSG:26985, and too big in EPSG:3857',
        'The project is saved next to the data',
      ],
    },
  ],
};

// For the tests: the numbers the text quotes and the places the marks should land
export const facts = { DEG_LAT_M, DEG_LON_M, D_LAT, D_LON, WRONG_WIDTH, RIVERSIDE_KM2, RIVERSIDE_3857_KM2, DOG_PARK_WIDTH_M, MARKS, MARKS_MD, SURVEY_CRS, where };

export default whereOnEarth;
