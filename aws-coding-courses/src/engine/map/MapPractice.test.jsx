// @vitest-environment jsdom
// The map step's practice area: the check gets the parsed data when the step
// opens (quietly) and on "Show on the map"; unreadable files are listed under
// the map; the map page is a sandboxed frame without same-origin.
import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, cleanup, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('./leafletAssets', () => ({ loadLeaflet: () => Promise.resolve({ js: '/* leaflet */', css: '' }) }));
const { MapPracticeArea } = await import('./MapPractice');

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const POINT = '{ "type": "Feature", "properties": { "name": "Library" }, "geometry": { "type": "Point", "coordinates": [-77.03, 38.89] } }';

const stepWith = (starter, check) => ({
  id: 'add-library', kind: 'try', runtime: 'map', task: 'Add the library.', scenario: {}, solution: POINT,
  files: [{ path: 'places.geojson', starter }],
  check,
});

describe('MapPracticeArea', () => {
  it('runs the check on the parsed data, quietly when the step opens', async () => {
    const check = vi.fn(({ data }) => (data['places.geojson']?.geometry ? true : 'Add the library as a point.'));
    render(<MapPracticeArea step={stepWith('{}', check)} storageId="s1" done={false} onDone={() => {}} />);
    await waitFor(() => expect(check).toHaveBeenCalled());
    expect(check.mock.calls[0][0]).toMatchObject({ kind: 'run', data: { 'places.geojson': {} }, errors: [] });
    expect(screen.queryByText('Add the library as a point.')).toBe(null); // the automatic run never says "not yet"
    fireEvent.click(screen.getByRole('button', { name: /Show on the map/ })); // one button for the whole step
    await screen.findByText('Add the library as a point.');
  });

  it('passes with the right data, and draws it in a sandboxed frame', async () => {
    const onDone = vi.fn();
    const check = ({ data }) => (data['places.geojson']?.geometry?.type === 'Point' ? true : 'no');
    const { container } = render(<MapPracticeArea step={stepWith(POINT, check)} storageId="s2" done={false} onDone={onDone} />);
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    const frame = await waitFor(() => { const f = container.querySelector('iframe'); if (!f) throw new Error('no frame yet'); return f; });
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts');
    expect(frame.getAttribute('srcdoc')).toContain('Library');
  });

  it('lists a file it can\'t read, with its line', async () => {
    render(<MapPracticeArea step={stepWith('{\n  "type": "Feature",\n}', () => 'no')} storageId="s3" done={false} onDone={() => {}} />);
    await screen.findByText(/places\.geojson, line 2: A comma before a closing \} : JSON allows no comma after the last item/);
  });
});
