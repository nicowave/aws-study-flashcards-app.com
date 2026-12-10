// The hub's Courses section (#courses): every course, grouped by track (src/data/catalog.js), beginners' tracks
// first. Live courses link to their site and show their price; courses not live yet are cards without a link
// or a price.
// Each live course is its own subscription (bought on its site); Pro covers all of them.
import React from 'react';
import { currentPromotion } from '../services/offers';
import { COURSES, OTHER_COURSES, courseSize } from '../data/courses';
import { TRACKS, NEW_COURSES, GIS_CARD, GO_TO_LINE, trackOf } from '../data/catalog';
import { goToRows } from '../data/goTo';
import { PRO_YEARLY, PRO_TRIAL_DAYS } from '../data/prices';
import { ProductPrice } from './Pricing';
import { onThisName } from '../config/auth.config';

export { COURSES, OTHER_COURSES };

const Mark = ({ c }) => (
  <span className="cert-icon course-mark mono" style={{ background: `${c.color}22`, color: c.color }}>{c.mark}</span>
);

// One of the four coding courses (always live)
const CourseCard = ({ c, sale }) => (
  <a href={onThisName(c.url)} className="cert-card course-card">
    <div className="cert-card-header">
      <Mark c={c} />
      <span className="cert-level" style={{ color: c.color }}>{c.tutorials} tutorials · about {c.hours} hours</span>
    </div>
    <h4 className="cert-name">{c.title}</h4>
    <p className="cert-description">{c.blurb}</p>
    <p className="cert-price"><ProductPrice percent={sale?.single} /></p>
    <span className="course-go">Start free →</span>
  </a>
);

// A course from OTHER_COURSES: it has a plan and a site, live or not yet. Not live, it shows only its blurb.
const OtherCourseCard = ({ c, sale }) => {
  const size = courseSize(c);
  const body = (
    <>
      <div className="cert-card-header">
        <Mark c={c} />
        {/* A course without its numbers yet has no count: no line rather than a made-up one */}
        {c.live && size ? <span className="cert-level" style={{ color: c.color }}>{size.count} · about {size.hours} hours</span> : null}
      </div>
      <h4 className="cert-name">{c.title}</h4>
      <p className="cert-description">{c.blurb}</p>
      {/* Until it is live it looks like the other coming-soon cards: no price, no Pro note, no size (catalog.js) */}
      {c.live && <p className="cert-price"><ProductPrice percent={sale?.single} /></p>}
      {c.live && <p className="course-note">Included in Pro.</p>}
      <span className="course-go">{c.live ? 'Start free →' : 'Coming soon'}</span>
    </>
  );
  // Not live yet: a card, not a link, so nobody lands on a site that doesn't answer
  return c.live
    ? <a href={onThisName(c.url)} className="cert-card course-card">{body}</a>
    : <div className="cert-card course-card coming-soon">{body}</div>;
};

// A course announced in catalog.js: no site, no price, no counts yet
const SoonCard = ({ c }) => (
  <div className="cert-card course-card coming-soon">
    <div className="cert-card-header"><Mark c={c} /></div>
    <h4 className="cert-name">{c.title}</h4>
    <p className="cert-description">{c.blurb}</p>
    <span className="course-go">Coming soon</span>
  </div>
);

// The GIS track's own page on the hub (a page of this site, under the build's root)
const GisCard = ({ c }) => (
  <a href={`${import.meta.env.BASE_URL}${c.href.slice(1)}`} className="cert-card course-card">
    <div className="cert-card-header"><Mark c={c} /></div>
    <h4 className="cert-name">{c.title}</h4>
    <p className="cert-description">{c.blurb}</p>
    <span className="course-go">Coming soon: see the GIS track →</span>
  </a>
);

const cardsFor = (trackId, sale) => [
  ...NEW_COURSES.filter((c) => c.track === trackId && !OTHER_COURSES.some((o) => o.id === c.id))
    .map((c) => <SoonCard key={c.id} c={c} />),
  ...(GIS_CARD.track === trackId ? [<GisCard key={GIS_CARD.id} c={GIS_CARD} />] : []),
  ...COURSES.filter((c) => trackOf(c) === trackId).map((c) => <CourseCard key={c.id} c={c} sale={sale} />),
  ...OTHER_COURSES.filter((c) => trackOf(c) === trackId).map((c) => <OtherCourseCard key={c.id} c={c} sale={sale} />),
];

const CodingCourses = () => {
  const promo = currentPromotion();
  const sale = promo?.live ? promo.promo : null;

  return (
    <section id="courses" className="certifications-section courses-section">
      <div className="section-header">
        <h2 className="section-title">Courses for the Job You Have</h2>
        {/* What the courses are for, in a line (catalog.js GO_TO_LINE), then the jobs it can mean (GO_TO) */}
        <p className="courses-goto-line">
          {GO_TO_LINE.before}<span className="highlight">{GO_TO_LINE.highlight}</span>{GO_TO_LINE.after}
        </p>
        <p className="section-subtitle">
          Start with everyday tech, AI and data, then go as far as you want: automation, maps, languages and code.
          Learn enough to understand what AI does for you, check it, and do the work yourself.
        </p>
      </div>
      <ul className="courses-goto" aria-label="Be the go-to person for">
        {goToRows().map((r) => (
          <li key={r.id} className="courses-goto-row">
            <span className="courses-goto-task">{r.task}</span>
            {/* A live course links to its site; one not live yet only says so (no link, no price) */}
            {r.live
              ? <a href={onThisName(r.url)} className="courses-goto-course">{r.title} →</a>
              : <span className="courses-goto-course">{r.title} <span className="courses-goto-soon">· coming soon</span></span>}
          </li>
        ))}
      </ul>
      {TRACKS.map((track) => {
        const cards = cardsFor(track.id, sale);
        if (cards.length === 0) return null;
        return (
          // A <section>, so a link to /#track-code also lands there when the page opens on it (App.jsx's hash jump)
          <section key={track.id} className="category-group course-track" id={`track-${track.id}`}>
            <div className="category-header">
              <h3 className="category-title">{track.title}</h3>
              <p className="category-description">{track.blurb}</p>
            </div>
            <div className="cert-grid">{cards}</div>
          </section>
        );
      })}
      <div className="courses-pro-card">
        <div>
          <h3>Every course and every certification: Pro</h3>
          <p>
            Pro unlocks every live course and every certification for <strong className="mono">{PRO_YEARLY}</strong> a
            year, with a {PRO_TRIAL_DAYS}-day free trial for first-time members, and each new course as it launches. One
            course on its own is billed monthly or yearly on its site.
          </p>
        </div>
        <a href="#plans" className="btn btn-primary">See Pro</a>
      </div>
    </section>
  );
};

export const PromoBanner = () => {
  const sale = currentPromotion();
  if (!sale) return null;
  const { promo, live } = sale;
  const deal = `${promo.single}% off the first payment of every course and certification, ${promo.pro}% off your first year of Pro`;
  return (
    <div className="promo-banner" role="note">
      <span aria-hidden="true">🎃</span>
      {live
        ? <span><strong>{promo.label}:</strong> {deal}, until {promo.ends}. Applied at checkout.</span>
        : <span><strong>{promo.label}</strong> starts {promo.starts}: {deal}, for one week.</span>}
    </div>
  );
};

export default CodingCourses;
