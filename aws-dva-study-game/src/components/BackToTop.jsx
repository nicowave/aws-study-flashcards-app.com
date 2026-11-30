// "Back to top": a button fixed at the bottom right of every page, on phones and desktops.
// Its icon is the Level Up mark, the U with the arrow going up.
//
// Why it is more than a link to #top:
// - it only shows once the visitor has scrolled down, so short pages never get it;
// - it steps aside while someone types (on a phone the keyboard leaves little room, and the
//   practice terminal's input line is at the bottom) and whenever a control that stays put on
//   screen (a dialog, a banner, a bottom bar) is under it, so it never covers one;
// - the scroll is smooth, or instant when the visitor asked for less motion;
// - keyboard focus moves to the top with the page, instead of staying on a button that goes away.
//
// Shared: this file, BackToTop.css and BackToTop.test.jsx are the same in every app (see LevelUpLogo.jsx).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LevelUpMark } from './LevelUpLogo';
import './BackToTop.css';

const SHOW_AFTER = 400; // pixels scrolled before the button shows

const wantsLessMotion = () => {
  try {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
};

const NOT_TEXT = new Set(['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'file', 'color', 'image']);
const isTyping = (el) => Boolean(el) && (
  el.tagName === 'TEXTAREA'
  || el.isContentEditable === true
  || (el.tagName === 'INPUT' && !NOT_TEXT.has(el.type))
);

// True when something that stays put on screen (position fixed or sticky) can be clicked where the
// button is. Asked at the button's centre and corners; elements that let clicks through don't count.
const overFixedControl = (button) => {
  if (typeof document.elementsFromPoint !== 'function') return false;
  const box = button.getBoundingClientRect();
  if (!box.width || !box.height) return false;
  const points = [
    [box.left + box.width / 2, box.top + box.height / 2],
    [box.left + 2, box.top + 2], [box.right - 2, box.top + 2],
    [box.left + 2, box.bottom - 2], [box.right - 2, box.bottom - 2],
  ];
  for (const [x, y] of points) {
    for (const el of document.elementsFromPoint(x, y) || []) {
      if (el === button || button.contains(el)) continue;
      for (let node = el; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
        const { position } = window.getComputedStyle(node);
        if (position === 'fixed' || position === 'sticky') return true;
      }
    }
  }
  return false;
};

const BackToTop = ({ label = 'Back to top', showAfter = SHOW_AFTER, onBeforeScroll }) => {
  const [scrolled, setScrolled] = useState(false);
  const [aside, setAside] = useState(false);
  const button = useRef(null);

  const look = useCallback(() => {
    setScrolled(window.scrollY > showAfter);
    setAside(isTyping(document.activeElement) || (button.current ? overFixedControl(button.current) : false));
  }, [showAfter]);

  useEffect(() => {
    // At most one look per frame, however many scroll events arrive
    const nextFrame = window.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
    const cancelFrame = window.cancelAnimationFrame || clearTimeout;
    let frame = 0;
    const soon = () => {
      if (frame) return;
      frame = nextFrame(() => { frame = 0; look(); });
    };
    look();
    window.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', soon);
    document.addEventListener('focusin', soon);
    document.addEventListener('focusout', soon);
    return () => {
      if (frame) cancelFrame(frame);
      window.removeEventListener('scroll', soon);
      window.removeEventListener('resize', soon);
      document.removeEventListener('focusin', soon);
      document.removeEventListener('focusout', soon);
    };
  }, [look]);

  // The button only has a place on screen once it is drawn: look again then
  useEffect(() => { if (scrolled) look(); }, [scrolled, look]);

  const toTop = () => {
    onBeforeScroll?.();
    // Continue from the top: the first link or button of the page takes the focus, without a jump
    const first = [...document.querySelectorAll('a[href], button:not([disabled])')].find((el) => el !== button.current);
    try { first?.focus({ preventScroll: true }); } catch { /* an old browser without the option: focus stays */ }
    try {
      window.scrollTo({ top: 0, left: 0, behavior: wantsLessMotion() ? 'instant' : 'smooth' });
    } catch {
      window.scrollTo(0, 0);
    }
  };

  if (!scrolled || typeof document === 'undefined') return null;
  // On <body>, so no app's layout (a transformed or clipped container) can move or cut it
  return createPortal(
    <button
      type="button"
      ref={button}
      className="back-to-top"
      aria-label={label}
      title={label}
      onClick={toTop}
      style={aside ? { visibility: 'hidden' } : undefined}
    >
      <LevelUpMark size={28} />
    </button>,
    document.body,
  );
};

export default BackToTop;
