// @vitest-environment jsdom
// The course site's shell: the Level Up logo goes to the Study Hub home page (the course name next to
// it goes to the course's own first page), and "Back to top" is on every page.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, within, cleanup, fireEvent, act, waitFor } from '@testing-library/react';
import course from '@course';
import { STRINGS } from './engine/i18n';

const auth = vi.hoisted(() => ({ state: {} }));
// Sign-in state comes from a fake AuthContext; nothing here reaches Cognito or the API.
vi.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => auth.state,
}));
vi.mock('./services/billing', async (importOriginal) => ({
  ...(await importOriginal()),
  hasCourseAccess: vi.fn().mockResolvedValue(false),
  startCheckout: vi.fn(),
  createPortalSession: vi.fn(),
  getBillingAccountStatus: vi.fn().mockResolvedValue(false),
}));
// Pretend the page was opened on a third name: a link that comes out on it went through onThisName.
vi.mock('./config/auth.config', async (importOriginal) => ({
  ...(await importOriginal()),
  onThisName: (url) => url.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'page-name.example'),
}));

const { default: App } = await import('./App');

const HUB_ON_THIS_NAME = 'https://page-name.example';
const HOME_NAME = STRINGS.en['nav.hubHome'];
// The site's own header (a tutorial step can have headers of its own)
const siteHeader = () => document.querySelector('header.site-header');
const hubLogo = (root) => within(root).getByRole('link', { name: HOME_NAME });
const setScrollY = (y) => Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: y });
const scrollPageTo = (y) => act(() => { setScrollY(y); window.dispatchEvent(new Event('scroll')); });
const open = (path) => { window.history.pushState({}, '', path); return render(<App />); };

beforeEach(() => {
  auth.state = { user: null, loading: false, logout: vi.fn(), signOutReason: null, dismissSignOutReason: vi.fn() };
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setScrollY(0);
  localStorage.clear();
});

describe('course site: the logo goes to the Study Hub home page', () => {
  it('has the Level Up logo first in the header, linked to the hub on the name the page was opened on', () => {
    open('/');
    const header = siteHeader();
    const logo = hubLogo(header);
    expect(logo.getAttribute('href')).toBe(HUB_ON_THIS_NAME);
    expect(logo.querySelector('svg.lu-mark')).not.toBeNull();
    expect(within(header).getAllByRole('link')[0]).toBe(logo);
  });

  it("keeps the course's own name as the link to the course's first page", () => {
    open('/');
    const home = siteHeader().querySelector('a.brand');
    expect(home.getAttribute('href')).toBe('/');
    expect(home.textContent).toContain(course.title);
  });

  it('has the logo in the footer too', () => {
    open('/');
    expect(hubLogo(screen.getByRole('contentinfo')).getAttribute('href')).toBe(HUB_ON_THIS_NAME);
  });

  it('keeps it on a tutorial page', () => {
    open(`/${course.tutorials[0].slug}`);
    expect(hubLogo(siteHeader()).getAttribute('href')).toBe(HUB_ON_THIS_NAME);
  });

  it('shows the mark on a page that does not exist', () => {
    const { container } = open('/no-such-tutorial');
    expect(container.querySelector('.not-found svg.lu-mark')).not.toBeNull();
  });

  it('puts the logo above the sign-in form', () => {
    open('/');
    fireEvent.click(within(siteHeader()).getByRole('button', { name: STRINGS.en['nav.signIn'] }));
    const logo = screen.getByRole('link', { name: HOME_NAME });
    expect(logo.getAttribute('href')).toBe(HUB_ON_THIS_NAME);
    const firstField = document.querySelector('input');
    expect(logo.compareDocumentPosition(firstField) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('sends every link to the hub through onThisName', () => {
    open('/');
    const toHub = screen.getAllByRole('link').map((a) => a.getAttribute('href')).filter((href) => /^https:\/\/[^/]*$/.test(href));
    expect(toHub.length).toBeGreaterThan(1);
    expect(toHub.filter((href) => /aws-study-flashcards-app\.com|levelupstudyhub\.com/.test(href))).toEqual([]);
  });
});

describe('course site: Back to top', () => {
  const NAME = STRINGS.en['nav.backToTop'];
  const backToTop = () => screen.queryByRole('button', { name: NAME });

  it('is not there at the top of the page', () => {
    open('/');
    expect(backToTop()).toBeNull();
  });

  it.each([['the home page', () => '/'], ['a tutorial step', () => `/${course.tutorials[0].slug}`], ['a page that does not exist', () => '/no-such-tutorial']])(
    'appears on %s after scrolling down, and goes back up', async (_, path) => {
      open(path());
      scrollPageTo(1200);
      await waitFor(() => expect(backToTop()).not.toBeNull());
      fireEvent.click(backToTop());
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });
    },
  );

  it('is on the sign-in screen too', async () => {
    open('/');
    fireEvent.click(within(siteHeader()).getByRole('button', { name: STRINGS.en['nav.signIn'] }));
    scrollPageTo(1200);
    await waitFor(() => expect(backToTop()).not.toBeNull());
  });

  it('has a Spanish name for the courses that speak Spanish', () => {
    expect(STRINGS.es['nav.backToTop']).toBe('Volver arriba');
    expect(STRINGS.es['nav.hubHome']).toMatch(/Level Up Study Hub/);
  });
});
