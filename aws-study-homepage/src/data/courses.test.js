import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { OTHER_COURSES, courseSize } from './courses';

// The "N modules · about H hours" line of a course in OTHER_COURSES: the hub card and the crawler copy
// (src/data/homePage.js, used by vite.config.js) both say it, and a course without its numbers yet must say nothing, never "undefined"
describe('courseSize', () => {
  it('counts modules, else tutorials', () => {
    expect(courseSize({ modules: 9, hours: 8 })).toEqual({ count: '9 modules', hours: 8 });
    expect(courseSize({ tutorials: 4, hours: 20 })).toEqual({ count: '4 tutorials', hours: 20 });
  });

  it('is null while the count or the hours are unknown or zero', () => {
    for (const c of [{}, { hours: 8 }, { modules: 9 }, { tutorials: 4 }, { modules: 0, hours: 8 }, { tutorials: 4, hours: 0 }]) {
      expect(courseSize(c)).toBeNull();
    }
  });

  it('a live course has both numbers (it is listed with them for crawlers)', () => {
    for (const c of OTHER_COURSES.filter((x) => x.live)) expect(courseSize(c), c.title).not.toBeNull();
  });

  it('is what the crawler copy uses, not the raw fields', () => {
    const config = readFileSync(join(process.cwd(), 'src', 'data', 'homePage.js'), 'utf8');
    const other = config.slice(config.indexOf('function otherCourses'), config.indexOf('function staticPage'));
    expect(other.length).toBeGreaterThan(0);
    expect(other).toContain('courseSize(c)');
    expect(other).not.toMatch(/c\.modules|c\.tutorials/);
  });
});
