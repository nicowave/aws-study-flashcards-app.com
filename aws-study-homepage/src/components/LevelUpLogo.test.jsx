// @vitest-environment jsdom
// Shared: the same file in every app (see LevelUpLogo.jsx). It brings its own clean-up and uses no
// extra matchers, so it also runs in the courses app, whose other tests have no browser set up.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import LevelUpLogo, { LevelUpMark, HUB_HOME } from './LevelUpLogo';
import { MARK } from './levelUpArt';

// onThisName() moves a link onto the name the page was opened on. Pretend it moves both Study Hub
// names to a third one: a link that comes out on that name can only have gone through it.
vi.mock('../config/auth.config', async (importOriginal) => ({
  ...(await importOriginal()),
  onThisName: (url) => url.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'third.example'),
}));

afterEach(cleanup);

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

  it('shows the mark and the lettering, both hidden from screen readers: the link has the name', () => {
    const { container } = render(<LevelUpLogo />);
    const drawings = [...container.querySelectorAll('svg')];
    expect(drawings.map((svg) => svg.getAttribute('class'))).toEqual(['lu-mark', 'lu-word']);
    expect(drawings.every((svg) => svg.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('can be the mark alone, or drop the lettering only where there is no room', () => {
    const { container, rerender } = render(<LevelUpLogo wordmark={false} />);
    expect(container.querySelector('.lu-word')).toBeNull();
    rerender(<LevelUpLogo wordmark="wide" />);
    expect(container.querySelector('.lu-word')).not.toBeNull();
    expect(screen.getByRole('link').className).toContain('lu-logo--word-wide');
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
});

describe('LevelUpMark: the U with the arrow going up', () => {
  it('draws the base and three steps, and the top step is a triangle', () => {
    const { container } = render(<LevelUpMark />);
    const steps = [...container.querySelectorAll('.lu-step')].map((path) => path.getAttribute('d'));
    expect(steps).toEqual(MARK.steps.map((step) => step.d));
    expect(steps).toHaveLength(3);
    // Three corners and back: M x y L x y L x y Z
    expect(steps[2]).toMatch(/^M[\d.]+ [\d.]+L[\d.]+ [\d.]+L[\d.]+ [\d.]+Z$/);
    // The lower steps stay flat blocks
    expect(steps[0]).toMatch(/^M[\d.]+ [\d.]+H[\d.]+V[\d.]+H[\d.]+Z$/);
    expect(steps[1]).toMatch(/^M[\d.]+ [\d.]+H[\d.]+V[\d.]+H[\d.]+Z$/);
  });

  it('points up: the tip is the highest point of the mark, centred on the arm', () => {
    const [, x1, y1, tipX, tipY, x2, y2] = /^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)Z$/.exec(MARK.steps[2].d).map(Number);
    expect(tipY).toBeLessThan(Math.min(y1, y2));
    expect(tipX).toBe((x1 + x2) / 2);
  });

  it('is decoration unless it gets a title', () => {
    const { container, rerender } = render(<LevelUpMark />);
    expect(container.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
    rerender(<LevelUpMark title="Level Up Study Hub" />);
    expect(screen.getByRole('img', { name: 'Level Up Study Hub' })).toBeTruthy();
  });

  it('gives every copy on a page its own gradient, and fills the base with it', () => {
    const { container } = render(<><LevelUpMark /><LevelUpMark /></>);
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id);
    expect(new Set(ids).size).toBe(2);
    const fills = [...container.querySelectorAll('svg > path:not(.lu-step)')].map((path) => path.getAttribute('fill'));
    expect(fills).toEqual(ids.map((id) => `url(#${id})`));
  });
});
