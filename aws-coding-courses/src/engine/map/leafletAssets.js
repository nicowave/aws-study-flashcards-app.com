// Where a map step finds Leaflet: hashed files on our own site, emitted only
// in builds of a course with map steps (practiceLeaflet in vite.config.js);
// null on every other site. Fetched once and inlined into each map page
// (see mapPage.js for why it isn't loaded with <script src>).
import { leafletJsUrl, leafletCssUrl } from 'virtual:practice-leaflet';
import { LEAFLET_BANNER } from './mapRuntime';

const absolute = (url) => new URL(url, window.location.href).href;
const failure = (message, reload = false) => Object.assign(new Error(message), { reload });

const get = async (url) => {
  const res = await fetch(absolute(url)).catch(() => { throw failure('The map library didn\'t load. Check your internet connection.'); });
  if (!res.ok) throw failure(`The map library didn't load (${res.status}).`, res.status === 404 || res.status === 403);
  return res.text();
};

let leaflet = null;
export const loadLeaflet = () => {
  if (!leafletJsUrl) return Promise.reject(failure('This site has no map library (no map step was found when it was built).'));
  if (!leaflet) {
    leaflet = Promise.all([get(leafletJsUrl), get(leafletCssUrl)]).then(([js, css]) => {
      if (!js.startsWith(LEAFLET_BANNER)) throw failure('The map library didn\'t load (not the library file).', true);
      return { js, css };
    });
    leaflet.catch(() => { leaflet = null; }); // try again next time
  }
  return leaflet;
};
