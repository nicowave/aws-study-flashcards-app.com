import React from 'react';
import { LevelUpLockup } from './LevelUpLogo';
import GamepadScene from './GamepadScene';
import './LevelUpBand.css';

// The first thing on the home page, above the hero: the Level Up Study Hub logo, one line on why it is here, and
// the gamepad scene. On a phone the scene is a small box; from 960 px it runs the full width of the page. Until the
// visitor's first press it plays itself (the attract mode: work problems squashed by the key that fixes them); then its
// messages tell what studying here leads to (GamepadScene: the longer lines join in a wide box).
//
// The line is a paragraph, not a heading: the hero's AWS headline stays the page's one h1, and the first heading a
// screen reader meets. It names the section instead. The page's Largest Contentful Paint stays text: the logo and
// the scene are drawn inline (SVG and canvas), never as images.
const LevelUpBand = () => (
  <section className="levelup-band" aria-labelledby="levelup-band-title">
    <div className="levelup-band-head">
      {/* Each size on whole pixels: the 28 px lettering on a phone, 44 px from 640 px (the style sheet picks) */}
      <LevelUpLockup height={28} className="levelup-band-logo levelup-band-logo--small" />
      <LevelUpLockup height={44} className="levelup-band-logo levelup-band-logo--large" />
      <p id="levelup-band-title" className="levelup-band-title">
        Level up your skills. Level up your career. <span className="levelup-band-fun highlight">Have fun doing it.</span>
      </p>
    </div>
    <div className="levelup-band-stage">
      <GamepadScene className="levelup-band-scene" />
    </div>
  </section>
);

export default LevelUpBand;
