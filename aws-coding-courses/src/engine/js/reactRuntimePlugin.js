// Node only (vite.config.js and the tests): decides whether a course build
// ships the React practice runtime, and the Vite plugin that ships it.
//
// The runtime (about 1.2 MB, 210 KB gzipped) and its type packages ship only
// with a course that has React steps, as hashed assets a React step fetches
// the first time it runs. Every other course gets `null` from
// virtual:practice-react and not a byte of React 19. reactAssets.js imports it.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { usesReactRuntime, REACT_RUNTIME_FILE, REACT_TYPES_FILE } from './reactRuntime.js';

/**
 * Does the course in this folder have React steps? Read from its own files'
 * text (runtime: 'react'), before Vite has loaded anything; courses.test.js
 * checks the answer against the steps the course really loads.
 */
export const courseUsesReact = (courseDir) => readdirSync(courseDir, { recursive: true })
  .filter((f) => /\.(js|jsx|json)$/.test(f))
  .some((f) => usesReactRuntime(readFileSync(join(courseDir, f), 'utf8')));

export const VIRTUAL_ID = 'virtual:practice-react';
const DEV_DIR = '__practice-react/';

export const practiceReactRuntime = ({ enabled, vendorDir }) => {
  let config;
  const devPath = () => `${config.base}${DEV_DIR}`;
  return {
    name: 'practice-react-runtime',
    configResolved(resolved) { config = resolved; },
    // The dev server would transform a .js file it serves; the page needs the file's own text
    configureServer(server) {
      server.middlewares.use(devPath(), (req, res, next) => {
        const name = decodeURIComponent(req.url.split('?')[0].replace(/^\//, ''));
        if (!enabled || ![REACT_RUNTIME_FILE, REACT_TYPES_FILE].includes(name)) return next();
        res.setHeader('Content-Type', name.endsWith('.json') ? 'application/json' : 'text/javascript');
        res.end(readFileSync(join(vendorDir, name)));
      });
    },
    resolveId: (source) => (source === VIRTUAL_ID ? `\0${VIRTUAL_ID}` : null),
    load(loadId) {
      if (loadId !== `\0${VIRTUAL_ID}`) return null;
      if (!enabled) return 'export const reactRuntimeUrl = null;\nexport const reactTypesUrl = null;\n';
      const urls = [REACT_RUNTIME_FILE, REACT_TYPES_FILE].map((name) => {
        if (config.command === 'serve') return `${devPath()}${name}`; // served as is (configureServer)
        const source = readFileSync(join(vendorDir, name));
        const hash = createHash('sha256').update(source).digest('hex').slice(0, 8);
        const fileName = `assets/${name.replace(/\.(js|json)$/, `-${hash}.$1`)}`;
        this.emitFile({ type: 'asset', fileName, source });
        return `${config.base}${fileName}`;
      });
      return `export const reactRuntimeUrl = ${JSON.stringify(urls[0])};\nexport const reactTypesUrl = ${JSON.stringify(urls[1])};\n`;
    },
  };
};
