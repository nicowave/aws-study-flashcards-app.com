// Node only (vite.config.js and the tests): decides whether a course build
// ships Leaflet, and the Vite plugin that ships it, in the way of
// reactRuntimePlugin.js. Leaflet (42 KB gzipped, plus 3.5 KB of CSS) ships
// only with a course that has map steps, as two hashed assets a map step
// fetches the first time it draws. Every other course gets `null` from
// virtual:practice-leaflet. leafletAssets.js imports it.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { usesMapRuntime, LEAFLET_BANNER } from './mapRuntime.js';

const require = createRequire(import.meta.url);

/** Does the course in this folder have map steps? Read from its own files' text (runtime: 'map'). */
export const courseUsesMap = (courseDir) => readdirSync(courseDir, { recursive: true })
  .filter((f) => /\.(js|jsx|json)$/.test(f))
  .some((f) => usesMapRuntime(readFileSync(join(courseDir, f), 'utf8')));

/**
 * The two files as shipped. Leaflet is BSD-2-Clause: its copyright notice and
 * licence text travel with the code, at the top of the JavaScript file.
 */
export const leafletFiles = () => {
  const dir = join(dirname(require.resolve('leaflet/package.json')), 'dist');
  const licence = readFileSync(join(dirname(require.resolve('leaflet/package.json')), 'LICENSE'), 'utf8').trim();
  return {
    'leaflet.js': `${LEAFLET_BANNER} (BSD-2-Clause)\n${licence}\n*/\n${readFileSync(join(dir, 'leaflet.js'), 'utf8')}`,
    'leaflet.css': readFileSync(join(dir, 'leaflet.css'), 'utf8'),
  };
};

export const VIRTUAL_ID = 'virtual:practice-leaflet';
const DEV_DIR = '__practice-leaflet/';

export const practiceLeaflet = ({ enabled }) => {
  let config;
  const devPath = () => `${config.base}${DEV_DIR}`;
  return {
    name: 'practice-leaflet',
    configResolved(resolved) { config = resolved; },
    configureServer(server) {
      server.middlewares.use(devPath(), (req, res, next) => {
        const name = decodeURIComponent(req.url.split('?')[0].replace(/^\//, ''));
        const files = enabled ? leafletFiles() : {};
        if (!(name in files)) return next();
        res.setHeader('Content-Type', name.endsWith('.css') ? 'text/css' : 'text/javascript');
        res.end(files[name]);
      });
    },
    resolveId: (source) => (source === VIRTUAL_ID ? `\0${VIRTUAL_ID}` : null),
    load(loadId) {
      if (loadId !== `\0${VIRTUAL_ID}`) return null;
      if (!enabled) return 'export const leafletJsUrl = null;\nexport const leafletCssUrl = null;\n';
      const files = leafletFiles();
      const urls = ['leaflet.js', 'leaflet.css'].map((name) => {
        if (config.command === 'serve') return `${devPath()}${name}`;
        const source = files[name];
        const hash = createHash('sha256').update(source).digest('hex').slice(0, 8);
        const fileName = `assets/${name.replace(/\.(js|css)$/, `-${hash}.$1`)}`;
        this.emitFile({ type: 'asset', fileName, source });
        return `${config.base}${fileName}`;
      });
      return `export const leafletJsUrl = ${JSON.stringify(urls[0])};\nexport const leafletCssUrl = ${JSON.stringify(urls[1])};\n`;
    },
  };
};
