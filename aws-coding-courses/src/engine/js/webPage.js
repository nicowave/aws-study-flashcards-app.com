// Builds the practice page for 'web' steps: the learner's HTML with their CSS
// and (compiled) scripts inlined, plus a small script that runs first and
// stands in for what a sandboxed preview can't have:
//   - console output and errors, sent to the practice console
//   - localStorage, kept by the course page between runs
//   - fetch(), answered by the step's pretend internet (S3 presigned URLs included)
//   - the check's probe: async code run inside the page (click, read the DOM)
//   - loop protection, so `while (true)` can't freeze the course page
// The page talks to its parent with postMessage, or through
// window.__practiceBridge when a test runs it in jsdom.
//
// Each run builds the page twice: the preview the learner sees (role 'view',
// which keeps its localStorage) and a hidden copy for the check (role
// 'probe', same files and starting storage, saves nothing), so a check's
// clicks never change the learner's page or saved data.
//
// React pages (runtime: 'react') are built by buildReactPage below: the
// React runtime script, a small CommonJS loader, then each compiled file in
// its own script (run on its first require), and finally the entry file.
import { inspect } from './inspect';
import { makeFakeFetch } from './fakeFetch';
import { makePresigner } from './presign';
import { guardLoops, guardLoopsMapped, installLoopGuard, unguardColumn } from './loopGuard';

export const LOOP_LIMIT_MS = 2000;

// Text inside <script> must not close it (</script>), nor put the HTML parser in
// its "double escaped" state (<!-- and then <script followed by a space, / or >),
// where the real </script> no longer ends the script and the whole page fails to
// parse. \x73 is an "s" in strings, template literals and regular expressions alike.
const escapeScript = (code) => code
  .replace(/<\/(script)/gi, '<\\/$1')
  .replace(/<(s)(cript[\s/>])/gi, (m, s1, rest) => `<\\x${s1.charCodeAt(0).toString(16)}${rest}`);

// Runs inside the page, before anything else. It's copied in as source text,
// so it may only use its parameters and the page's globals.
function pageShim(config, inspect, makeFakeFetch, installLoopGuard, makePresigner, unguardColumn) {
  installLoopGuard(window, config.loopLimit);
  if (config.ranges) window.__practiceRanges = config.ranges; // a React page's files, known before it runs
  // console.log('%s of %d', a, b) fills in the blanks as a browser's console does (React's warnings rely on it)
  const formatArgs = (input) => {
    let args = input;
    if (typeof args[0] === 'string' && args.length > 1 && args[0].includes('%')) {
      let rest = args.slice(1);
      const first = args[0].replace(/%([sdifoOc%])/g, (m, k) => {
        if (k === '%') return '%';
        if (!rest.length) return m;
        const v = rest.shift();
        if (k === 'c') return ''; // CSS for the browser's console: nothing to show here
        if (k === 's') return typeof v === 'string' ? v : inspect(v, 1);
        if (k === 'd' || k === 'i') return typeof v === 'number' ? String(Math.trunc(v)) : String(parseInt(v, 10));
        if (k === 'f') return String(parseFloat(v));
        return inspect(v);
      });
      args = [first, ...rest];
      rest = null;
    }
    return args.map((a) => (typeof a === 'string' ? a : inspect(a))).join(' ');
  };
  const send = window.__practiceBridge || ((msg) => window.parent.postMessage({ __practice: true, ...msg }, '*'));
  const lines = [];
  const errors = [];
  const tipFor = (text) => {
    for (const [re, tip] of config.tips) if (new RegExp(re).test(text)) return tip;
    return null;
  };

  for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
    const original = console[level].bind(console);
    console[level] = (...args) => {
      const text = formatArgs(args);
      lines.push({ level, text });
      send({ type: 'console', level, text });
      try { original(...args); } catch (e) { /* the real console may be gone */ }
    };
  }
  console.table = (data) => console.log(inspect(data, 1));

  // A React page's files are compiled to CommonJS, whose names would leak into messages:
  // "(0 , react_1.useStat) is not a function" -> "useStat is not a function"
  const plainNames = (message) => (config.ranges ? String(message)
    .replace(/\(0\s*,\s*[A-Za-z_$][\w$]*_\d+\.(?:default\.)?([A-Za-z_$][\w$]*)\)/g, '$1')
    .replace(/\b[A-Za-z_$][\w$]*_\d+\.default\.([A-Za-z_$][\w$]*)/g, '$1') : message);
  const reportError = (raw, file, line, more) => {
    const message = plainNames(raw);
    const text = `Uncaught ${message}${file ? `\n    at ${file}${line ? `:${line}` : ''}` : ''}${more ? `\n${more}` : ''}`;
    errors.push({ message, file, line });
    send({ type: 'error', text, tip: tipFor(raw) || tipFor(message), file, line });
  };
  // Which file and line? The stack names the file (each script ends with a
  // sourceURL comment); otherwise count from where each script starts in the page.
  const locate = (err, pageLine) => {
    const ranges = window.__practiceRanges || [];
    let file = null;
    let line = null;
    if (err && err.practiceFile) { file = err.practiceFile; line = err.practiceLine; } // the loop guard knows exactly
    for (const r of file ? [] : ranges) {
      const esc = r.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = err && err.stack && String(err.stack).match(new RegExp(`(?:^|[\\s(/])${esc}:(\\d+):\\d+`));
      if (m) { file = r.path; line = Number(m[1]); break; }
    }
    if (!file && err && err.stack && window.__practiceModulesMark) {
      // A React page: its files share one script (see buildReactPage); the mark says how this page numbers its lines
      const frame = /([^\s(@]+):(\d+):(\d+)/;
      const mark = String(window.__practiceModulesMark).match(frame);
      for (const m of mark ? String(err.stack).matchAll(new RegExp(frame.source, 'g')) : []) {
        if (m[1] !== mark[1]) continue;
        const n = Number(m[2]) - Number(mark[2]) + 2;
        const r = ranges.find((x) => x.rel && n >= x.rel && n <= x.relEnd);
        if (!r) continue;
        file = r.path;
        line = n - r.rel + 1;
        // One compiled line can hold several lines of JSX: the column says which
        // (counted without the loop guards written into the line, see guardLoopsMapped)
        const segs = r.cols && r.cols[line - 1];
        if (segs && segs.length > 1) {
          const col = unguardColumn(r.shifts && r.shifts[line - 1], Number(m[3]) - 1);
          let best = segs[0];
          for (const seg of segs) if (seg[0] <= col) best = seg;
          return [file, best[1] + 1];
        }
        break;
      }
    }
    if (!file && pageLine) {
      const current = document.currentScript && document.currentScript.dataset.file;
      if (current && window.__practiceBridge) {
        // jsdom (the tests) counts lines from the start of the script, which begins with a newline
        file = current;
        line = pageLine - 1;
      } else {
        const r = ranges.find((x) => pageLine >= x.start && pageLine <= x.end);
        if (r) { file = r.path; line = pageLine - r.start + 1; }
      }
    }
    const map = file && ranges.find((x) => x.path === file)?.map;
    if (map && line && map[line - 1] !== undefined) line = map[line - 1] + 1;
    return [file, line];
  };
  // React pages: errors React catches while rendering come here (see moduleLoader), with the components they happened in
  window.__practiceReport = (error, componentStack) => {
    let [file, line] = locate(error, null);
    const message = error instanceof Error ? `${error.name}: ${error.message}` : inspect(error, 1);
    const components = [];
    let first = null;
    // "    at CardList (CardList.jsx:4:20)" (Chrome, jsdom) or "CardList@CardList.jsx:4:20" (Firefox, Safari)
    for (const m of String(componentStack || '').matchAll(/^\s*(?:at ([A-Za-z_$][\w$.]*)(?: \(([^)]*)\))?|([A-Za-z_$][\w$.]*)@(\S*))/gm)) {
      const name = m[1] || m[3];
      const where = m[2] || m[4];
      const [f, l] = where ? locate({ stack: `x (${where})` }, null) : [null, null];
      if (f && !first) first = [f, l];
      components.push(`<${name}>${f ? ` (${f}:${l})` : ''}`);
    }
    // React's own errors ("Too many re-renders", "Element type is invalid") have no frame of the
    // learner's: point at the component (the one React names, else the innermost with a place)
    const named = /Check the render method of `([A-Za-z_$][\w$]*)`/.exec(message);
    const defined = named && window.__practiceFindComponent ? window.__practiceFindComponent(named[1]) : null;
    if (!file && defined) {
      const r = (window.__practiceRanges || []).find((x) => x.path === defined[0]);
      [file, line] = [defined[0], r && r.map && r.map[defined[1] - 1] !== undefined ? r.map[defined[1] - 1] + 1 : defined[1]];
    }
    if (!file && first) [file, line] = first;
    reportError(message, file, line, components.length ? `    in ${components.slice(0, 6).join(', in ')}` : '');
  };
  // A React page's files run as one script: if that script can't be read, none of them ran
  const modulesFailed = (e) => config.ranges && !window.__practiceModulesMark && e.error && e.error.name === 'SyntaxError'
    && (!document.currentScript || document.currentScript.dataset.modules);
  window.addEventListener('error', (e) => {
    if (!e.error && !e.message) return;
    if (modulesFailed(e)) {
      window.__practiceNotLoaded = true;
      reportError(`SyntaxError: ${e.error.message}`, config.modulesScript, null, '    Your files run together in this one script, and the browser couldn\'t read it, so none of them ran. The error is in one of your files.');
      return;
    }
    const [file, line] = locate(e.error, e.lineno);
    reportError(e.error ? `${e.error.name}: ${e.error.message}` : e.message, file, line);
  });
  const rejected = (r) => reportError(r instanceof Error || (r && r.name && r.message) ? `${r.name}: ${r.message}` : `(in promise) ${inspect(r, 1)}`, null, null);
  window.addEventListener('unhandledrejection', (e) => rejected(e.reason));
  window.__practiceUnhandled = rejected; // jsdom (the tests) has no unhandledrejection event: webJsdom.js calls this

  // localStorage: a sandboxed page has none, so the course page keeps it
  const makeStorage = (initial, persist) => {
    const data = new Map(Object.entries(initial || {}));
    const changed = () => persist && send({ type: 'storage', data: Object.fromEntries(data) });
    const storage = {
      getItem: (k) => (data.has(String(k)) ? data.get(String(k)) : null),
      setItem: (k, v) => {
        const value = String(v);
        if (value.length > 5000000) throw new DOMException("Failed to execute 'setItem' on 'Storage': the quota has been exceeded.", 'QuotaExceededError');
        data.set(String(k), value);
        changed();
      },
      removeItem: (k) => { data.delete(String(k)); changed(); },
      clear: () => { data.clear(); changed(); },
      key: (i) => [...data.keys()][i] ?? null,
      get length() { return data.size; },
    };
    return new Proxy(storage, {
      get: (t, k) => (k in t ? t[k] : typeof k === 'string' && data.has(k) ? data.get(k) : undefined),
      set: (t, k, v) => { t.setItem(k, v); return true; },
      ownKeys: () => [...data.keys()],
      getOwnPropertyDescriptor: (t, k) => (data.has(k) ? { value: data.get(k), enumerable: true, configurable: true } : undefined),
    });
  };
  const local = makeStorage(config.storage, config.persist);
  for (const [name, value] of [['localStorage', local], ['sessionStorage', makeStorage({}, false)]]) {
    try { Object.defineProperty(window, name, { value, configurable: true }); } catch (e) { /* keep the real one */ }
  }

  const fetchLog = [];
  const pretendFetch = makeFakeFetch(config.web || {}, fetchLog, 0.1, { presigner: makePresigner() });
  window.fetch = pretendFetch;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`The page has no element matching ${sel}`);
    return el;
  };
  const practice = {
    wait: sleep,
    async until(fn, timeout = 3000) {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        try { const v = await fn(); if (v) return v; } catch (e) { /* not yet */ }
        await sleep(25);
      }
      return false;
    },
    // Resolves once the page has stopped changing for `quiet` ms (React finished rendering, a fetch's
    // answer is on screen), or after `timeout` ms; true if it settled
    async settle(quiet = 60, timeout = 3000) {
      let last = Date.now();
      const observer = new MutationObserver(() => { last = Date.now(); });
      observer.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
      const end = Date.now() + timeout;
      try {
        while (Date.now() < end) {
          await sleep(Math.min(25, quiet));
          if (Date.now() - last >= quiet) return true;
        }
        return false;
      } finally { observer.disconnect(); }
    },
    $: (sel) => document.querySelector(sel),
    all: (sel) => [...document.querySelectorAll(sel)],
    text: (sel) => { const el = document.querySelector(sel); return el ? el.textContent.replace(/\s+/g, ' ').trim() : null; },
    exists: (sel) => !!document.querySelector(sel),
    click: async (sel) => { $(sel).click(); await sleep(30); },
    type: async (sel, value) => {
      const el = $(sel);
      // Through the element type's own setter, as typing does: React keeps its own copy of el.value
      // and would ignore an input event after a plain `el.value = ...`
      const proto = [window.HTMLTextAreaElement, window.HTMLSelectElement, window.HTMLInputElement].find((T) => T && el instanceof T);
      const setter = proto && Object.getOwnPropertyDescriptor(proto.prototype, 'value')?.set;
      if (setter) setter.call(el, value); else el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(10);
    },
    submit: async (sel) => {
      const form = $(sel);
      const ev = new Event('submit', { bubbles: true, cancelable: true });
      const handled = !form.dispatchEvent(ev);
      await sleep(30);
      return handled; // true when the page called preventDefault()
    },
    key: async (key, target = document.activeElement || document.body) => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await sleep(30);
    },
    // Pick a file in an <input type="file">, as a person would in the file dialog:
    // { name, type, size } (that many zero bytes) or { name, type, text }; a list
    // for several files; nothing for "the dialog was cancelled".
    chooseFile: async (sel, spec) => {
      const el = $(sel);
      const files = (Array.isArray(spec) ? spec : spec ? [spec] : []).map((f) => (f instanceof File ? f
        : new File([f.text !== undefined ? f.text : new Uint8Array(f.size || 0)], f.name || 'file', { type: f.type || '', lastModified: f.lastModified || Date.now() })));
      let chosen = false;
      try {
        const transfer = new DataTransfer();
        for (const f of files) transfer.items.add(f);
        el.files = transfer.files;
        chosen = el.files.length === files.length;
      } catch (e) { /* jsdom (the tests) has no DataTransfer */ }
      if (!chosen) {
        const list = Object.assign(files.slice(), { item: (i) => list[i] ?? null });
        Object.defineProperty(el, 'files', { configurable: true, get: () => list });
        Object.defineProperty(el, 'value', { configurable: true, get: () => (list.length ? `C:\\fakepath\\${list[0].name}` : ''), set: (v) => { if (v === '') list.length = 0; } });
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(10);
      return files.map((f) => ({ name: f.name, size: f.size, type: f.type }));
    },
    storage: () => Object.fromEntries(Object.keys(local).map((k) => [k, local.getItem(k)])),
    fetchLog,
    fetch: pretendFetch, // the pretend internet, even after a probe swapped window.fetch
    s3: () => pretendFetch.buckets(), // what the buckets declared in scenario.web hold: { bucket: { key: { size, contentType } } }
    console: lines,
    errors,
  };

  const handle = async (msg) => {
    if (msg.type === 'eval') {
      try {
        let value;
        try {
          value = (0, eval)(msg.code); // eslint-disable-line no-eval
        } catch (e) {
          // Top-level await, as in the browser's own console: run it in an async function
          if (!(e instanceof SyntaxError) || !/\bawait\b/.test(msg.code)) throw e;
          try {
            value = (0, eval)(`(async () => (${msg.code.replace(/;\s*$/, '')}))()`); // eslint-disable-line no-eval
          } catch {
            // Several lines: keep their variables and functions on the page, and show the last line's value
            const lines = msg.code
              .replace(/^var\s+([A-Za-z_$][\w$]*)\s*=/gm, '$1 =')
              .replace(/^(async\s+)?function\s+([A-Za-z_$][\w$]*)/gm, '$2 = $1function $2')
              .split('\n');
            let last = lines.length - 1;
            while (last >= 0 && !lines[last].trim()) last -= 1;
            if (last >= 0 && !/^\s*(}|\)|\]|return\b|if\b|for\b|while\b|try\b|throw\b|\/\/|[A-Za-z_$][\w$]*\s*=[^=>])/.test(lines[last])) lines[last] = `return ${lines[last]}`;
            value = (0, eval)(`(async () => {\n${lines.join('\n')}\n})()`); // eslint-disable-line no-eval
          }
        }
        if (value && typeof value.then === 'function') value = await value;
        send({ type: 'eval-result', id: msg.id, text: value === undefined ? null : inspect(value, typeof value === 'string' ? 1 : 0) });
      } catch (e) {
        send({ type: 'eval-result', id: msg.id, error: `Uncaught ${e && e.name ? `${e.name}: ${e.message}` : inspect(e, 1)}`, tip: tipFor(String(e && e.message)) });
      }
    }
    if (msg.type === 'probe') {
      const AsyncFunction = (async () => {}).constructor;
      try {
        const value = await new AsyncFunction('practice', msg.body)(practice);
        send({ type: 'probe-result', id: msg.id, value: JSON.parse(JSON.stringify(value ?? null)) });
      } catch (e) {
        send({ type: 'probe-result', id: msg.id, error: e && e.name ? e.name : 'Error', message: String(e && e.message ? e.message : e) });
      }
    }
  };
  window.__practiceHandle = handle;
  window.addEventListener('message', (e) => { if (e.data && e.data.__practiceParent) handle(e.data); });
  window.addEventListener('load', () => setTimeout(() => send({ type: 'ready', runId: config.runId, role: config.role, loaded: !window.__practiceNotLoaded }), 20));
}

// Runs inside a React page, as a classic script, after the React runtime.
// Copied in as source text, like pageShim. Each of the learner's files was
// compiled to CommonJS and wrapped in __practiceDefine; it runs on its first
// require(). Packages come from window.__practiceLibs (set by the runtime);
// `import './style.css'` adds that file's CSS to the page.
function moduleLoader(paths, css, entry, imports) {
  var defs = {};
  var cache = {};
  var libs = {};
  var own = function (obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); };
  var join = function (from, spec) {
    var parts = from.split('/').slice(0, -1);
    spec.split('/').forEach(function (p) { if (p === '..') parts.pop(); else if (p !== '.' && p !== '') parts.push(p); });
    return parts.join('/');
  };
  // ./App, ./App.jsx, ./App.js (what the compiler writes for ./App.tsx) and ./cards/index.js all find their file
  var find = function (base) {
    var stem = base.replace(/\.(jsx|tsx|js|ts|mjs)$/, '');
    var tries = [base, stem + '.jsx', stem + '.tsx', stem + '.js', stem + '.ts', base + '/index.jsx', base + '/index.tsx', base + '/index.js', base + '/index.ts'];
    for (var i = 0; i < tries.length; i += 1) if (paths.indexOf(tries[i]) !== -1) return tries[i];
    return null;
  };
  var load = function (path) {
    if (cache[path]) return cache[path].exports;
    var module = { exports: {} };
    cache[path] = module;
    defs[path].call(module.exports, function (spec) { return req(path, spec); }, module, module.exports);
    return module.exports;
  };
  var req = function (from, spec) {
    if (own(libs, spec)) return libs[spec];
    if (spec.charAt(0) === '.' || spec.charAt(0) === '/') {
      var base = spec.charAt(0) === '/' ? join('', spec.replace(/^\/(src\/)?/, '')) : join(from, spec);
      if (own(css, base)) {
        if (!document.querySelector('style[data-file="' + base + '"]')) {
          var tag = document.createElement('style');
          tag.setAttribute('data-file', base);
          tag.textContent = css[base];
          document.head.appendChild(tag);
        }
        return {};
      }
      var path = find(base);
      if (path && own(defs, path)) return load(path);
      throw notFound(from, spec, 'Check the file name: this page has ' + paths.join(', ') + '.');
    }
    throw notFound(from, spec, 'A practice page can import ' + Object.keys(libs).join(', ') + ' and its own files (./App.jsx).');
  };
  var notFound = function (from, spec, advice) {
    var err = new Error("Cannot find module '" + spec + "' imported in " + from + '. ' + advice);
    err.practiceFile = from;
    err.practiceLine = (imports[from] && imports[from][spec]) || 1;
    return err;
  };
  // createRoot reports the errors React catches while rendering to the practice console (with the
  // components they happened in), unless the page passes its own onUncaughtError
  var withReporting = function (client) {
    var copy = {};
    Object.keys(client).forEach(function (k) { copy[k] = client[k]; });
    var report = function (error, info) { window.__practiceReport(error, info && info.componentStack); };
    copy.createRoot = function (container, options) {
      return client.createRoot(container, Object.assign({ onUncaughtError: report }, options));
    };
    copy.hydrateRoot = function (container, children, options) {
      return client.hydrateRoot(container, children, Object.assign({ onUncaughtError: report }, options));
    };
    return copy;
  };
  window.__practiceDefine = function (path, fn) { defs[path] = fn; };
  // [file, compiled line] where a component is declared (function App / const App =), for errors that only name it
  window.__practiceFindComponent = function (name) {
    var re = new RegExp('^\\s*(?:export\\s+)?(?:(?:async\\s+)?function\\*?\\s+' + name + '\\b|(?:const|let|var)\\s+' + name + '\\s*=|class\\s+' + name + '\\b)');
    for (var i = 0; i < paths.length; i += 1) {
      if (!own(defs, paths[i])) continue;
      var lines = String(defs[paths[i]]).split('\n'); // line 0 is the wrapper's: line k is the file's line k
      for (var k = 1; k < lines.length; k += 1) if (re.test(lines[k])) return [paths[i], k];
    }
    return null;
  };
  window.__practiceStart = function () {
    if (!window.__practiceLibs) throw new Error('React did not load on this page. Press Run again, or reload the page.');
    Object.keys(window.__practiceLibs).forEach(function (k) { libs[k] = window.__practiceLibs[k]; });
    if (libs['react-dom/client']) libs['react-dom/client'] = withReporting(libs['react-dom/client']);
    load(entry);
  };
}

const MODULE_FILE = /\.(jsx|tsx|js|ts|mjs)$/;
const ENTRY_NAMES = ['main.jsx', 'main.tsx', 'index.jsx', 'index.tsx', 'main.js', 'main.ts', 'index.js', 'index.ts'];
const DEFAULT_REACT_HTML = '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div></body></html>';

/**
 * The entry file of a React page: the file index.html's <script src> names
 * (Vite's template: <script type="module" src="/src/main.jsx">), else
 * main.jsx, main.tsx, index.jsx ... else the first script file.
 */
export const reactEntry = (files) => {
  const modulePaths = Object.keys(files).filter((p) => MODULE_FILE.test(p));
  const htmlPath = Object.keys(files).find((p) => p === 'index.html') || Object.keys(files).find((p) => p.endsWith('.html'));
  for (const m of (htmlPath ? files[htmlPath] : '').matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)) {
    const name = m[1].replace(/^\.?\//, '').replace(/^src\//, '');
    if (modulePaths.includes(name)) return name;
  }
  return ENTRY_NAMES.find((p) => modulePaths.includes(p)) || modulePaths[0] || null;
};

const MODULES_SCRIPT = 'practice-modules.js';

const buildReactPage = ({ files, compiled, lineMaps, columnMaps, libs, htmlPath }) => {
  const modulePaths = Object.keys(files).filter((p) => MODULE_FILE.test(p));
  const css = Object.fromEntries(Object.keys(files).filter((p) => p.endsWith('.css')).map((p) => [p, files[p]]));
  const code = (path) => compiled[path] ?? '';
  const entry = reactEntry(files);
  let html = htmlPath ? files[htmlPath] : DEFAULT_REACT_HTML;
  html = html.replace(/<link\b[^>]*\bhref=["']([^"']+\.css)["'][^>]*>/gi, (tag, href) => {
    const name = href.replace(/^\.?\//, '');
    return name in files ? `<style data-file="${name}">\n${files[name]}\n</style>` : tag;
  });
  // The page's own <script src> for its files (Vite: the entry, type="module") is taken out, and the
  // modules go at the end of <body>: a module script waits until the page is parsed, wherever it is
  // (Vite's own index.html may load it from <head>, before <div id="root"> exists)
  html = html.replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (tag, before, src) => {
    const name = src.replace(/^\.?\//, '').replace(/^src\//, '');
    return modulePaths.includes(name) ? '' : tag;
  });
  const parts = libs.map((lib) => `<script>\n${escapeScript(lib)}\n</script>`);
  // One script, named practice-modules.js: a mark, the loader, then every
  // file, each wrapped, the wrapper on lines of its own. `ranges`
  // says which file and line each line of the script is. Browsers and jsdom
  // number the lines of an error stack differently (from the script, from the
  // page, or with an offset of their own), so the mark on line 2 records how
  // this page numbers them and the shim's locate() reads every stack the same
  // way. The loader comes before the files so its lines are never taken for a file's.
  const imports = {};
  const loader = `(${moduleLoader})(${JSON.stringify(modulePaths)}, ${JSON.stringify(css)}, ${JSON.stringify(entry)}, IMPORTS);\n`;
  const ranges = [];
  let block = `\nwindow.__practiceModulesMark = new Error().stack;\n${loader}`;
  let line = 2 + (loader.match(/\n/g) || []).length + 1; // the script's text starts with a newline, the mark is line 2
  for (const path of modulePaths) {
    const { code: text, shifts } = guardLoopsMapped(code(path), path);
    const lines = (text.match(/\n/g) || []).length + 1;
    // Where each require() is, so "Cannot find module" points at the import
    imports[path] = {};
    text.split('\n').forEach((l, i) => { for (const m of l.matchAll(/\brequire\("([^"]+)"\)/g)) imports[path][m[1]] ??= i + 1; });
    ranges.push({ path, rel: line + 1, relEnd: line + lines, map: lineMaps[path] || null, cols: columnMaps[path] || null, shifts: shifts.length ? shifts : null });
    block += `__practiceDefine(${JSON.stringify(path)}, function (require, module, exports) {\n${text}\n});\n`;
    line += lines + 2; // the wrapper's first and last lines
  }
  block = block.replace('IMPORTS);\n', () => `${JSON.stringify(imports)});\n`);
  parts.push(`<script data-modules="${MODULES_SCRIPT}">${escapeScript(block)}//# sourceURL=${MODULES_SCRIPT}\n</script>`);
  // If the browser couldn't read practice-modules.js, the shim has reported it: nothing to start
  if (entry) parts.push('<script>if (window.__practiceModulesMark) __practiceStart();</script>');
  // The block goes in last (see buildPage): nothing should search the runtime's text for tags
  html = /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, '%%PRACTICE_MODULES%%</body>') : `${html}%%PRACTICE_MODULES%%`;
  return { html, scripts: modulePaths, ranges, block: parts.join('\n') };
};

/**
 * A React page with syntax errors doesn't run (the compiler would emit
 * something, but not what the learner wrote). Returns the errors to report,
 * as the page would ({ text, file, line, tip }), or [] when it can run.
 */
export const syntaxErrors = (diagnostics) => diagnostics
  .filter((d) => d.kind === 'syntax' && d.category === 'error')
  .map((d) => ({ text: `SyntaxError: ${d.text}`, file: d.file, line: d.line, tip: d.tip }));

/**
 * files: the learner's sources ({ 'index.html', 'style.css', 'app.js' or 'app.ts' }).
 * compiled: JavaScript for .ts files ({ 'app.ts': '...' }).
 * Returns the full HTML for the preview frame.
 */
export const buildPage = ({ files, compiled = {}, lineMaps = {}, columnMaps = {}, storage = {}, web = {}, tips = [], runId = 0, role = 'view', react = false, libs = [] }) => {
  const compiledOrSource = (path) => (path.endsWith('.ts') ? compiled[path] ?? '' : files[path] ?? '');
  const htmlPath = Object.keys(files).find((p) => p === 'index.html') || Object.keys(files).find((p) => p.endsWith('.html'));
  let scriptFiles = [];
  const scriptFor = (src) => {
    const name = src.replace(/^\.?\//, '');
    const stem = name.replace(/\.(js|ts|mjs)$/, '');
    const path = [name, `${stem}.ts`, `${stem}.js`].find((p) => p in files);
    if (!path) return null;
    scriptFiles.push(path);
    return { path, code: `${guardLoops(compiledOrSource(path), path)}\n//# sourceURL=${path}` };
  };

  let html;
  let reactRanges = null;
  let reactBlock = null;
  if (react) {
    // libs: the React runtime's code, inlined (see the note in JsPractice.jsx)
    ({ html, scripts: scriptFiles, ranges: reactRanges, block: reactBlock } = buildReactPage({ files, compiled, lineMaps, columnMaps, libs, htmlPath }));
  } else {
    html = htmlPath ? files[htmlPath] : '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>';
    html = html.replace(/<link\b[^>]*\bhref=["']([^"']+\.css)["'][^>]*>/gi, (tag, href) => {
      const name = href.replace(/^\.?\//, '');
      return name in files ? `<style data-file="${name}">\n${files[name]}\n</style>` : tag;
    });
    html = html.replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (tag, before, src, after) => {
      const s = scriptFor(src);
      if (!s) return tag;
      const attrs = `${before} ${after}`.replace(/\s+/g, ' ').trim();
      return `<script ${attrs} data-file="${s.path}">\n${escapeScript(s.code)}\n</script>`;
    });
    if (!htmlPath) {
      for (const path of Object.keys(files).filter((p) => /\.(js|ts)$/.test(p))) {
        const s = scriptFor(path);
        html = html.replace('</body>', `<script data-file="${s.path}">\n${escapeScript(s.code)}\n</script></body>`);
      }
    }
  }

  const config = { storage, web, runId, role, persist: role === 'view', loopLimit: LOOP_LIMIT_MS, tips: tips.map(([re, tip]) => [re.source, tip]), ranges: reactRanges, modulesScript: MODULES_SCRIPT };
  const shim = `<script>(${pageShim})(${JSON.stringify(config).replace(/<\//g, '<\\/').replace(/<(s)(cript[\s/>])/gi, (m, s1, rest) => `<\\u00${s1.charCodeAt(0).toString(16)}${rest}`)}, ${inspect}, ${makeFakeFetch}, ${installLoopGuard}, ${makePresigner}, ${unguardColumn});</script>`;
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}\n${shim}`) : `${shim}\n${html}`;

  // Where each script starts in the final page, for errors that only know the page line
  const ranges = reactRanges || [];
  for (const m of reactRanges ? [] : html.matchAll(/<script[^>]*data-file="([^"]+)"[^>]*>\n/g)) {
    const start = html.slice(0, m.index + m[0].length).split('\n').length;
    const lines = (compiledOrSource(m[1]).match(/\n/g) || []).length + 1;
    ranges.push({ path: m[1], start, end: start + lines - 1, map: lineMaps[m[1]] || null });
  }
  if (!reactRanges) {
    const rangesTag = `<script>window.__practiceRanges = ${JSON.stringify(ranges)};</script>`;
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${rangesTag}</body>`) : `${html}${rangesTag}`;
  }
  if (reactBlock !== null) html = html.replace('%%PRACTICE_MODULES%%', () => reactBlock);
  return { html, scripts: scriptFiles };
};
