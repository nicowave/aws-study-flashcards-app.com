// Understanding GIS: maps.aws-study-flashcards-app.com (maps.levelupstudyhub.com once
// that name exists; see docs/launch-understanding-gis.md). The first course of the GIS
// track (docs/courses-roadmap.md, "GIS track"). Not live yet: every course footer shows
// it as coming soon (live: false), and the hub's /gis/ page lists it as coming soon.
//
// No "Start here": the shared one sets up an AWS account and a terminal, which this course
// doesn't need. Tutorial 1 installs QGIS in its Build it step instead.
//
// Published: Tutorial 1 (free), Tutorial 2 (vector data and GeoJSON), Tutorial 3 (datums,
// coordinate systems and projections), Tutorial 4 (raster data), Tutorial 5 (asking the map
// questions) and Tutorial 6 (free data, licences and a map people can read), the last one
// planned. Every tutorial is published, so the unlock card uses the default line.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import whatAGisIs from './tutorials/01-what-a-gis-is';
import vectorData from './tutorials/02-vector-data-geojson';
import whereOnEarth from './tutorials/03-where-on-earth';
import rasterData from './tutorials/04-raster-data';
import askingQuestions from './tutorials/05-asking-questions';
import freeDataAndMaps from './tutorials/06-free-data-and-maps';

const course = {
  ...meta,
  mark: 'GIS',
  accent: '#2e7d32',
  eyebrow: 'GIS course · Beginner',
  headline: 'Read the world the way a map does.',
  lede: 'Understanding GIS teaches how a geographic information system stores places and the facts about them, and how to turn that into maps that answer questions. You practise on live maps in your browser, editing real GeoJSON, then do each task for real in QGIS, the free desktop GIS used by city, utility and consulting teams.',
  heroNote: 'Tutorial 1 is free. No code and no prior GIS needed.',
  heroTerminal: `places.geojson
{ "type": "Feature",
  "properties": { "name": "Town Library" },
  "geometry": {
    "type": "Point",
    "coordinates": [-76.484, 38.979]
  } }

QGIS ► Layer ► Add Layer ► Add Vector Layer…`,
  outcomes: [
    'Tell **geometry** (where and what shape) from **attributes** (the facts), and read a layer\'s attribute table',
    'Choose between **points, lines and polygons**, and order layers so a map is readable',
    'Read and fix **GeoJSON**, the format web maps and many tools exchange data in',
    'Find and repair **invalid geometry** in QGIS, and package layers in a **GeoPackage**',
    'Pick the right **coordinate reference system**, and measure areas and distances that are true on the ground',
    'Read and fix **raster** data, reclassify elevation into zones, and make slope and hillshade layers',
    'Ask the map questions: select by **expression**, by **location** and **within a distance**, without the classic traps',
    'Use **free data** as its licence asks, colour a map by **rates, not counts**, and export a finished **print layout** as a PDF',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.project': 'The QGIS project at the end of each tutorial, for your portfolio',
    'home.tutorialsLede': 'Each one starts with a question someone really asks at work. Read a little, try it on a live map, check yourself, then do it for real in QGIS.',
  },
  pricingLede: 'Every tutorial with every map task, quiz, flashcard deck and QGIS project. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to know how to code?', a: 'No. You edit map data (GeoJSON, a text format for features) and work in QGIS, which has menus and buttons. Some text editing, no programming.' },
    { q: 'Which software do I need?', a: 'A web browser for the practice maps, and **QGIS** on your own computer for the Build it steps. QGIS is free and open source, for Windows, macOS and Linux. The course follows the Long Term Release.' },
    { q: 'Does this course need AWS?', a: 'No. The GIS courses stand on their own and are not part of the AWS courses.' },
    pricingFaq(),
    { q: 'Will this make me a certified GISP?', a: 'No. GISP is a credential that only the GIS Certification Institute (GISCI) awards, after its own exam and portfolio review. This course doesn\'t award any certification, and we are not affiliated with GISCI.' },
    { q: 'Is this an official QGIS course?', a: 'No. Level Up Study Hub is an independent study site by Nico Tek Solutions. QGIS is an open-source project run by its own community.' },
  ],
  afterCourse: `**Next steps:**
- Rebuild one of the practice maps with real public data from your own town, and post the exported map with its sources.
- Look at the other GIS courses on the [GIS track](https://aws-study-flashcards-app.com/gis/).`,
  siblings: siblingsOf(meta.id),
  tutorials: [whatAGisIs, vectorData, whereOnEarth, rasterData, askingQuestions, freeDataAndMaps],
};

export default course;
