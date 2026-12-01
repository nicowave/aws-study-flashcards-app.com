// Where a React step finds the React runtime and its types: hashed files on
// our own site, emitted only in builds of a course with React steps (see
// practiceReactRuntime in vite.config.js); null on every other site.
//
// The runtime's text is fetched once and inlined into each practice page
// rather than loaded with <script src>: the preview is a sandboxed frame with
// an opaque origin, so a script from the site would be cross-origin there and
// browsers hide the details of errors thrown through it ("Script error.").
// Inlined, the page is also exactly what the tests run in jsdom.
import { reactRuntimeUrl, reactTypesUrl } from 'virtual:practice-react';
import { REACT_VERSION } from './reactRuntime';

// The build's banner (scripts/react-runtime/build.mjs): anything else (a site that
// answers every unknown address with index.html, after a deploy replaced the file) isn't React
export const RUNTIME_BANNER = `/*! Practice React runtime: react ${REACT_VERSION},`;
const failure = (message, more = {}) => Object.assign(new Error(message), { reactRuntime: true }, more);

const absolute = (url) => (url ? new URL(url, window.location.href).href : null);

export const reactTypesAddress = () => absolute(reactTypesUrl);

let runtime = null;
export const loadReactRuntime = () => {
  if (!reactRuntimeUrl) return Promise.reject(new Error('this site has no React runtime (no React step was found when it was built)'));
  if (!runtime) {
    runtime = fetch(absolute(reactRuntimeUrl)).catch(() => { throw failure('React didn\'t load'); }).then(async (res) => {
      if (!res.ok) throw failure(`React didn't load (${res.status})`, { reload: res.status === 404 || res.status === 403 });
      const text = await res.text();
      if (!text.startsWith(RUNTIME_BANNER)) throw failure('React didn\'t load (not the runtime file)', { reload: true });
      return text;
    });
    runtime.catch(() => { runtime = null; }); // try again on the next run
  }
  return runtime;
};
