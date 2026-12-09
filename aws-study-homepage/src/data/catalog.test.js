import { describe, it, expect } from 'vitest';
import { TRACKS, NEW_COURSES, GIS_CARD, COURSE_TRACK, trackOf } from './catalog';
import { COURSES, OTHER_COURSES } from './courses';
import { HERO_SLIDES } from './heroSlides';
import { staticPage, structuredData } from './homePage';

const trackIds = TRACKS.map((t) => t.id);

describe('catalog: the Courses section by track', () => {
  it('has unique track ids and titles, beginners first and the coding courses last', () => {
    expect(new Set(trackIds).size).toBe(TRACKS.length);
    expect(new Set(TRACKS.map((t) => t.title)).size).toBe(TRACKS.length);
    expect(trackIds[0]).toBe('start-here');
    expect(trackIds.indexOf('data-analytics')).toBe(1);
    expect(trackIds.at(-1)).toBe('code');
    for (const t of TRACKS) expect(t.blurb.trim()).not.toBe('');
  });

  it('gives every course one known track, and every track at least one course', () => {
    const all = [...NEW_COURSES, GIS_CARD, ...COURSES, ...OTHER_COURSES];
    const ids = all.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length); // a course launched into courses.js leaves NEW_COURSES
    for (const c of all) expect(trackIds, c.id).toContain(c.track || trackOf(c));
    for (const id of Object.keys(COURSE_TRACK)) expect(OTHER_COURSES.map((c) => c.id)).toContain(id);
    for (const t of trackIds) expect(all.some((c) => (c.track || trackOf(c)) === t), t).toBe(true);
  });

  it('keeps the announced courses to what the hub can promise: no price, date, count, link or earnings claim', () => {
    expect(NEW_COURSES.length).toBeGreaterThan(0);
    for (const c of NEW_COURSES) {
      expect(Object.keys(c).sort(), c.id).toEqual(['blurb', 'color', 'id', 'mark', 'title', 'track']);
      expect(c.color, c.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(c.mark.length, c.id).toBeLessThanOrEqual(4);
      const text = `${c.title} ${c.blurb}`;
      expect(text, c.id).not.toMatch(/\$|\d|https?:|salary|earn|income|guarantee|certified/i);
    }
  });

  it('has the Data Analytics catalogue the owner asked for', () => {
    const data = NEW_COURSES.filter((c) => c.track === 'data-analytics').map((c) => c.id);
    expect(data[0]).toBe('data-analytics-basics');
    expect(data).toEqual(expect.arrayContaining(['spreadsheets', 'sql-for-analysts', 'dashboards', 'statistics', 'python-for-data']));
  });

  it('links the Maps track to the hub\'s own GIS page, not to a course site', () => {
    expect(GIS_CARD.href).toBe('/gis/');
  });
});

describe('the page crawlers see (homePage.js, written into index.html by vite.config.js)', () => {
  const page = staticPage();
  const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

  it('has one h1, the words of the hero\'s first slide, not an AWS headline', () => {
    const h1s = [...page.matchAll(/<h1>([\s\S]*?)<\/h1>/g)].map((m) => text(m[1]));
    const s = HERO_SLIDES[0];
    expect(h1s).toEqual([`${s.before}${s.highlight}${s.after}`]);
    expect(h1s[0]).not.toMatch(/\bAWS\b/);
    expect(page).toContain(s.subtitle);
  });

  // The crawlers' copy has no badge, so the subtitle itself must say the courses it names are not out yet
  it('says in the first slide\'s subtitle that its courses are on the way while none of them is live', () => {
    const s = HERO_SLIDES[0];
    const launched = NEW_COURSES.some((c) => OTHER_COURSES.some((o) => o.id === c.id && o.live));
    if (s.soon && !launched) expect(s.subtitle).toMatch(/coming soon|on the way/i);
  });

  it('lists the courses by track before the plans and the AWS certifications', () => {
    const h2s = [...page.matchAll(/<h2>([\s\S]*?)<\/h2>/g)].map((m) => text(m[1]));
    expect(h2s.slice(0, 3)).toEqual(['Courses for the Job You Have', 'Plans', 'AWS Certifications']);
    for (const t of TRACKS) expect(page).toContain(`<h3>${t.title}</h3>`);
    for (const c of NEW_COURSES) expect(text(page)).toContain(`${c.title} (coming soon)`);
  });

  it('never links a course that is not live', () => {
    for (const c of OTHER_COURSES.filter((x) => !x.live)) expect(page).not.toContain(`href="${c.url}"`);
  });

  it('lists the courses before the certifications in the structured data, and never names the site AWS-only', () => {
    const graph = structuredData()['@graph'];
    const list = graph.find((n) => n['@type'] === 'ItemList');
    expect(list.name).not.toMatch(/^AWS/);
    const courses = graph.filter((n) => n['@type'] === 'Course');
    expect(courses[0].name).toBe(COURSES[0].title);
    expect(courses.at(-1).name).toMatch(/practice exam/);
  });
});
