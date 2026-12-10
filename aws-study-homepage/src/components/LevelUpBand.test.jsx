import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import LevelUpBand from './LevelUpBand';

describe('LevelUpBand', () => {
  it('is a section named by its line; the line is not a heading, so the hero h1 stays the first heading', () => {
    render(<LevelUpBand />);
    const band = screen.getByRole('region', { name: /level up your skills\. level up your career\. have fun doing it\./i });
    expect(within(band).queryByRole('heading')).toBeNull();
    expect(band.querySelector('p.levelup-band-title')).toHaveTextContent('Level up your skills. Level up your career. Have fun doing it.');
  });

  it('leaves the logo to the sticky header (no second copy under it), and draws nothing as an image', () => {
    const { container } = render(<LevelUpBand />);
    expect(container.querySelector('.levelup-band-logo, svg[class*="lockup"]')).toBeNull();
    // Inline drawings, never images: the page's Largest Contentful Paint stays text
    expect(container.querySelector('img')).toBeNull();
  });

  it('puts the gamepad scene under the line, with its pause button', () => {
    const { container } = render(<LevelUpBand />);
    const line = container.querySelector('.levelup-band-title');
    const scene = container.querySelector('.gamepad-scene.levelup-band-scene');
    expect(scene).not.toBeNull();
    expect(within(scene).getByRole('img', { name: 'Game controller' })).toBeInTheDocument();
    expect(within(scene).getByRole('button', { name: 'Pause animation' })).toBeInTheDocument();
    expect(line.compareDocumentPosition(scene) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // The scene's height follows the window's from 960 px. The review of 2026-12-10 measured four stories cut off in
  // the docked panel at 1536 x 730 (a common laptop window) when the controller grew and the roomy spacing still
  // assumed a 560 px scene. Pinned here; the measurements themselves need a real browser (CLAUDE.md lists the sizes).
  it('keeps the docked story panel roomy enough in a short laptop window', () => {
    const css = (f) => readFileSync(join(process.cwd(), 'src/components', f), 'utf8');
    const band = css('LevelUpBand.css');
    const docked = /@media \(min-width: 1280px\) \{([\s\S]*?)\n\}/.exec(band);
    expect(docked, 'a rule from 1280 px, where the panel docks').toBeTruthy();
    expect(docked[1]).toMatch(/--pad-w: min\(30%, 440px\);/);
    expect(docked[1]).toMatch(/max-height: clamp\(500px, 100svh - 240px, 560px\);/);
    expect(band, 'a fallback where svh is unknown').toMatch(/max-height: 560px;\s*max-height: clamp\(480px, 100svh - 240px, 560px\);/);
    const scene = css('GamepadScene.css');
    expect(scene, 'the roomy spacing only beside a 560 px scene').toMatch(/@media \(min-width: 1440px\) and \(min-height: 800px\) \{\n  \.gamepad-story \{\n    font-size: 15px;/);
    expect(scene).not.toMatch(/@media \(min-width: 1440px\) \{\n  \.gamepad-story \{/);
  });
});
