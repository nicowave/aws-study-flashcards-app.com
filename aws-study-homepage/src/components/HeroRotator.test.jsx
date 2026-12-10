import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HeroRotator from './HeroRotator';
import { HERO_SLIDES } from '../data/heroSlides';

// Pretend the page was opened on a third name, so a link written with either name shows it went through onThisName.
vi.mock('../config/auth.config', async (importOriginal) => ({
  ...(await importOriginal()),
  onThisName: (url) => url.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'page-name.example'),
}));

const BASE = import.meta.env.BASE_URL;
const ADVANCE_MS = 8000; // how long each headline shows (HeroRotator.jsx)
const total = HERO_SLIDES.length;
const titleOf = (s) => `${s.before}${s.highlight}${s.after}`;
const hrefOf = (href) => {
  if (href.startsWith('https://')) return href.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'page-name.example');
  if (href.startsWith('/')) return `${BASE}${href.slice(1)}`;
  return href;
};

const slide = () => screen.getByRole('group', { name: new RegExp(`^\\d+ of ${total}: `) });
const h1 = () => screen.getByRole('heading', { level: 1 });
const playButton = () => screen.getByRole('button', { name: /(pause|play) the rotating headlines/i });
const tab = (track) => within(screen.getByRole('group', { name: /choose a study track/i })).getByRole('button', { name: track });
const showing = (s) => {
  expect(h1()).toHaveTextContent(titleOf(s));
  expect(slide()).toHaveAccessibleName(`${HERO_SLIDES.indexOf(s) + 1} of ${total}: ${s.track}`);
};
const tick = (n = 1) => act(() => { vi.advanceTimersByTime(ADVANCE_MS * n); });
// Only the interval is faked: userEvent still needs real setTimeout.
const fakeInterval = () => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
const reducedMotion = (matches) => vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
  matches: matches && query.includes('reduce'), media: query, onchange: null,
  addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; },
}));

beforeEach(() => {
  fakeInterval();
});

// A slide's status line (its badge) is one paragraph whose status words are a gradient span inside it
const eyebrow = (view, s) => view.getByText((_, el) => el?.classList.contains('hero-eyebrow') && el.textContent === s.badge);

describe('HeroRotator', () => {
  describe('slides', () => {
    it('opens on the general Level Up slide (not AWS), as the one and only h1', () => {
      render(<HeroRotator />);
      expect(HERO_SLIDES[0].id).toBe('every-job');
      expect(titleOf(HERO_SLIDES[0])).not.toMatch(/\bAWS\b/);
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      showing(HERO_SLIDES[0]);
      expect(eyebrow(within(slide()), HERO_SLIDES[0])).toBeInTheDocument();
      expect(within(slide()).getByText(HERO_SLIDES[0].subtitle)).toBeInTheDocument();
    });

    it("says each slide's status in words, as plain text (no pill) with its status words in the Level Up gradient", async () => {
      const user = userEvent.setup();
      render(<HeroRotator />);
      for (const s of HERO_SLIDES) {
        await user.click(tab(s.track));
        const line = eyebrow(within(slide()), s);
        expect(line.tagName).toBe('P');
        const status = [...line.querySelectorAll('.highlight')].map((el) => el.textContent);
        expect(status).toEqual([s.badge.match(/coming soon|live now|now live/i)[0]]);
        if (s.soon) expect(status[0]).toMatch(/^coming soon$/i);
      }
    });

    it('has one track button per slide, in order, with the current one marked', () => {
      render(<HeroRotator />);
      const tabs = within(screen.getByRole('group', { name: /choose a study track/i })).getAllByRole('button');
      expect(tabs.map((t) => t.textContent)).toEqual(HERO_SLIDES.map((s) => s.track));
      expect(tabs[0]).toHaveAttribute('aria-current', 'true');
      tabs.slice(1).forEach((t) => expect(t).not.toHaveAttribute('aria-current'));
    });

    it('keeps a hidden copy of every slide (for height) out of the accessibility tree', () => {
      const { container } = render(<HeroRotator />);
      const sizers = container.querySelectorAll('[aria-hidden="true"][inert]');
      expect(sizers).toHaveLength(total);
      sizers.forEach((el, i) => expect(el).toHaveTextContent(titleOf(HERO_SLIDES[i])));
      // the copies never add a heading or a link to what assistive tech sees
      expect(screen.getAllByRole('heading')).toHaveLength(1);
      expect(screen.getAllByRole('link')).toHaveLength(HERO_SLIDES[0].actions.length);
    });

    it.each(HERO_SLIDES.map((s) => [s.track, s]))('%s: picking the track shows its headline, subtitle and buttons', async (_, s) => {
      const user = userEvent.setup();
      render(<HeroRotator />);
      await user.click(tab(s.track));
      showing(s);
      expect(tab(s.track)).toHaveAttribute('aria-current', 'true');
      const view = within(slide());
      expect(eyebrow(view, s)).toBeInTheDocument();
      expect(view.getByText(s.subtitle)).toBeInTheDocument();
      const links = view.getAllByRole('link');
      expect(links.map((a) => a.textContent)).toEqual(s.actions.map((a) => a.label));
      links.forEach((a, i) => expect(a).toHaveAttribute('href', hrefOf(s.actions[i].href)));
    });

    it('sends site links through onThisName and page paths under the site root', () => {
      const full = HERO_SLIDES.flatMap((s) => s.actions).filter((a) => a.href.startsWith('https://'));
      const paths = HERO_SLIDES.flatMap((s) => s.actions).filter((a) => a.href.startsWith('/'));
      expect(full.length).toBeGreaterThan(0);
      expect(paths.length).toBeGreaterThan(0);
      render(<HeroRotator />);
      const first = HERO_SLIDES.find((s) => s.actions.some((a) => a.href.startsWith('https://')));
      fireEvent.click(tab(first.track));
      const site = first.actions.find((a) => a.href.startsWith('https://'));
      expect(screen.getByRole('link', { name: site.label })).toHaveAttribute('href', hrefOf(site.href));
      expect(hrefOf(site.href)).toContain('page-name.example');
    });
  });

  describe('"soon" tracks', () => {
    const soon = HERO_SLIDES.filter((s) => s.soon);

    it('exist in the data (so these checks mean something)', () => {
      expect(soon.length).toBeGreaterThan(0);
    });

    it.each(soon.map((s) => [s.track, s]))('%s never shows a price and says it is coming soon', async (_, s) => {
      const user = userEvent.setup();
      render(<HeroRotator />);
      await user.click(tab(s.track));
      showing(s);
      expect(slide().textContent).not.toMatch(/\$\s?\d|\d+\s?(usd|dollars)|per month|\/mo\b|\/yr\b/i);
      expect(eyebrow(within(slide()), s)).toHaveTextContent(/soon/i);
    });

    it('keeps the soon slides free of prices in the data too', () => {
      for (const s of soon) expect(JSON.stringify(s)).not.toMatch(/\$\s?\d/);
    });
  });

  describe('rotation', () => {
    it(`moves to the next track every ${ADVANCE_MS / 1000} seconds`, () => {
      render(<HeroRotator />);
      act(() => { vi.advanceTimersByTime(ADVANCE_MS - 1); });
      showing(HERO_SLIDES[0]);
      act(() => { vi.advanceTimersByTime(1); });
      showing(HERO_SLIDES[1]);
      tick();
      showing(HERO_SLIDES[2]);
    });

    it('makes one pass through every track, then rests on the first slide and stops', () => {
      render(<HeroRotator />);
      for (let i = 1; i < total; i += 1) {
        tick();
        showing(HERO_SLIDES[i]);
      }
      tick();
      showing(HERO_SLIDES[0]);
      expect(playButton()).toHaveAccessibleName('Play the rotating headlines');
      tick(total * 3);
      showing(HERO_SLIDES[0]);
    });

    it('keeps rotation silent for screen readers (aria-live off)', () => {
      render(<HeroRotator />);
      expect(slide()).toHaveAttribute('aria-live', 'off');
      tick();
      expect(slide()).toHaveAttribute('aria-live', 'off');
    });

    it('holds while the pointer is over the slide and resumes when it leaves', () => {
      render(<HeroRotator />);
      fireEvent.mouseEnter(slide());
      tick(3);
      showing(HERO_SLIDES[0]);
      fireEvent.mouseLeave(slide());
      tick();
      showing(HERO_SLIDES[1]);
    });

    it('holds while keyboard focus is inside the slide', () => {
      render(<HeroRotator />);
      act(() => { within(slide()).getAllByRole('link')[0].focus(); });
      tick(3);
      showing(HERO_SLIDES[0]);
    });

    it('waits while it is off screen (the Level Up band opens the page), then gives the slide on screen its full time', () => {
      const observers = [];
      vi.stubGlobal('IntersectionObserver', class {
        constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this); }
        observe() {}
        disconnect() {}
      });
      render(<HeroRotator />);
      const [io] = observers;
      expect(io.options.threshold).toContain(1 / 3);
      act(() => io.callback([{ isIntersecting: false, intersectionRatio: 0 }]));
      tick(4);
      showing(HERO_SLIDES[0]); // nobody saw it, so it did not move
      act(() => io.callback([{ isIntersecting: true, intersectionRatio: 0.2 }]));
      tick(2);
      showing(HERO_SLIDES[0]); // a sliver at the bottom of the window is not enough
      act(() => { vi.advanceTimersByTime(ADVANCE_MS / 2); });
      act(() => io.callback([{ isIntersecting: true, intersectionRatio: 0.8 }]));
      act(() => { vi.advanceTimersByTime(ADVANCE_MS - 1); });
      showing(HERO_SLIDES[0]); // the first slide gets its full 8 seconds once in view
      act(() => { vi.advanceTimersByTime(1); });
      showing(HERO_SLIDES[1]);
      act(() => io.callback([{ isIntersecting: false, intersectionRatio: 0 }]));
      tick(3);
      showing(HERO_SLIDES[1]);
      vi.unstubAllGlobals();
    });

    it('does not advance while the tab is hidden', () => {
      const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      render(<HeroRotator />);
      tick(3);
      showing(HERO_SLIDES[0]);
      hidden.mockReturnValue(false);
      tick();
      showing(HERO_SLIDES[1]);
    });

    it('never starts when the visitor prefers reduced motion', () => {
      reducedMotion(true);
      render(<HeroRotator />);
      expect(playButton()).toHaveAccessibleName('Play the rotating headlines');
      tick(total);
      showing(HERO_SLIDES[0]);
    });
  });

  describe('pause and play', () => {
    it('comes before the track buttons and the slide in reading order', () => {
      render(<HeroRotator />);
      const buttons = screen.getAllByRole('button');
      expect(buttons[0]).toBe(playButton());
    });

    it('pauses the rotation, and announces changes from then on', async () => {
      const user = userEvent.setup();
      render(<HeroRotator />);
      expect(playButton()).toHaveAccessibleName('Pause the rotating headlines');
      await user.click(playButton());
      expect(playButton()).toHaveAccessibleName('Play the rotating headlines');
      expect(slide()).toHaveAttribute('aria-live', 'polite');
      tick(total);
      showing(HERO_SLIDES[0]);
    });

    it('plays again from where it was, for another full pass', async () => {
      const user = userEvent.setup();
      render(<HeroRotator />);
      tick(2);
      showing(HERO_SLIDES[2]);
      await user.click(playButton()); // pause
      tick(2);
      showing(HERO_SLIDES[2]);
      await user.click(playButton()); // play
      expect(playButton()).toHaveAccessibleName('Pause the rotating headlines');
      expect(slide()).toHaveAttribute('aria-live', 'off');
      tick();
      showing(HERO_SLIDES[3]);
      // the step count restarts, so it runs a full pass of `total` steps before resting on the first slide
      tick(total - 2);
      expect(playButton()).toHaveAccessibleName('Pause the rotating headlines');
      tick();
      showing(HERO_SLIDES[0]);
      expect(playButton()).toHaveAccessibleName('Play the rotating headlines');
    });

    it('picking a track stops the rotation on it and announces it', async () => {
      const user = userEvent.setup();
      render(<HeroRotator />);
      const pick = HERO_SLIDES[total - 1];
      await user.click(tab(pick.track));
      showing(pick);
      expect(playButton()).toHaveAccessibleName('Play the rotating headlines');
      expect(slide()).toHaveAttribute('aria-live', 'polite');
      tick(total);
      showing(pick);
    });

    it('can be played under reduced motion if the visitor asks', async () => {
      reducedMotion(true);
      const user = userEvent.setup();
      render(<HeroRotator />);
      await user.click(playButton());
      tick();
      showing(HERO_SLIDES[1]);
    });
  });
});
