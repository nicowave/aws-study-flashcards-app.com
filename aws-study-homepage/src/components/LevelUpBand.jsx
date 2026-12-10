import React from 'react';
import GamepadScene from './GamepadScene';
import './LevelUpBand.css';

// The first thing on the home page, above the hero: one line on why Level Up is here, and the gamepad scene. The
// logo is not repeated here: the sticky header shows it on every screen (the owner's choice, 2026-12-10: a second,
// smaller copy right under it read as a duplicate). On a phone the scene is a square box; from 960 px it runs the
// full width of the page. Until the visitor's first press it plays itself (the attract mode: work problems squashed
// by the key that fixes them); then its messages tell what studying here leads to (GamepadScene: the longer lines
// join in a wide box).
//
// The line is a paragraph, not a heading: the hero's first headline stays the page's one h1, and the first heading a
// screen reader meets. It names the section instead. The page's Largest Contentful Paint stays text: the scene is
// drawn inline (SVG and canvas), never as images.
const LevelUpBand = () => (
  <section className="levelup-band" aria-labelledby="levelup-band-title">
    <div className="levelup-band-head">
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
