// The app shell: the Level Up logo is on every screen that has room for it and always goes to the
// Study Hub home page, and "Back to top" is on every screen.
// Shared: the same file in the four certification games. Keep it free of cert names and exam numbers.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { useAuth } from './context/AuthContext';

// Sign-in state comes from a fake AuthContext; each test sets what it needs.
vi.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: vi.fn(),
}));
// Never reach the payments API.
vi.mock('./services/billing', async (importOriginal) => ({
  ...(await importOriginal()),
  BILLING_ENABLED: false,
  hasCertEntitlement: vi.fn().mockResolvedValue(true),
  getBillingAccountStatus: vi.fn().mockResolvedValue(false),
  startCheckout: vi.fn(),
  openBillingPortal: vi.fn(),
}));
// Pretend the page was opened on a third name: a link that comes out on it went through onThisName.
vi.mock('./config/auth.config', async (importOriginal) => ({
  ...(await importOriginal()),
  onThisName: (url) => url.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'page-name.example'),
}));

const HOME_NAME = 'Level Up Study Hub home';
const HUB_ON_THIS_NAME = 'https://page-name.example';

const setAuth = (over = {}) => {
  vi.mocked(useAuth).mockReturnValue({
    user: null, userData: null, isAuthenticated: false, isGuest: false, loading: false, error: null,
    login: vi.fn(), register: vi.fn(), googleSignIn: vi.fn(), clearError: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    continueAsGuest: vi.fn(), exitGuest: vi.fn(),
    syncLocalProgress: vi.fn(), loadProgress: vi.fn().mockResolvedValue(null),
    signOutMessage: null, dismissSignOutReason: vi.fn(),
    ...over,
  });
};
const asGuest = () => setAuth({ isGuest: true });
const hubLinks = () => screen.getAllByRole('link', { name: HOME_NAME });
const setScrollY = (y) => Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: y });
const scrollPageTo = (y) => act(() => { setScrollY(y); window.dispatchEvent(new Event('scroll')); });

beforeEach(() => setAuth());
afterEach(() => setScrollY(0));

describe('App: the logo goes to the Study Hub home page', () => {
  it('shows the mark while the sign-in check runs', () => {
    setAuth({ loading: true });
    const { container } = render(<App />);
    expect(container.querySelector('.loading-screen svg.lu-mark')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: HOME_NAME })).not.toBeInTheDocument();
  });

  it('puts the logo above the sign-in form, linked to the hub on the name the page was opened on', () => {
    render(<App />);
    const [logo] = hubLinks();
    expect(logo).toHaveAttribute('href', HUB_ON_THIS_NAME);
    expect(logo.querySelector('svg.lu-mark')).toBeInTheDocument();
    // Above the form: it comes before the first field
    const firstField = document.querySelector('input');
    expect(logo.compareDocumentPosition(firstField) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('puts the logo in the header and the footer of the menu, both linked to the hub', () => {
    asGuest();
    const { container } = render(<App />);
    const inHeader = within(container.querySelector('.user-header')).getByRole('link', { name: HOME_NAME });
    const inFooter = within(screen.getByRole('contentinfo')).getByRole('link', { name: HOME_NAME });
    expect(inHeader).toHaveAttribute('href', HUB_ON_THIS_NAME);
    expect(inFooter).toHaveAttribute('href', HUB_ON_THIS_NAME);
    // Every link to the hub on the page stays on the name the page was opened on
    for (const link of hubLinks()) expect(new URL(link.getAttribute('href')).hostname).toBe('page-name.example');
  });

  it('keeps the logo on the flashcards and study guide tabs', async () => {
    asGuest();
    const user = userEvent.setup();
    const { container } = render(<App />);
    const tabs = [...container.querySelectorAll('.tab-navigation .tab-btn')];
    expect(tabs.length).toBeGreaterThan(1);
    for (const tab of tabs) {
      await user.click(tab);
      expect(within(container.querySelector('.user-header')).getByRole('link', { name: HOME_NAME })).toHaveAttribute('href', HUB_ON_THIS_NAME);
    }
  });
});

describe('App: Back to top', () => {
  const backToTop = () => screen.queryByRole('button', { name: 'Back to top' });

  it('is not there at the top of a page', () => {
    asGuest();
    render(<App />);
    expect(backToTop()).not.toBeInTheDocument();
  });

  it('appears on the menu after scrolling down, and goes back up', async () => {
    asGuest();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(<App />);
    scrollPageTo(1200);
    const button = await screen.findByRole('button', { name: 'Back to top' });
    expect(button.querySelector('svg.lu-mark')).toBeInTheDocument();
    await userEvent.click(button);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });
  });

  it('is on the sign-in screen too', async () => {
    render(<App />);
    scrollPageTo(1200);
    expect(await screen.findByRole('button', { name: 'Back to top' })).toBeInTheDocument();
  });
});
