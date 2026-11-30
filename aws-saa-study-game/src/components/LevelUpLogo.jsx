// The Level Up Study Hub logo, and the link that carries it: in every app the logo goes to the
// Study Hub home page.
//
// Shared: this file, LevelUpLogo.css, LevelUpLogo.test.jsx and levelUpArt.js (the drawing, written by
// scripts/build-brand.mjs) are the same in every app: the hub, the four games, the courses and
// Dev Track. Change one, copy to all; scripts/build-brand.test.mjs fails when they differ.
import React, { useId } from 'react';
import { MARK, WORDMARK } from './levelUpArt';
import { onThisName } from '../config/auth.config';
import './LevelUpLogo.css';

// Written with the old name; onThisName() keeps a visitor on the name they opened, and its sign-in.
export const HUB_HOME = 'https://aws-study-flashcards-app.com';

const Stops = ({ stops }) => stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />);

// The mark alone: the U whose right arm climbs to an arrowhead. Decorative unless it gets a title.
// Two logos on one page must not share a gradient id, so each takes its own from React.
export const LevelUpMark = ({ size = 32, title, className = '' }) => {
  const id = `lu-run-${useId().replace(/:/g, '')}`;
  const g = MARK.gradient;
  return (
    <svg
      className={`lu-mark ${className}`.trim()}
      viewBox="6 6 84 84"
      width={size}
      height={size}
      focusable="false"
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
          <Stops stops={g.stops} />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d={MARK.base} />
      {MARK.steps.map((step, i) => (
        <path key={step.d} className={`lu-step lu-step-${i}`} fill={step.fill} d={step.d} />
      ))}
    </svg>
  );
};

// "Level Up" in the colour run, "Study Hub" in white: the lettering of the lockup, as outlines.
const Wordmark = ({ height }) => {
  const id = `lu-word-${useId().replace(/:/g, '')}`;
  const g = WORDMARK.gradient;
  const [, , width, drawn] = WORDMARK.viewBox.split(' ').map(Number);
  return (
    <svg className="lu-word" viewBox={WORDMARK.viewBox} width={(height * width) / drawn} height={height} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={g.x1} y1="0" x2={g.x2} y2="0">
          <Stops stops={g.stops} />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d={WORDMARK.levelUp} />
      <path fill={WORDMARK.ink} d={WORDMARK.studyHub} />
    </svg>
  );
};

/**
 * The logo as a link to the Study Hub home page.
 * - wordmark: true (mark + lettering), 'wide' (lettering only when there is room for it), false (mark only)
 * - onLight: on a light page the logo sits on its own dark plate, because its lettering is white
 * - href: only the hub passes one (its own front door); every other app gets the hub through onThisName()
 */
const LevelUpLogo = ({ height = 28, wordmark = true, onLight = false, href, onClick, label = 'Level Up Study Hub home', className = '' }) => {
  const classes = ['lu-logo', wordmark === 'wide' && 'lu-logo--word-wide', onLight && 'lu-logo--on-light', className].filter(Boolean).join(' ');
  return (
    <a className={classes} href={href ?? onThisName(HUB_HOME)} onClick={onClick} aria-label={label} style={{ '--lu-logo-h': `${height}px` }}>
      <LevelUpMark size={height} />
      {wordmark && <Wordmark height={height} />}
    </a>
  );
};

export default LevelUpLogo;
