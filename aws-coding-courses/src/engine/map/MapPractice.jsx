// The practice area of a map step (runtime: 'map'): editors for the step's
// data files (GeoJSON layers and map.json, the map document) and a map that
// draws them with Leaflet in a sandboxed frame. "Show on the map" redraws the
// map and runs the step's check on the same parsed data (mapCheckArgs).
// Clicking a feature on the map shows its attributes, as a GIS's Identify tool does.
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import Editor, { savedFile } from '../steps/Editor';
import { TaskBox, useVerdict } from '../steps/TaskBox';
import { buildMapPage } from './mapPage';
import { mapCheckArgs } from './mapFiles';
import { loadLeaflet } from './leafletAssets';

export const MapPracticeArea = forwardRef(({ step, storageId, done, onDone }, ref) => {
  const [page, setPage] = useState(null);
  const [status, setStatus] = useState({ errors: [], problems: [], loading: true, failed: null });
  const texts = useRef({});
  const seq = useRef(0);
  const { feedback, judge, passed } = useVerdict(step, done, onDone);

  // Hidden files (hidden: true) still reach the map and the check
  useMemo(() => {
    texts.current = {};
    for (const f of step.files || []) texts.current[f.path] = f.hidden ? f.starter ?? '' : savedFile(storageId, f);
  }, [step, storageId]);
  const writers = useMemo(() => Object.fromEntries((step.files || []).map((f) => [f.path, (text) => { texts.current[f.path] = text; }])), [step]);

  // quiet: the automatic draw when the step opens can pass a task but never says "not yet"
  const show = useCallback(async ({ quiet = false } = {}) => {
    const files = { ...texts.current };
    const args = mapCheckArgs(files);
    setStatus({ errors: args.errors, problems: args.problems, loading: true, failed: null });
    judge(args, { quiet });
    const id = ++seq.current;
    try {
      const leaflet = await loadLeaflet();
      if (id !== seq.current) return;
      setPage({ id, html: buildMapPage({ files, leaflet }) });
      setStatus((s) => ({ ...s, loading: false }));
    } catch (e) {
      if (id === seq.current) setStatus((s) => ({ ...s, loading: false, failed: e.reload ? `${e.message} Reload the page to get the latest version.` : e.message }));
    }
  }, [judge]);

  useEffect(() => { show({ quiet: true }); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  useImperativeHandle(ref, () => ({ run: () => show() }), [show]);

  const notes = [
    ...status.errors.map((e) => `${e.file}${e.line ? `, line ${e.line}` : ''}: ${e.message}`),
    ...status.problems,
  ];

  return (
    <div className="practice">
      <TaskBox step={step} passed={passed} feedback={feedback} onRun={() => show()} />
      {/* One "Show on the map" for the whole step (it draws every file): the editors keep Ctrl/⌘ + Enter */}
      {(step.files || []).filter((f) => !f.hidden).map((f) => (
        <Editor key={f.path} file={f} storageId={storageId} onChange={writers[f.path]} onRun={() => show()} />
      ))}
      <div className="web-preview map-preview">
        <div className="web-preview-bar">
          <span className="web-preview-title">Map preview</span>
          <button type="button" className="code-btn run-code" onClick={() => show()}>▶ Show on the map</button>
        </div>
        {status.failed
          ? <p className="map-failed" role="alert">{status.failed}</p>
          : page && <iframe key={page.id} title="Map preview: select a feature to see its attributes" sandbox="allow-scripts" srcDoc={page.html} />}
      </div>
      <div className="map-notes" role="status" aria-live="polite">
        {notes.length > 0 && <ul>{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      </div>
    </div>
  );
});
