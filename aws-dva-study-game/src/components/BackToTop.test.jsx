// @vitest-environment jsdom
// Shared: the same file in every app (see BackToTop.jsx). It brings its own clean-up and uses no
// extra matchers, so it also runs in the courses app, whose other tests have no browser set up.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import BackToTop from './BackToTop';
import { MARK } from './levelUpArt';

const LABEL = 'Back to top';
const button = () => screen.queryByRole('button', { name: LABEL });
// jsdom never scrolls: say where the page is, then tell the listeners
const scrollPageTo = (y) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true });
  fireEvent.scroll(window);
};
const shown = async () => { await waitFor(() => expect(button()).not.toBeNull()); return button(); };
// A button that stepped aside is hidden, so screen readers (and getByRole) no longer find it: look in the page.
// Over a focused control it is only see-through, and stays reachable.
const inPage = () => document.querySelector('.back-to-top');
const steppedAside = () => inPage().style.visibility === 'hidden' || inPage().style.opacity === '0';

let scrollTo;
const realMatchMedia = window.matchMedia;
const realElementsFromPoint = document.elementsFromPoint;
beforeEach(() => {
  scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  scrollPageTo(0);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.matchMedia = realMatchMedia;
  document.elementsFromPoint = realElementsFromPoint;
  document.body.innerHTML = '';
});

describe('BackToTop: when it shows', () => {
  it('is not there at the top of the page', () => {
    render(<BackToTop />);
    expect(button()).toBeNull();
  });

  it('appears after scrolling down and leaves again near the top', async () => {
    render(<BackToTop />);
    scrollPageTo(200);
    await new Promise((r) => setTimeout(r, 50));
    expect(button()).toBeNull();
    scrollPageTo(900);
    await shown();
    scrollPageTo(100);
    await waitFor(() => expect(button()).toBeNull());
  });

  it('is there at once on a page that opens already scrolled (a reload, a Back visit)', () => {
    scrollPageTo(1500);
    render(<BackToTop />);
    expect(button()).not.toBeNull();
  });

  it('can be told how far to wait', async () => {
    render(<BackToTop showAfter={50} />);
    scrollPageTo(60);
    await shown();
  });
});

describe('BackToTop: the button', () => {
  beforeEach(() => scrollPageTo(900));

  it('is a real button with a name, a tooltip and the mark as its icon', () => {
    render(<BackToTop />);
    const el = button();
    expect(el.tagName).toBe('BUTTON');
    expect(el.getAttribute('type')).toBe('button');
    expect(el.getAttribute('title')).toBe(LABEL);
    // The icon is the Level Up mark, hidden from screen readers: the button has the name
    const icon = el.querySelector('svg');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.querySelectorAll('.lu-step')).toHaveLength(MARK.bands.length);
  });

  it('takes its name in another language', () => {
    render(<BackToTop label="Volver arriba" />);
    expect(screen.getByRole('button', { name: 'Volver arriba' })).toBeTruthy();
  });

  it('sits on <body>, outside the app, so no layout can clip or move it', () => {
    const { container } = render(<div className="app"><BackToTop /></div>);
    expect(container.querySelector('.back-to-top')).toBeNull();
    expect(button().parentElement).toBe(document.body);
  });

  it('can be reached and pressed with the keyboard', () => {
    render(<BackToTop />);
    const el = button();
    el.focus();
    expect(document.activeElement).toBe(el);
    expect(el.tabIndex).toBe(0);
  });
});

describe('BackToTop: going up', () => {
  beforeEach(() => scrollPageTo(900));

  it('scrolls smoothly to the top', () => {
    render(<BackToTop />);
    fireEvent.click(button());
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });
  });

  it('jumps instead of gliding when the visitor asked for less motion', () => {
    window.matchMedia = (query) => ({ matches: query.includes('prefers-reduced-motion: reduce'), media: query });
    render(<BackToTop />);
    fireEvent.click(button());
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('still goes up in a browser that does not know those options', () => {
    scrollTo.mockImplementationOnce(() => { throw new TypeError('behavior'); });
    render(<BackToTop />);
    fireEvent.click(button());
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
  });

  it('tells the page first, so code that holds the scroll position can let go', () => {
    const order = [];
    scrollTo.mockImplementation(() => order.push('scroll'));
    render(<BackToTop onBeforeScroll={() => order.push('before')} />);
    fireEvent.click(button());
    expect(order).toEqual(['before', 'scroll']);
  });

  it('moves keyboard focus to the first link or button of the page, without a jump', () => {
    render(<div><p>Intro</p><a href="/home">Home</a><button type="button">Menu</button><BackToTop /></div>);
    const home = screen.getByRole('link', { name: 'Home' });
    const focus = vi.spyOn(home, 'focus');
    button().focus();
    fireEvent.click(button());
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(home);
  });
});

describe('BackToTop: it never covers what the visitor is using', () => {
  beforeEach(() => scrollPageTo(900));

  it('steps aside while someone types, and comes back after', async () => {
    render(<div><input type="text" aria-label="Command" /><textarea aria-label="Code" /><button type="button">Run</button><BackToTop /></div>);
    expect(steppedAside()).toBe(false);
    screen.getByLabelText('Command').focus();
    await waitFor(() => expect(steppedAside()).toBe(true));
    screen.getByRole('button', { name: 'Run' }).focus();
    await waitFor(() => expect(steppedAside()).toBe(false));
    screen.getByLabelText('Code').focus();
    await waitFor(() => expect(steppedAside()).toBe(true));
  });

  it('stays for a checkbox or a button: nothing is being typed', async () => {
    render(<div><input type="checkbox" aria-label="Done" /><BackToTop /></div>);
    screen.getByLabelText('Done').focus();
    await new Promise((r) => setTimeout(r, 50));
    expect(steppedAside()).toBe(false);
  });

  // jsdom has no layout: give the button a place on screen and say what lies under it
  const placeButton = () => {
    inPage().getBoundingClientRect = () => ({ left: 300, top: 600, right: 348, bottom: 648, width: 48, height: 48 });
  };

  it('steps aside when a control that stays put on screen is under it', async () => {
    render(<div><div data-testid="bar" style={{ position: 'fixed', bottom: 0 }}><button type="button">Unlock</button></div><BackToTop /></div>);
    placeButton();
    const unlock = screen.getByRole('button', { name: 'Unlock' });
    document.elementsFromPoint = () => [inPage(), unlock, document.body];
    scrollPageTo(901);
    await waitFor(() => expect(steppedAside()).toBe(true));
    expect(button()).toBeNull(); // hidden from screen readers and the keyboard too, not only from sight
    // The bar is gone (or the page moved on): the button is back
    document.elementsFromPoint = () => [inPage(), document.body];
    scrollPageTo(902);
    await waitFor(() => expect(steppedAside()).toBe(false));
  });

  it('counts sticky bars too', async () => {
    render(<div><nav data-testid="nav" style={{ position: 'sticky', bottom: 0 }}><a href="/next">Next</a></nav><BackToTop /></div>);
    placeButton();
    document.elementsFromPoint = () => [screen.getByRole('link', { name: 'Next' })];
    scrollPageTo(901);
    await waitFor(() => expect(steppedAside()).toBe(true));
  });

  it('steps aside from the link or button that has keyboard focus, not from a whole section', async () => {
    render(<div><button type="button">Close</button><section tabIndex={-1} aria-label="Results"><p>Score</p></section><BackToTop /></div>);
    placeButton();
    document.elementsFromPoint = () => [inPage(), document.body];
    // Tab reached a close button that sits right under it
    const close = screen.getByRole('button', { name: 'Close' });
    close.getBoundingClientRect = () => ({ left: 310, top: 610, right: 340, bottom: 640, width: 30, height: 30 });
    close.focus();
    await waitFor(() => expect(steppedAside()).toBe(true));
    // only see-through, and clicks pass through to the close button; screen readers and Tab still reach it
    expect(inPage().style.pointerEvents).toBe('none');
    expect(button()).not.toBeNull();
    // Tab from there (the page's last control, say) lands on it, and then it shows again
    button().focus();
    await waitFor(() => expect(steppedAside()).toBe(false));
    close.focus();
    await waitFor(() => expect(steppedAside()).toBe(true));
    // The page moved the focus to a whole section: only its corner is under the button, which comes back
    const results = screen.getByRole('region', { name: 'Results' });
    results.getBoundingClientRect = () => ({ left: 0, top: 200, right: 360, bottom: 700, width: 360, height: 500 });
    results.focus();
    await waitFor(() => expect(steppedAside()).toBe(false));
    // and a focused button only partly under it, most of it in sight, keeps it there too
    close.getBoundingClientRect = () => ({ left: 120, top: 610, right: 320, bottom: 650, width: 200, height: 40 });
    close.focus();
    await new Promise((r) => setTimeout(r, 50));
    expect(steppedAside()).toBe(false);
  });

  it('stays over ordinary page content, which scrolls out from under it', async () => {
    render(<div><main><a href="/next">Next lesson</a></main><BackToTop /></div>);
    placeButton();
    document.elementsFromPoint = () => [inPage(), screen.getByRole('link', { name: 'Next lesson' }), document.body];
    scrollPageTo(901);
    await new Promise((r) => setTimeout(r, 50));
    expect(steppedAside()).toBe(false);
  });
});

describe('BackToTop: clean-up', () => {
  it('stops listening when the page it is on goes away', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<BackToTop />);
    const listened = add.mock.calls.map(([type]) => type).filter((type) => type === 'scroll' || type === 'resize').sort();
    expect(listened).toEqual(['resize', 'scroll']);
    unmount();
    const removed = remove.mock.calls.map(([type]) => type).filter((type) => type === 'scroll' || type === 'resize').sort();
    expect(removed).toEqual(['resize', 'scroll']);
  });
});
