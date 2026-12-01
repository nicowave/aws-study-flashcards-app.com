import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import LevelUpBand from './LevelUpBand';
import { lockupFor } from './LevelUpLogo';

describe('LevelUpBand', () => {
  it('is a section named by its line; the line is not a heading, so the hero h1 stays the first heading', () => {
    render(<LevelUpBand />);
    const band = screen.getByRole('region', { name: /level up your skills\. level up your career\. have fun doing it\./i });
    expect(within(band).queryByRole('heading')).toBeNull();
    expect(band.querySelector('p.levelup-band-title')).toHaveTextContent('Level up your skills. Level up your career. Have fun doing it.');
  });

  it('shows the logo at two sizes on whole pixels, as decoration: the line says it in words', () => {
    const { container } = render(<LevelUpBand />);
    const logos = [...container.querySelectorAll('svg.levelup-band-logo')];
    expect(logos).toHaveLength(2);
    for (const svg of logos) expect(svg).toHaveAttribute('aria-hidden', 'true');
    const [small, large] = logos;
    expect(small).toHaveClass('levelup-band-logo--small');
    expect(large).toHaveClass('levelup-band-logo--large');
    expect(small).toHaveAttribute('width', String(lockupFor(28).width));
    expect(large).toHaveAttribute('width', String(lockupFor(44).width));
    // Inline drawings, never images: the page's Largest Contentful Paint stays text
    expect(container.querySelector('img')).toBeNull();
  });

  it('puts the gamepad scene under the line, with its pause button', () => {
    const { container } = render(<LevelUpBand />);
    const line = container.querySelector('.levelup-band-title');
    const scene = container.querySelector('.gamepad-scene.levelup-band-scene');
    expect(scene).not.toBeNull();
    expect(within(scene).getByRole('img', { name: 'Retro game controller' })).toBeInTheDocument();
    expect(within(scene).getByRole('button', { name: 'Pause animation' })).toBeInTheDocument();
    expect(line.compareDocumentPosition(scene) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
