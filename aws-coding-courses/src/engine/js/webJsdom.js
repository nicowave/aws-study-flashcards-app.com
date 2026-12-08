// Runs a 'web' step's page in jsdom for the tests, the way the browser does:
// the visible page (its console, errors and saved storage) and a separate
// copy with the same files and starting storage where the probe runs.
import { JSDOM, VirtualConsole } from 'jsdom';
import { buildPage, syntaxErrors } from './webPage';
import { prepareFiles, reactRuntimeCode } from './nodeJs';
import { TIPS } from './tips';

const openPage = (html, storage) => {
  const page = { lines: [], errors: [], saved: { ...storage }, waiting: new Map() };
  page.ready = new Promise((r) => { page.onReady = r; });
  page.dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://practice.local/',
    virtualConsole: new VirtualConsole(),
    beforeParse(window) {
      // jsdom has no blob: addresses; a page that previews a chosen file still needs the two functions
      let blobs = 0;
      if (!window.URL.createObjectURL) window.URL.createObjectURL = () => { blobs += 1; return `blob:https://practice.local/${String(blobs).padStart(8, '0')}-0000-4000-8000-000000000000`; };
      if (!window.URL.revokeObjectURL) window.URL.revokeObjectURL = () => {};
      window.__practiceBridge = (msg) => {
        if (msg.type === 'console') page.lines.push({ level: msg.level, text: msg.text });
        if (msg.type === 'error') page.errors.push({ text: msg.text, file: msg.file, line: msg.line, tip: msg.tip });
        if (msg.type === 'storage') page.saved = msg.data;
        if (msg.type === 'ready') page.onReady(msg.loaded !== false);
        if (page.waiting.has(msg.id)) { page.waiting.get(msg.id)(msg); page.waiting.delete(msg.id); }
      };
    },
  });
  return page;
};

// jsdom has no 'unhandledrejection' event: a page's unhandled rejection reaches
// Node's process instead (and the test runner would count it as its own error).
// While pages are open, a rejection from one of their windows goes to that
// page's console, as in the browser; any other goes to the listeners there were.
const openPages = new Set();
let before = null;
const route = (reason, promise) => {
  for (const page of openPages) {
    if (promise instanceof page.dom.window.Promise) { page.dom.window.__practiceUnhandled?.(reason); return; }
  }
  for (const fn of before) fn(reason, promise);
};
const track = (page) => {
  if (!openPages.size) {
    before = process.listeners('unhandledRejection');
    process.removeAllListeners('unhandledRejection');
    process.on('unhandledRejection', route);
  }
  openPages.add(page);
};
const untrack = (page) => {
  openPages.delete(page);
  if (!openPages.size && before) {
    process.removeListener('unhandledRejection', route);
    for (const fn of before) process.on('unhandledRejection', fn);
    before = null;
  }
};

// react: a React page (runtime: 'react'), with the same runtime file the site serves, inlined
// url: a React page's starting address (scenario.url)
export const runWebPage = async ({ files, storage = {}, web = {}, probe, timeout = 8000, react = false, url = null, libs: extraLibs = [] }) => {
  const prepared = await prepareFiles(files, { react });
  const refused = react ? syntaxErrors(prepared.diagnostics) : [];
  if (refused.length) {
    // A React page with a syntax error isn't run at all: the check sees why
    return { result: { console: [], errors: refused, loaded: false }, probe: undefined, probeError: probe ? 'NotRun' : undefined, storage, diagnostics: prepared.diagnostics };
  }
  const libs = react ? [reactRuntimeCode()] : extraLibs;
  const build = (role) => buildPage({ files, compiled: prepared.files, lineMaps: prepared.lineMaps, columnMaps: prepared.columnMaps, storage, web, tips: TIPS, role, react, libs, url }).html;
  const timer = (ms) => new Promise((r) => setTimeout(() => r(null), ms));
  const view = openPage(build('view'), storage);
  track(view);
  const check = probe ? openPage(build('probe'), storage) : null;
  if (check) track(check);
  try {
    // false: the page loaded, but a React page's files couldn't be read, so none of them ran
    const ready = await Promise.race([view.ready.then((ok) => ({ ok })), timer(timeout)]);
    const loaded = !!ready?.ok;
    let probeResult;
    if (check && loaded && await Promise.race([check.ready.then(() => true), timer(timeout)])) {
      const answer = new Promise((r) => check.waiting.set(1, r));
      check.dom.window.__practiceHandle({ type: 'probe', id: 1, body: probe });
      probeResult = await Promise.race([answer, timer(timeout)]);
    }
    return {
      // Errors the check ran into count too: a click handler that throws is a bug
      result: { console: view.lines, errors: [...view.errors, ...(check ? check.errors.filter((e) => !view.errors.some((v) => v.text === e.text)) : [])], loaded },
      probe: probeResult?.value,
      probeError: probeResult ? probeResult.error : probe && ready && !ready.ok ? 'NotRun' : probe && loaded ? 'Timeout' : undefined,
      storage: view.saved,
      diagnostics: prepared.diagnostics,
    };
  } finally {
    view.dom.window.close();
    check?.dom.window.close();
    // Rejections already queued by the closed pages still come in on the next turns
    setTimeout(() => { untrack(view); if (check) untrack(check); }, 20);
  }
};
