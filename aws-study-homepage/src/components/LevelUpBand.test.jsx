import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import LevelUpBand from './LevelUpBand';
import { lockupFor } from './LevelUpLogo';

describe('LevelUpBand', () => {
  it('is a section named by its line, an h2 under the hero h1', () => {
    render(<LevelUpBand />);
    const band = screen.getByRole('region', { name: /level up your skills\. level up your career\. have fun doing it\./i });
    const heading = within(band).getByRole('heading', { level: 2 });
    expect(heading).toHaveTextContent('Level up your skills. Level up your career. Have fun doing it.');
  });

  it('shows the logo at two sizes on whole pixels, as decoration: the heading says it in words', () => {
    const { container } = render(<LevelUpBand />);
    const logos = [...container.querySelectorAll('svg.levelup-band-logo')];
    expect(logos).toHaveLength(2);
    for (const svg of logos) expect(svg).toHaveAttribute('aria-hidden', 'true');
    const [small, large] = logos;
    expect(small).toHaveClass('levelup-band-logo--small');
    expect(large).toHaveClass('levelup-band-logo--large');
    expect(small).toHaveAttribute('width', String(lockupFor(28).width));
    expect(large).toHaveAttribute('width', String(lockupFor(44).width));
    // Inline drawings, never images: the hero's h1 stays the page's Largest Contentful Paint
    expect(container.querySelector('img')).toBeNull();
  });

  it('puts the gamepad scene under the heading, with its pause button', () => {
    const { container } = render(<LevelUpBand />);
    const heading = screen.getByRole('heading', { level: 2 });
    const scene = container.querySelector('.gamepad-scene.levelup-band-scene');
    expect(scene).not.toBeNull();
    expect(within(scene).getByRole('img', { name: 'Retro game controller' })).toBeInTheDocument();
    expect(within(scene).getByRole('button', { name: 'Pause animation' })).toBeInTheDocument();
    expect(heading.compareDocumentPosition(scene) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
