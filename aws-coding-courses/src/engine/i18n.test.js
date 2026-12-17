import { describe, it, expect } from 'vitest';
import { STRINGS, both, bothPt, isBoth, langsOf, languagesIn, pick, join, localize, translate, initialLanguage } from './i18n';
import { missingTranslations } from '../courses/validate';
import { svgChart } from './svgChart';

describe('interface strings', () => {
  it('has every English string in Spanish, of the same kind', () => {
    const missing = Object.keys(STRINGS.en).filter((k) => !(k in STRINGS.es));
    const extra = Object.keys(STRINGS.es).filter((k) => !(k in STRINGS.en));
    const kind = Object.keys(STRINGS.en).filter((k) => k in STRINGS.es && typeof STRINGS.en[k] !== typeof STRINGS.es[k]);
    expect({ missing, extra, kind }).toEqual({ missing: [], extra: [], kind: [] });
  });

  it('has every English string in Brazilian Portuguese, of the same kind', () => {
    const missing = Object.keys(STRINGS.en).filter((k) => !(k in STRINGS.pt));
    const extra = Object.keys(STRINGS.pt).filter((k) => !(k in STRINGS.en));
    const kind = Object.keys(STRINGS.en).filter((k) => k in STRINGS.pt && typeof STRINGS.en[k] !== typeof STRINGS.pt[k]);
    expect({ missing, extra, kind }).toEqual({ missing: [], extra: [], kind: [] });
  });

  it('writes the Portuguese strings without em dashes or semicolons (house style)', () => {
    const text = Object.values(STRINGS.pt).map((v) => (typeof v === 'function' ? v(2, 3, 'x', 'y') : v)).join('\n');
    expect(text).not.toMatch(/—|;/);
  });

  it('fills templates, falls back to English, and lets a course reword a string', () => {
    expect(translate('es', 'cards.known', [2, 5])).toBe('2 de 5 sabidas');
    expect(translate('fr', 'nav.signIn')).toBe('Sign in');
    expect(translate('en', 'no.such.key')).toBe('no.such.key');
    expect(translate('es', 'unit.name', [], { 'unit.name': 'Módulo' })).toBe('Módulo');
  });
});

describe('both() and localize()', () => {
  it('resolves only both() values, deeply, and leaves functions alone', () => {
    const check = () => true;
    const course = {
      title: both('Module', 'Módulo'),
      example: { en: 'plain data', es: 'datos' }, // not a both(): kept as is
      steps: [{ id: 'a', body: both('Hi', 'Hola'), check, options: [both('Yes', 'Sí'), 'OK'] }],
    };
    const es = localize(course, 'es');
    expect(es.title).toBe('Módulo');
    expect(es.example).toEqual({ en: 'plain data', es: 'datos' });
    expect(es.steps[0]).toMatchObject({ id: 'a', body: 'Hola', options: ['Sí', 'OK'] });
    expect(es.steps[0].check).toBe(check);
    expect(localize(course, 'en').steps[0].body).toBe('Hi');
    expect(isBoth(course.title) && !isBoth(course.example)).toBe(true);
    expect(pick(both('a', undefined), 'es')).toBe('a');
    expect(join(both('Hi', 'Hola'), '', 'table', null)).toEqual(both('Hi\n\ntable', 'Hola\n\ntable'));
  });
});

describe('a second language pair: English and Brazilian Portuguese', () => {
  it('resolves bothPt() values, joins them and falls back to English', () => {
    const course = { title: bothPt('Module', 'Módulo'), body: join(bothPt('Hi', 'Olá'), 'table') };
    expect(localize(course, 'pt')).toEqual({ title: 'Módulo', body: 'Olá\n\ntable' });
    expect(localize(course, 'en')).toEqual({ title: 'Module', body: 'Hi\n\ntable' });
    expect(langsOf(course.body)).toEqual(['en', 'pt']);
    expect(languagesIn([course, both('a', 'b')])).toEqual(['en', 'pt', 'es']);
    expect(pick(bothPt('a', undefined), 'pt')).toBe('a');
    expect(pick(bothPt(undefined, 'b'), 'en')).toBe('b');
    expect(join('a', 'b')).toEqual(both('a\n\nb', 'a\n\nb'));
  });

  it('checks a Portuguese course for missing texts and for Spanish ones', () => {
    expect(missingTranslations({ t: bothPt('Hi', 'Olá') }, 'c', [], ['pt', 'en'])).toEqual([]);
    expect(missingTranslations({ t: bothPt('Hi', '') }, 'c', [], ['pt', 'en'])).toEqual(['c.t (pt)']);
    expect(missingTranslations({ t: both('Hi', 'Hola') }, 'c', [], ['pt', 'en'])).toEqual(['c.t (pt)', 'c.t (es: not a language of this course)']);
    expect(missingTranslations({ t: bothPt('Hi', ['Olá']) }, 'c')).toEqual(['c.t (en and pt differ in kind)']);
    expect(missingTranslations({ t: both('Hi', 'Hola') }, 'c')).toEqual([]);
    expect(missingTranslations({ t: { [Object.getOwnPropertySymbols(both())[0]]: true, en: 'Hi' } }, 'c')).toEqual(['c.t (es)']);
  });

  it('draws one chart per language', () => {
    const chart = svgChart({ type: 'bar', title: bothPt('Deploys', 'Implantações'), labels: ['A', 'B'], values: [1, 2] });
    expect(langsOf(chart)).toEqual(['en', 'pt']);
    expect(chart.pt).toContain('Implantações');
    expect(chart.en).toContain('Deploys');
  });

  it('starts a Brazilian browser in Portuguese', () => {
    expect(initialLanguage(['pt', 'en'], 'pt', { browser: ['pt-BR'] })).toBe('pt');
    expect(initialLanguage(['pt', 'en'], 'pt', { browser: ['en-US'] })).toBe('en');
    expect(translate('pt', 'cards.known', [2, 5])).toBe('2 de 5 que você sabe');
  });
});

describe('initialLanguage', () => {
  const langs = ['es', 'en'];
  it('prefers the saved choice, then the browser, then the course default', () => {
    expect(initialLanguage(langs, 'es', { stored: 'en', browser: ['es-MX'] })).toBe('en');
    expect(initialLanguage(langs, 'es', { stored: 'fr', browser: ['en-US', 'es'] })).toBe('en');
    expect(initialLanguage(langs, 'es', { browser: ['de-DE'] })).toBe('es');
    expect(initialLanguage(langs, 'xx', {})).toBe('es');
  });
});
