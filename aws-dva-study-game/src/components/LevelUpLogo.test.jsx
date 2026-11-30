// @vitest-environment jsdom
// Shared: the same file in every app (see LevelUpLogo.jsx). It brings its own clean-up and uses no
// extra matchers, so it also runs in the courses app, whose other tests have no browser set up.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import LevelUpLogo, { LevelUpLockup, LevelUpMark, HUB_HOME, lockupFor, markFor } from './LevelUpLogo';
import { MARK, SIZES } from './levelUpArt';

// onThisName() moves a link onto the name the page was opened on. Pretend it moves both Study Hub
// names to a third one: a link that comes out on that name can only have gone through it.
vi.mock('../config/auth.config', async (importOriginal) => ({
  ...(await importOriginal()),
  onThisName: (url) => url.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'third.example'),
}));

afterEach(cleanup);

const numbers = (el, ...names) => names.map((name) => Number(el.getAttribute(name)));

describe('LevelUpLogo: the logo goes to the Study Hub home page', () => {
  it('links to the hub, on the name the page was opened on', () => {
    render(<LevelUpLogo />);
    const link = screen.getByRole('link', { name: 'Level Up Study Hub home' });
    expect(HUB_HOME).toMatch(/^https:\/\/(aws-study-flashcards-app|levelupstudyhub)\.com$/);
    expect(link.getAttribute('href')).toBe('https://third.example');
  });

  it('takes another label (a course in Spanish) and another address (the hub itself)', () => {
    render(<LevelUpLogo label="Inicio de Level Up Study Hub" href="/" />);
    expect(screen.getByRole('link', { name: 'Inicio de Level Up Study Hub' }).getAttribute('href')).toBe('/');
  });

  it('is one drawing of the mark and the lettering, hidden from screen readers: the link has the name', () => {
    const { container } = render(<LevelUpLogo />);
    const [lockup, ...more] = container.querySelectorAll('a > svg');
    expect(more).toHaveLength(0);
    expect(lockup.getAttribute('class')).toBe('lu-lockup');
    expect(lockup.getAttribute('aria-hidden')).toBe('true');
    expect(lockup.querySelector('svg.lu-mark')).not.toBeNull();
    expect(lockup.querySelectorAll('.lu-word path')).toHaveLength(2);
  });

  it('can be the mark alone, or drop the lettering only where there is no room', () => {
    const { container, rerender } = render(<LevelUpLogo wordmark={false} />);
    expect(container.querySelector('.lu-word')).toBeNull();
    expect(container.querySelector('a > svg.lu-mark')).not.toBeNull();
    rerender(<LevelUpLogo wordmark="wide" />);
    // Both are drawn; the style sheet shows the mark alone on a phone
    expect(container.querySelector('.lu-lockup .lu-word')).not.toBeNull();
    expect(container.querySelector('a > svg.lu-mark-alone')).not.toBeNull();
    expect(screen.getByRole('link').className).toContain('lu-logo--word-wide');
  });

  it('keeps the mark the same size when the lettering goes', () => {
    const { container } = render(<LevelUpLogo height={24} wordmark="wide" />);
    const inLockup = container.querySelector('.lu-lockup svg.lu-mark'), alone = container.querySelector('svg.lu-mark-alone');
    expect(inLockup.getAttribute('viewBox')).toBe(alone.getAttribute('viewBox'));
  });

  it('sits on a dark plate on a light page', () => {
    render(<LevelUpLogo onLight />);
    expect(screen.getByRole('link').className).toContain('lu-logo--on-light');
  });

  it('runs the click handler it is given', () => {
    const onClick = vi.fn((e) => e.preventDefault());
    render(<LevelUpLogo onClick={onClick} />);
    screen.getByRole('link').click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('gives every copy on a page its own gradient for the lettering', () => {
    const { container } = render(<><LevelUpLogo /><LevelUpLogo /></>);
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id);
    expect(new Set(ids).size).toBe(2);
    const fills = [...container.querySelectorAll('.lu-word path')].map((path) => path.getAttribute('fill')).filter((f) => f.startsWith('url('));
    expect(fills).toEqual(ids.map((id) => `url(#${id})`));
  });
});

describe('the lockup: the mark stands on the baseline, on whole pixels', () => {
  it('picks the drawing, the zoom and the size that scripts/build-brand.mjs picks', () => {
    for (const [height, name, k, width, boxHeight] of SIZES.lockup) {
      expect(lockupFor(height)).toMatchObject({ name, k, width, height: boxHeight });
    }
  });

  it('draws every pixel of the mark as whole screen pixels, from the corner of the drawing', () => {
    for (const [height, name, k] of SIZES.lockup) {
      const { container } = render(<LevelUpLogo height={height} />);
      const lockup = container.querySelector('.lu-lockup'), mark = lockup.querySelector('svg.lu-mark');
      const [left, top, unitsWide] = lockup.getAttribute('viewBox').split(' ').map(Number);
      const pxPerUnit = Number(lockup.getAttribute('width')) / unitsWide;
      expect(numbers(mark, 'x', 'y')).toEqual([left, top]);
      const screenPxPerPixel = (Number(mark.getAttribute('width')) / MARK.sprites[name].w) * pxPerUnit;
      expect(screenPxPerPixel).toBeCloseTo(k, 3);
      cleanup();
    }
  });

  it('stands the colour on the baseline and the U as tall as the capitals, give or take a few pixels', () => {
    for (const [height] of SIZES.lockup) {
      const { sprite, top, u } = lockupFor(height);
      const L = { baseline: 70.11, capTop: 25.81 };
      expect(top + sprite.colourRows * u).toBeCloseTo(L.baseline, 6);
      const capPx = ((L.baseline - L.capTop) * height) / 84;
      expect(Math.abs((sprite.uRows * u * height) / 84 - capPx)).toBeLessThan(5);
    }
  });
});

describe('LevelUpLockup: the logo as a picture, without the link', () => {
  it('is the same drawing as the logo link, at the size asked for, and decoration unless it gets a title', () => {
    const { container, rerender } = render(<LevelUpLockup height={40} className="band-logo" />);
    const svg = container.querySelector('svg.lu-lockup');
    expect(svg.getAttribute('class')).toBe('lu-lockup band-logo');
    expect(container.querySelector('a')).toBeNull();
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    const { width, height, viewBox } = lockupFor(40);
    expect([svg.getAttribute('width'), svg.getAttribute('height'), svg.getAttribute('viewBox')]).toEqual([`${width}`, `${height}`, viewBox]);
    rerender(<LevelUpLockup height={40} title="Level Up Study Hub" />);
    expect(screen.getByRole('img', { name: 'Level Up Study Hub' })).toBeTruthy();
  });
});

describe('LevelUpMark: the U with the arrow going up', () => {
  it('picks the drawing and the zoom that scripts/build-brand.mjs picks', () => {
    for (const [size, name, k] of SIZES.mark) expect(markFor(size)).toMatchObject({ name, k });
  });

  it('fits its box on whole pixels, at the zoom it chose', () => {
    for (const [size, name, k] of SIZES.mark) {
      const { container } = render(<LevelUpMark size={size} />);
      const svg = container.querySelector('svg.lu-mark'), s = MARK.sprites[name];
      expect(svg.getAttribute('viewBox')).toBe(`0 0 ${s.w} ${s.h}`);
      expect(numbers(svg, 'width', 'height')).toEqual([s.w * k, s.h * k]);
      expect(Math.max(s.w, s.h) * k).toBeLessThanOrEqual(size);
      expect(svg.getAttribute('shape-rendering')).toBe('crispEdges');
      cleanup();
    }
  });

  it('draws six colour bands, the arrowhead on top, and a shadow', () => {
    const { container } = render(<LevelUpMark size={48} />);
    const bands = [...container.querySelectorAll('.lu-step')];
    expect(bands).toHaveLength(6);
    expect(bands.map((g) => g.querySelector('rect').getAttribute('fill'))).toEqual(MARK.bands.map((ch) => MARK.colors[ch]));
    // The last band (the arrowhead) holds the highest pixel; the first (magenta) the lowest coloured one
    const tops = bands.map((g) => Math.min(...[...g.querySelectorAll('rect')].map((r) => Number(r.getAttribute('y')))));
    expect(Math.min(...tops)).toBe(tops[5]);
    expect(tops[5]).toBe(0);
    const shadow = [...container.querySelectorAll('svg > rect')].map((r) => r.getAttribute('fill'));
    expect(new Set(shadow)).toEqual(new Set([MARK.colors.z]));
  });

  it('points up: every row of the arrowhead is centred on the rising arm, and wider than the one above', () => {
    for (const name of MARK.order) {
      const s = MARK.sprites[name];
      const arrow = s.rects.filter((r) => r[4] === 'c').sort((a, b) => a[1] - b[1]);
      const [armX, , armW] = s.rects.find((r) => r[4] === 's'); // the top block: the rising arm alone
      arrow.forEach(([x, , w], i) => {
        expect(x + w / 2).toBe(armX + armW / 2);
        if (i) expect(w).toBeGreaterThan(arrow[i - 1][2]);
      });
      // and its widest row sticks out on both sides of the arm: the barbs
      const [wideX, , wideW] = arrow[arrow.length - 1];
      expect(wideX).toBeLessThan(armX);
      expect(wideX + wideW).toBeGreaterThan(armX + armW);
    }
  });

  it('is decoration unless it gets a title', () => {
    const { container, rerender } = render(<LevelUpMark />);
    expect(container.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
    rerender(<LevelUpMark title="Level Up Study Hub" />);
    expect(screen.getByRole('img', { name: 'Level Up Study Hub' })).toBeTruthy();
  });
});
