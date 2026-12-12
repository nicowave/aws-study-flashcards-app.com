import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import CodingCourses, { PromoBanner, COURSES as EXPORTED, OTHER_COURSES as OTHER_EXPORTED } from './CodingCourses';
import { COURSES, OTHER_COURSES } from '../data/courses';
import { TRACKS, NEW_COURSES, GIS_CARD, GO_TO, GO_TO_LINE, trackOf } from '../data/catalog';
import { goToRows } from '../data/goTo';
import { PRODUCT_MONTHLY, PRODUCT_YEARLY, PRO_YEARLY } from '../data/prices';
import { PROMOTIONS } from '../services/offers';
import { SITE_SUBDOMAINS, NEW_NAME_SUBDOMAINS } from '../config/auth.config';

// Pretend the page was opened on a third name, so a link written with either name shows it went through onThisName.
vi.mock('../config/auth.config', async (importOriginal) => ({
  ...(await importOriginal()),
  onThisName: (url) => url.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'page-name.example'),
}));

const [promo] = PROMOTIONS;
const MINUTE = 60_000;
const at = (time) => {
  vi.useFakeTimers({ toFake: ['Date'] }); // only the clock
  vi.setSystemTime(time);
};
// Independent of offers.js: whole cents, discount rounded to the cent (as Stripe does).
const cents = (price) => Math.round(Number(price.replace('$', '')) * 100);
const discounted = (price, percent) => {
  const c = cents(price);
  return `$${((c - Math.round((c * percent) / 100)) / 100).toFixed(2)}`;
};
const onPageName = (url) => url.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'page-name.example');

const courseCard = (title) => screen.getByRole('heading', { name: title, level: 4 }).closest('.course-card');
const trackGroup = (title) => screen.getByRole('heading', { name: title, level: 3 }).closest('.course-track');
const proCallout = () => screen.getByRole('heading', { name: /every course and every certification/i }).closest('div').parentElement;
// Only live courses show a price (a coming-soon card shows none)
const PRICED_COURSES = COURSES.length + OTHER_COURSES.filter((c) => c.live).length;

beforeEach(() => {
  at(promo.end + MINUTE); // outside any sale unless a test says otherwise
});

describe('CodingCourses', () => {
  it('re-exports the course list from the data module (the hub footer reads it)', () => {
    expect(EXPORTED).toBe(COURSES);
  });

  it('is the #courses section, and the bundle is gone', () => {
    render(<CodingCourses />);
    const section = screen.getByRole('heading', { level: 2 }).closest('section');
    expect(section).toHaveAttribute('id', 'courses');
    expect(section).not.toHaveTextContent(/developer path|bundle|one-time|once\b/i);
    expect(screen.queryByRole('button')).not.toBeInTheDocument(); // nothing is bought here
  });

  describe('course cards', () => {
    it('shows one card per coding course from courses.js, in order, in the Build With Code track', () => {
      render(<CodingCourses />);
      const code = TRACKS.find((t) => t.id === 'code');
      const titles = within(trackGroup(code.title)).getAllByRole('heading', { level: 4 }).map((h) => h.textContent);
      expect(titles.slice(0, COURSES.length)).toEqual(COURSES.map((c) => c.title));
    });

    it.each(COURSES.map((c) => [c.title, c]))('%s: tutorials, hours, blurb, mark and the monthly and yearly price', (_, c) => {
      render(<CodingCourses />);
      const card = within(courseCard(c.title));
      expect(card.getByText(`${c.tutorials} tutorials · about ${c.hours} hours`)).toBeInTheDocument();
      expect(card.getByText(c.blurb)).toBeInTheDocument();
      expect(card.getByText(c.mark)).toBeInTheDocument();
      expect(courseCard(c.title)).toHaveTextContent(`${PRODUCT_MONTHLY}/month or ${PRODUCT_YEARLY}/year`);
      expect(card.getByText(/start free/i)).toBeInTheDocument();
    });

    it.each(COURSES.map((c) => [c.title, c]))('%s: the whole card links to its site through onThisName', (_, c) => {
      render(<CodingCourses />);
      expect(courseCard(c.title)).toHaveAttribute('href', onPageName(c.url));
    });

    it('keeps each course on its own site with whole tutorial and hour counts', () => {
      expect(new Set(COURSES.map((c) => c.url)).size).toBe(COURSES.length);
      for (const c of COURSES) {
        expect(c.url).toMatch(/^https:\/\/[a-z]+\.levelupstudyhub\.com$/);
        expect(Number.isInteger(c.tutorials) && c.tutorials > 0).toBe(true);
        expect(Number.isInteger(c.hours) && c.hours > 0).toBe(true);
      }
    });

    // Every course is written with the public name: a site on both names (SITE_SUBDOMAINS) follows the page
    // through onThisName, and every newer course lives on levelupstudyhub.com only (NEW_NAME_SUBDOMAINS).
    it('writes every course with the new name, each a site on both names or on the new name only', () => {
      for (const c of [...COURSES, ...OTHER_COURSES]) {
        const [sub, ...root] = new URL(c.url).hostname.split('.');
        expect([c.id, root.join('.')]).toEqual([c.id, 'levelupstudyhub.com']);
        expect([c.id, SITE_SUBDOMAINS.includes(sub) || NEW_NAME_SUBDOMAINS.includes(sub)]).toEqual([c.id, true]);
      }
    });

    it('never strikes a price through outside a sale', () => {
      const { container } = render(<CodingCourses />);
      expect(container.querySelector('s')).toBeNull();
      expect(screen.queryByText(new RegExp(promo.label))).not.toBeInTheDocument();
    });
  });

  describe('Pro call-out (in place of the old bundle)', () => {
    it('says Pro covers every course and certification, for the Pro price, and links to the plans', () => {
      render(<CodingCourses />);
      expect(within(proCallout()).getByText(PRO_YEARLY)).toBeInTheDocument();
      expect(proCallout()).toHaveTextContent('every live course and every certification');
      expect(proCallout()).toHaveTextContent(/each new course as it launches/);
      expect(within(proCallout()).getByRole('link', { name: 'See Pro' })).toHaveAttribute('href', '#plans');
    });
  });

  describe('more courses', () => {
    const other = OTHER_COURSES[0];
    const card = () => courseCard(other.title);
    const withLive = (live, fn) => { const was = other.live; other.live = live; try { fn(); } finally { other.live = was; } };

    it('re-exports the list and keeps it apart from the four main courses', () => {
      expect(OTHER_EXPORTED).toBe(OTHER_COURSES);
      expect(OTHER_COURSES.length).toBeGreaterThan(0);
      expect(COURSES.map((c) => c.id)).not.toContain(other.id);
    });

    it('shows modules, hours, blurb and price once live, and says Pro includes it', () => {
      withLive(true, () => {
        render(<CodingCourses />);
        const c = within(card());
        expect(c.getByText(`${other.modules} modules · about ${other.hours} hours`)).toBeInTheDocument();
        expect(c.getByText(other.blurb)).toBeInTheDocument();
        expect(card()).toHaveTextContent(`${PRODUCT_MONTHLY}/month or ${PRODUCT_YEARLY}/year`);
        expect(c.getByText(/included in pro/i)).toBeInTheDocument();
      });
    });

    it('is a card without a link while its site is not live', () => {
      withLive(false, () => {
        render(<CodingCourses />);
        expect(card().tagName).toBe('DIV');
        expect(within(card()).getByText('Coming soon')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: new RegExp(other.title) })).not.toBeInTheDocument();
      });
    });

    // Like the coming-soon cards of catalog.js: no price, no Pro note and no lesson count before launch
    it('shows no price, Pro note or size while its site is not live', () => {
      withLive(false, () => {
        render(<CodingCourses />);
        expect(card()).not.toHaveTextContent(/\$\d|\/month|\/year|included in pro|\bmodules\b|\btutorials\b|\bhours\b/i);
        expect(within(card()).getByText(other.blurb)).toBeInTheDocument();
      });
    });

    it('links to its site through onThisName once live', () => {
      withLive(true, () => {
        render(<CodingCourses />);
        expect(card()).toHaveAttribute('href', onPageName(other.url));
        expect(within(card()).getByText(/start free/i)).toBeInTheDocument();
      });
    });

    it('shows every course that is not live yet as a coming-soon card, with no count and no price', () => {
      render(<CodingCourses />);
      for (const c of OTHER_COURSES.filter((x) => !x.live)) {
        const el = courseCard(c.title);
        expect(el.tagName).toBe('DIV');
        expect(within(el).getByText('Coming soon')).toBeInTheDocument();
        expect(el).not.toHaveTextContent(/modules|tutorials ·|hours|undefined|\$\d|\/month|\/year/);
      }
    });

    it('counts tutorials for a course that has tutorials instead of modules', () => {
      const react = OTHER_COURSES.find((c) => c.id === 'react');
      const was = { tutorials: react.tutorials, hours: react.hours };
      Object.assign(react, { tutorials: 4, hours: 20 });
      try {
        render(<CodingCourses />);
        expect(within(courseCard(react.title)).getByText('4 tutorials · about 20 hours')).toBeInTheDocument();
      } finally { Object.assign(react, was); }
    });

    it('takes part in sales like the other courses once live', () => {
      at(promo.start + MINUTE);
      withLive(true, () => {
        render(<CodingCourses />);
        expect(within(card()).getByText(discounted(PRODUCT_MONTHLY, promo.single))).toBeInTheDocument();
      });
    });
  });

  describe('during a sale', () => {
    it('shows each course at the sale price, monthly and yearly, with the full prices struck through', () => {
      at(promo.start + MINUTE);
      render(<CodingCourses />);
      for (const c of COURSES) {
        const card = courseCard(c.title);
        expect(within(card).getByText(discounted(PRODUCT_MONTHLY, promo.single))).toBeInTheDocument();
        expect(within(card).getByText(discounted(PRODUCT_YEARLY, promo.single))).toBeInTheDocument();
        expect([...card.querySelectorAll('s')].map((s) => s.textContent)).toEqual([PRODUCT_MONTHLY, PRODUCT_YEARLY]);
      }
    });

    it('keeps full prices while the sale is only being teased', () => {
      at(promo.teaseFrom + MINUTE);
      const { container } = render(<CodingCourses />);
      expect(container.querySelector('s')).toBeNull();
      expect(screen.getAllByText(PRODUCT_MONTHLY)).toHaveLength(PRICED_COURSES);
    });

    it('goes back to full price the moment the sale ends', () => {
      at(promo.end);
      const { container } = render(<CodingCourses />);
      expect(container.querySelector('s')).toBeNull();
      expect(screen.queryByText(discounted(PRODUCT_MONTHLY, promo.single))).not.toBeInTheDocument();
    });
  });
});

describe('tracks (src/data/catalog.js)', () => {
  it('shows the tracks in order, Work with AI first and code last, each with its blurb', () => {
    render(<CodingCourses />);
    const shown = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
      .filter((t) => TRACKS.some((tr) => tr.title === t));
    expect(shown).toEqual(TRACKS.map((t) => t.title));
    expect(shown[0]).toBe('Work with AI');
    expect(shown.at(-1)).toBe('Build With Code');
    for (const t of TRACKS) expect(within(trackGroup(t.title)).getByText(t.blurb)).toBeInTheDocument();
  });

  it('puts every course card in its own track, once', () => {
    render(<CodingCourses />);
    const all = [...NEW_COURSES, GIS_CARD, ...COURSES, ...OTHER_COURSES];
    for (const c of all) {
      const trackId = c.track || trackOf(c);
      const track = TRACKS.find((t) => t.id === trackId);
      expect(within(trackGroup(track.title)).getByRole('heading', { name: c.title, level: 4 })).toBeInTheDocument();
    }
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(all.length);
  });

  it.each(NEW_COURSES.map((c) => [c.title, c]))('%s: a coming-soon card with its blurb, and no link, price, count or date', (_, c) => {
    render(<CodingCourses />);
    const card = courseCard(c.title);
    expect(card.tagName).toBe('DIV');
    expect(card).toHaveClass('coming-soon');
    expect(within(card).getByText(c.blurb)).toBeInTheDocument();
    expect(within(card).getByText('Coming soon')).toBeInTheDocument();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
    expect(card).not.toHaveTextContent(/\$\d|\/month|\/year|\btutorials\b|\bmodules\b|\bhours\b|\b20\d\d\b|\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/i);
  });

  it('links the Maps track to the GIS page on this site', () => {
    render(<CodingCourses />);
    expect(courseCard(GIS_CARD.title)).toHaveAttribute('href', `${import.meta.env.BASE_URL}gis/`);
    expect(courseCard(GIS_CARD.title)).toHaveTextContent(/coming soon/i);
  });
});

describe('PromoBanner', () => {
  const banner = () => screen.queryByRole('note');

  it('is hidden before the sale is teased and after it ends', () => {
    at(promo.teaseFrom - MINUTE);
    const { container, unmount } = render(<PromoBanner />);
    expect(container).toBeEmptyDOMElement();
    unmount();
    at(promo.end);
    const again = render(<PromoBanner />);
    expect(again.container).toBeEmptyDOMElement();
  });

  it('announces the coming sale during the teaser, without saying it is applied yet', () => {
    at(promo.teaseFrom + MINUTE);
    render(<PromoBanner />);
    expect(banner()).toHaveTextContent(`${promo.label} starts ${promo.starts}`);
    expect(banner()).toHaveTextContent(`${promo.single}% off the first payment of every course and certification`);
    expect(banner()).toHaveTextContent(`${promo.pro}% off your first year of Pro`);
    expect(banner()).not.toHaveTextContent(/bundle|developer path/i);
    expect(banner()).not.toHaveTextContent(/applied at checkout/i);
  });

  it.each([
    ['from its first moment', () => promo.start],
    ['until its last moment', () => promo.end - 1],
  ])('shows the running sale %s', (_, time) => {
    at(time());
    render(<PromoBanner />);
    expect(banner()).toHaveTextContent(`${promo.label}: ${promo.single}% off the first payment of every course and certification`);
    expect(banner()).toHaveTextContent(`until ${promo.ends}`);
    expect(banner()).toHaveTextContent(/applied at checkout/i);
    expect(banner()).not.toHaveTextContent(/starts/i);
  });
});

describe('the go-to line and its rows (catalog.js GO_TO)', () => {
  it('says what the courses are for in one line, with "go-to person" in the Level Up gradient', () => {
    render(<CodingCourses />);
    const line = screen.getByText((_, el) => el?.classList.contains('courses-goto-line') && el.textContent === `${GO_TO_LINE.before}${GO_TO_LINE.highlight}${GO_TO_LINE.after}`);
    expect(line.querySelector('.highlight')).toHaveTextContent(GO_TO_LINE.highlight);
  });

  it('pairs each job with its course: a live one links to its site on this name, one not live says coming soon with no link', () => {
    render(<CodingCourses />);
    const list = screen.getByRole('list', { name: /go-to person/i });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(GO_TO.length);
    for (const row of goToRows()) {
      const li = rows.find((el) => el.textContent.startsWith(row.task));
      expect(li, row.task).toBeTruthy();
      if (row.live) {
        expect(within(li).getByRole('link', { name: new RegExp(row.title) })).toHaveAttribute('href', onPageName(row.url));
      } else {
        expect(within(li).queryByRole('link')).toBeNull();
        expect(li).toHaveTextContent(`${row.title} · coming soon`);
      }
    }
  });
});
