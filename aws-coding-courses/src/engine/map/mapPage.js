// The page a map step shows: the step's layers drawn with Leaflet in a
// sandboxed frame. The learner never edits this page, only the data files;
// the engine reads them first (mapFiles.js) and hands the page the parsed
// layers, so the page and the check always see the same data.
//
// Leaflet's code and CSS are inlined (as the React runtime is): the preview
// is a sandboxed frame with an opaque origin, where a script or image from
// the site would be cross-origin. That is also why points are drawn as
// circles: Leaflet's default marker is a PNG it finds by a relative address,
// which a srcdoc page cannot load (seen in the 2026-12-08 trial).
import { readMapFiles, layersOf, featuresOf, drawnLayers, MAP_DOCUMENT } from './mapFiles';
import { gridStats, reclassify, rampColor, CLASS_COLORS, UNMATCHED_COLOR } from './raster';
import { selectionsOf } from './selection';
import { classesOf } from './classify';

const escapeScript = (code) => code
  .replace(/<\/(script)/gi, '<\\/$1')
  .replace(/<(s)(cript[\s/>])/gi, (m, s1, rest) => `<\\x${s1.charCodeAt(0).toString(16)}${rest}`);

// Runs inside the page. Copied in as source text: it may only use its
// parameter, Leaflet's global L and the page's own globals.
function drawMap(config) {
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const notices = document.getElementById('notices');
  const notice = (text) => { const p = document.createElement('p'); p.textContent = text; notices.appendChild(p); notices.hidden = false; };
  config.notices.forEach(notice);

  const map = L.map('map', { zoomControl: true, attributionControl: true });
  window.__practiceMap = map;
  L.control.scale({ metric: true, imperial: true }).addTo(map);

  // The attribute table of one feature, as a GIS's Identify tool shows it
  const table = (layerName, props) => {
    const rows = Object.entries(props || {}).map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v === null ? 'NULL' : typeof v === 'object' ? JSON.stringify(v) : v)}</td></tr>`).join('');
    return `<div class="identify"><strong>${esc(layerName)}</strong>${rows ? `<table>${rows}</table>` : '<p>No attributes.</p>'}</div>`;
  };

  const drawn = [];
  // Painted bottom to top: the list is top layer first, so it is walked from the end
  for (const layer of config.layers.slice().reverse()) {
    try {
      const g = L.geoJSON(layer.data, {
        attribution: layer.attribution || undefined,
        // style applies to every layer, circle markers too: points get theirs here
        style: (feature) => {
          // A selected feature is yellow, as QGIS draws a selection
          if (feature.selected) return /Point$/.test(feature.geometry.type)
            ? { color: '#1f2937', weight: 2, fillColor: '#ffff00', fillOpacity: 1 }
            : { color: '#ffff00', weight: 3, fillColor: '#ffff00', fillOpacity: 0.5 };
          // A raster cell: its colour comes from its value; a NoData cell is clear but can still be selected
          if (feature.nodata) return { stroke: false, fillOpacity: 0 };
          // A graduated class: its range's colour, with a thin grey outline between areas
          if (feature.classFill) return /Point$/.test(feature.geometry.type)
            ? { color: '#ffffff', weight: 2, fillColor: feature.classFill, fillOpacity: 1 }
            : { color: '#4b5563', weight: 1, fillColor: feature.classFill, fillOpacity: 0.85 };
          if (feature.fill) return { color: feature.fill, weight: 0.5, opacity: 0.8, fillColor: feature.fill, fillOpacity: 0.8 }; // a hairline of the same colour hides the seams between cells
          return /Point$/.test(feature.geometry.type)
            ? { color: '#ffffff', weight: 2, fillColor: layer.color, fillOpacity: 1 }
            : { color: layer.color, weight: 2, fillOpacity: 0.35 };
        },
        pointToLayer: (feature, latlng) => L.circleMarker(latlng, { radius: 7 }),
        onEachFeature: (feature, l) => l.bindPopup(table(layer.name, feature.properties)),
      }).addTo(map);
      drawn.push({ name: layer.selectedCount === undefined ? layer.name : `${layer.name} (${layer.selectedCount} selected)`, color: layer.color, group: g, items: layer.legend || [], selected: layer.selectedCount });
    } catch (e) {
      notice(`${layer.file}: ${e.message === 'Invalid GeoJSON object.' ? 'this is JSON, but not GeoJSON (each feature needs a "type" and a "geometry").' : e.message}`);
    }
  }

  // Legend: the layers as the Layers panel lists them, top first
  const legend = L.control({ position: 'topright' });
  legend.onAdd = () => {
    const div = L.DomUtil.create('div', 'legend');
    const item = (i) => `<div class="legend-item"><span class="swatch" style="background:${esc(i.color)}"></span>${esc(i.label)}</div>`;
    div.innerHTML = (config.title ? `<strong>${esc(config.title)}</strong>` : '') + drawn.slice().reverse().map((d) => (d.items.length
      ? `<div>${esc(d.name)}</div>${d.items.map(item).join('')}`
      : `<div><span class="swatch" style="background:${esc(d.color)}"></span>${esc(d.name)}</div>`)).join('');
    return div;
  };
  if (drawn.length) legend.addTo(map);

  const bounds = L.latLngBounds([]);
  for (const d of drawn) { const b = d.group.getBounds(); if (b.isValid()) bounds.extend(b); }
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 17 });
  else map.setView([20, 0], 2);
  // Top layer first, as the legend and map.json list them
  window.__practiceLayers = drawn.slice().reverse().map((d) => ({ name: d.name, features: d.group.getLayers().length, ...(d.selected === undefined ? {} : { selected: d.selected }) }));
}

const PAGE_CSS = `
html, body { margin: 0; height: 100%; font: 14px/1.4 system-ui, sans-serif; }
#map { position: absolute; inset: 0; background: #e8eef3; }
#notices { position: absolute; z-index: 1000; left: 8px; right: 8px; bottom: 28px; background: #fff4e5; border: 1px solid #c2410c; border-radius: 6px; padding: 4px 10px; color: #7c2d12; }
#notices p { margin: 4px 0; }
.legend { background: #fff; padding: 6px 10px; border-radius: 6px; box-shadow: 0 1px 4px rgba(0,0,0,.3); }
.legend strong { display: block; margin-bottom: 2px; }
.legend-item { padding-left: 10px; font-size: 13px; }
.swatch { display: inline-block; width: 12px; height: 12px; margin-right: 6px; border-radius: 2px; vertical-align: -1px; }
.identify table { border-collapse: collapse; margin-top: 4px; }
.identify th, .identify td { border-top: 1px solid #ddd; padding: 2px 6px; text-align: left; font-weight: normal; }
.identify th { color: #555; }
`;

const positions = (c, out = []) => { if (typeof c?.[0] === 'number') out.push(c); else if (Array.isArray(c)) c.forEach((x) => positions(x, out)); return out; };
/** Every position a longitude and latitude? (A geometry Leaflet can place.) */
const onEarth = (g) => (g.type === 'GeometryCollection' ? (g.geometries || []).every(onEarth) : positions(g.coordinates).every(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 90));

const fmt = (n) => (n === null ? '–' : String(Math.round(n * 10) / 10));

// Colours a raster layer's cells (in the grid's order) and makes its legend: a ramp
// from the lowest to the highest value, or one colour per row of its reclass table
const paintRaster = (layer, grid, features, notices) => {
  const { min, max } = gridStats(grid);
  if (layer.reclass) {
    const { classOf, unmatched } = reclassify(grid, layer.reclass);
    const rowOf = (v) => layer.reclass.findIndex((r) => r[2] === classOf(v));
    for (const f of features) {
      const v = f.properties.value;
      if (v === null) { f.nodata = true; continue; }
      const k = classOf(v);
      f.properties = { ...f.properties, class: k === undefined ? null : k };
      f.fill = k === undefined ? UNMATCHED_COLOR : CLASS_COLORS[rowOf(v) % CLASS_COLORS.length];
    }
    if (unmatched) notices.push(`${layer.file}: ${unmatched} cell${unmatched > 1 ? 's' : ''} fell in no range of the reclass table, so ${unmatched > 1 ? 'they keep their' : 'it keeps its'} original value (grey), as QGIS's Reclassify by table does by default.`);
    const legend = layer.reclass.map((r, i) => ({ color: CLASS_COLORS[i % CLASS_COLORS.length], label: `${r[0] === null ? '−∞' : r[0]} < value ≤ ${r[1] === null ? '∞' : r[1]}: ${r[2]}` }));
    return { legend: unmatched ? [...legend, { color: UNMATCHED_COLOR, label: 'In no range: kept as it was' }] : legend };
  }
  for (const f of features) {
    const v = f.properties.value;
    if (v === null) f.nodata = true;
    else f.fill = rampColor(v, min, max);
  }
  return { legend: [{ color: `linear-gradient(90deg, ${rampColor(0, 0, 1)}, ${rampColor(0.5, 0, 1)}, ${rampColor(1, 0, 1)})`, label: `${fmt(min)} to ${fmt(max)}` }] };
};

// Colours a classified layer's features (in place, by index) and makes its legend: one
// line per range. As in QGIS, a feature whose value is NULL or in no range is not drawn
const paintClasses = (layer, found, features, notices) => {
  const { ranges } = layer.classify;
  const left = [];
  found.forEach(({ value, range }, i) => {
    if (!features[i]) return;
    if (range === null) { features[i] = { ...features[i], unclassed: true }; left.push({ i, value }); return; }
    features[i] = { ...features[i], classFill: ranges[range][2] };
  });
  const name = (i) => features[i]?.properties?.name ?? `feature ${i + 1}`;
  const nulls = left.filter((x) => x.value === null);
  const outside = left.filter((x) => x.value !== null);
  if (outside.length) notices.push(`${layer.file}: ${outside.map((x) => `${name(x.i)} (${fmt(x.value)})`).join(', ')} ${outside.length > 1 ? 'are' : 'is'} in no range of "classify", so ${outside.length > 1 ? 'they are' : 'it is'} not drawn, as in QGIS's Graduated renderer.`);
  if (nulls.length) notices.push(`${layer.file}: ${nulls.map((x) => name(x.i)).join(', ')} ${nulls.length > 1 ? 'have' : 'has'} a NULL value, so ${nulls.length > 1 ? 'they are' : 'it is'} not drawn, as in QGIS.`);
  return { legend: ranges.map(([lo, hi, color]) => ({ color, label: `${fmt(lo)} – ${fmt(hi)}` })) };
};

/**
 * The whole page for a map step's preview.
 * files: { path: text }; leaflet: { js, css } (the runtime's text).
 */
export const buildMapPage = ({ files, leaflet }) => {
  const { data, errors } = readMapFiles(files);
  const { title, layers, problems } = layersOf(files, data);
  const drawn = drawnLayers(data, layers);
  const { selected, problems: selectProblems } = selectionsOf(layers, drawn);
  const { classes, problems: classProblems } = classesOf(layers, drawn);
  const notices = [
    ...errors.map((e) => `${e.file}${e.line ? `, line ${e.line}` : ''}: ${e.message}`),
    ...problems,
    ...selectProblems,
    ...classProblems,
  ];
  // Leaflet skips what it can't draw without a word: say it instead
  for (const l of layers) {
    const value = data[l.file];
    const features = featuresOf(value);
    if (!features.length && !(value && value.type === 'FeatureCollection' && Array.isArray(value.features))) {
      notices.push(`${l.file}: this is JSON, but not GeoJSON (it needs "type": "FeatureCollection", a Feature or a geometry).`);
      continue;
    }
    const missing = features.map((f, i) => (f && f.geometry && typeof f.geometry === 'object' && f.geometry.type ? null : i + 1)).filter(Boolean);
    if (missing.length) notices.push(`${l.file}: feature${missing.length > 1 ? 's' : ''} ${missing.join(', ')} ha${missing.length > 1 ? 've' : 's'} no "geometry", so ${missing.length > 1 ? 'they aren\'t' : 'it isn\'t'} drawn.`);
    // Numbers in metres or feet read as degrees: Leaflet can't place them, so say why instead
    const off = featuresOf(drawn[l.file]).map((f, i) => (f?.geometry?.type && !onEarth(f.geometry) ? i + 1 : null)).filter(Boolean);
    if (off.length) notices.push(`${l.file}: feature${off.length > 1 ? 's' : ''} ${off.join(', ')} ha${off.length > 1 ? 've' : 's'} coordinates outside longitude -180 to 180 and latitude -90 to 90, so ${off.length > 1 ? 'they aren\'t' : 'it isn\'t'} drawn. Are they metres or feet? Then the layer needs its "crs" in ${MAP_DOCUMENT}.`);
  }
  const config = {
    title,
    notices,
    layers: layers.map((l) => {
      const all = featuresOf(drawn[l.file]);
      // Selected features are marked before any are left out, so indexes match the check's
      if (selected[l.file]) for (const i of selected[l.file]) all[i] = { ...all[i], selected: true };
      const out = { ...l };
      if (classes[l.file]) Object.assign(out, paintClasses(l, classes[l.file], all, notices));
      const features = all.filter((f) => f && f.geometry && f.geometry.type && onEarth(f.geometry) && !f.unclassed);
      out.data = { type: 'FeatureCollection', features };
      if (l.raster) Object.assign(out, paintRaster(l, data[l.file], features, notices));
      if (selected[l.file]) out.selectedCount = selected[l.file].length;
      return out;
    }),
  };
  const json = JSON.stringify(config).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>${leaflet.css}</style>
<style>${PAGE_CSS}</style>
<script>${escapeScript(leaflet.js)}</script>
</head><body><div id="map" role="region" aria-label="Map preview"></div><div id="notices" role="status" hidden></div>
<script>(${drawMap})(${json});</script>
</body></html>`;
};
