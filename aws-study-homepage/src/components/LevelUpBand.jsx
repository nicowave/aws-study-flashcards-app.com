import React from 'react';
import { LevelUpLockup } from './LevelUpLogo';
import GamepadScene from './GamepadScene';
import './LevelUpBand.css';

// The band under the hero: the Level Up Study Hub logo, one line on why it is here, and the gamepad scene.
// On a phone the scene is a small box; from 960 px it runs the full width of the page, and its messages tell
// what studying here leads to (GamepadScene: the longer lines join in a wide box).
//
// The hero's h1 stays the page's main headline and its Largest Contentful Paint: this heading is smaller and an
// h2, and the logo and the scene are drawn inline (SVG and canvas), never as images.
const LevelUpBand = () => (
  <section className="levelup-band" aria-labelledby="levelup-band-title">
    <div className="levelup-band-head">
      {/* Each size on whole pixels: the 28 px lettering on a phone, 44 px from 640 px (the style sheet picks) */}
      <LevelUpLockup height={28} className="levelup-band-logo levelup-band-logo--small" />
      <LevelUpLockup height={44} className="levelup-band-logo levelup-band-logo--large" />
      <h2 id="levelup-band-title" className="levelup-band-title">
        Level up your skills. Level up your career. <span className="levelup-band-fun highlight">Have fun doing it.</span>
      </h2>
    </div>
    <div className="levelup-band-stage">
      <GamepadScene className="levelup-band-scene" />
    </div>
  </section>
);

export default LevelUpBand;
