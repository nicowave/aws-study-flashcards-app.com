// The map practice runtime (runtime: 'map'): which Leaflet its pages draw
// with. Leaflet comes from the exact version pinned in package.json and
// reaches the learner from our own site, only in builds of a course that has
// map steps (practiceLeaflet in vite.config.js). map.test.js checks the
// installed version is this one.
export const LEAFLET_VERSION = '1.9.4';

// Does a course's source use the map runtime? (Read by vite.config.js in Node, from the course folder's files.)
export const usesMapRuntime = (source) => /\bruntime:\s*['"]map['"]/.test(source);

// The first line of the shipped file: anything else (a site that answers an unknown
// address with index.html, after a deploy replaced the file) isn't Leaflet
export const LEAFLET_BANNER = `/*! Practice map runtime: Leaflet ${LEAFLET_VERSION}`;
