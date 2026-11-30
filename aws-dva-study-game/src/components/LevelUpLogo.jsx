// The Level Up Study Hub logo, and the link that carries it: in every app the logo goes to the
// Study Hub home page.
//
// Shared: this file, LevelUpLogo.css, LevelUpLogo.test.jsx and levelUpArt.js (the drawing, written by
// scripts/build-brand.mjs) are the same in every app: the hub, the four games, the courses and
// Dev Track. Change one, copy to all; scripts/build-brand.test.mjs fails when they differ.
//
// The mark is pixel art. Pixel art scaled by an odd factor smears, so it comes in three drawings (big, s32,
// s16) and every use picks one and a whole-number zoom, the way scripts/brand-pixels.mjs does
// (LevelUpLogo.test.jsx holds the two to the same answers).
import React, { useId } from 'react';
import { MARK, WORDMARK } from './levelUpArt';
import { onThisName } from '../config/auth.config';
import './LevelUpLogo.css';

// Written with the old name; onThisName() keeps a visitor on the name they opened, and its sign-in.
export const HUB_HOME = 'https://aws-study-flashcards-app.com';

const sprites = MARK.order.map((name) => ({ name, ...MARK.sprites[name] }));
const r4 = (x) => +x.toFixed(4);

// For a box of `size` px: each drawing's largest zoom that fits; among those within 12% of the biggest,
// the least zoom (the finest drawing) wins.
export const markFor = (size) => {
  const fits = sprites
    .map((s) => ({ s, k: Math.floor(size / Math.max(s.w, s.h)) }))
    .filter(({ k }) => k >= 1)
    .map((f) => ({ ...f, px: Math.max(f.s.w, f.s.h) * f.k }));
  if (!fits.length) return { sprite: MARK.sprites.s16, name: 's16', k: 1 };
  const max = Math.max(...fits.map((f) => f.px));
  const best = fits.filter((f) => f.px >= 0.88 * max).sort((a, b) => a.k - b.k || b.px - a.px)[0];
  return { sprite: best.s, name: best.s.name, k: best.k };
};

// For letters `height` px tall: the drawing and zoom whose U is closest to the capitals (a chunkier zoom or a
// coarser drawing must be clearly closer to win), and where the mark and the lettering go, in lockup units.
// The mark stands on the baseline, its arrow above the letters; the box is cut to whole pixels.
export const lockupFor = (height) => {
  const L = WORDMARK.lettering, p = height / 84, cap = (L.baseline - L.capTop) * p;
  let best = null;
  for (const s of sprites) for (let k = 1; k <= 8; k++) {
    const d = Math.abs(s.uRows * k - cap) + 1.5 * (k - 1);
    if (!best || d < best.d - 0.5) best = { s, k, d };
  }
  const { s, k } = best, u = k / p;
  const top = L.baseline - s.colourRows * u, left = L.lLeft - L.armGap - (s.armRight + s.shadow) * u;
  const width = Math.ceil((L.right - left) * p), boxHeight = Math.ceil((L.bottom - top) * p);
  return { sprite: s, name: s.name, k, u, top, left, width, height: boxHeight, viewBox: [left, top, width / p, boxHeight / p].map(r4).join(' ') };
};

// The pixels: the shadow first, then one group per colour band from the foot to the tip (lu-step-0 to -5),
// which the hover animation lights one by one
const Pixels = ({ sprite }) => {
  const rect = ([x, y, w, h, ch]) => <rect key={`${x},${y},${ch}`} x={x} y={y} width={w} height={h} fill={MARK.colors[ch]} />;
  return (
    <>
      {sprite.rects.filter((r) => r[4] === 'z').map(rect)}
      {MARK.bands.map((ch, i) => (
        <g key={ch} className={`lu-step lu-step-${i}`}>{sprite.rects.filter((r) => r[4] === ch).map(rect)}</g>
      ))}
    </>
  );
};

const a11y = (title) => (title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true });

// A drawing on its own, k screen pixels per pixel
const MarkSvg = ({ sprite, k, title, className = '' }) => (
  <svg
    className={`lu-mark ${className}`.trim()}
    viewBox={`0 0 ${sprite.w} ${sprite.h}`}
    width={sprite.w * k}
    height={sprite.h * k}
    shapeRendering="crispEdges"
    focusable="false"
    {...a11y(title)}
  >
    <Pixels sprite={sprite} />
  </svg>
);

// The mark alone: the U whose right arm climbs to an arrowhead, as big as fits in `size` on whole pixels.
// Decorative unless it gets a title.
export const LevelUpMark = ({ size = 32, title, className = '' }) => {
  const { sprite, k } = markFor(size);
  return <MarkSvg sprite={sprite} k={k} title={title} className={className} />;
};

// The mark and "Level Up" (in the colour run) "Study Hub" (in white) as one drawing, the same as the
// lockup files; `height` is the letters' height. Decorative unless it gets a title. Two logos on one page
// must not share a gradient id, so each takes its own from React.
export const LevelUpLockup = ({ height = 28, title, className = '' }) => {
  const id = `lu-word-${useId().replace(/:/g, '')}`;
  const box = lockupFor(height), s = box.sprite, g = WORDMARK.gradient;
  return (
    <svg className={`lu-lockup ${className}`.trim()} viewBox={box.viewBox} width={box.width} height={box.height} focusable="false" {...a11y(title)}>
      <svg
        className="lu-mark"
        x={r4(box.left)}
        y={r4(box.top)}
        width={r4(s.w * box.u)}
        height={r4(s.h * box.u)}
        viewBox={`0 0 ${s.w} ${s.h}`}
        shapeRendering="crispEdges"
        overflow="visible"
      >
        <Pixels sprite={s} />
      </svg>
      <g className="lu-word">
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={g.x1} y1="0" x2={g.x2} y2="0">
            {g.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        </defs>
        <path fill={`url(#${id})`} d={WORDMARK.levelUp} />
        <path fill={WORDMARK.ink} d={WORDMARK.studyHub} />
      </g>
    </svg>
  );
};

/**
 * The logo as a link to the Study Hub home page. `height` is the height of the letters; the arrow rises above
 * them and the shadow hangs below, so the whole logo is a few pixels taller.
 * - wordmark: true (mark + lettering), 'wide' (lettering only when there is room for it), false (mark only)
 * - onLight: on a light page the logo sits on its own dark plate, because its lettering is white
 * - href: only the hub passes one (its own front door); every other app gets the hub through onThisName()
 */
const LevelUpLogo = ({ height = 28, wordmark = true, onLight = false, href, onClick, label = 'Level Up Study Hub home', className = '' }) => {
  const classes = ['lu-logo', wordmark === 'wide' && 'lu-logo--word-wide', onLight && 'lu-logo--on-light', className].filter(Boolean).join(' ');
  // The mark alone is the same drawing as in the lockup, so dropping the lettering on a phone keeps its size
  const alone = () => { const { sprite, k } = lockupFor(height); return <MarkSvg sprite={sprite} k={k} className="lu-mark-alone" />; };
  return (
    <a className={classes} href={href ?? onThisName(HUB_HOME)} onClick={onClick} aria-label={label}>
      {wordmark ? <LevelUpLockup height={height} /> : alone()}
      {wordmark === 'wide' && alone()}
    </a>
  );
};

export default LevelUpLogo;
