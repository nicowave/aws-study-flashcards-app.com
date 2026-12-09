// @vitest-environment jsdom
// Flashcard chips show learner-facing names in the interface language (a
// bilingual card's direction, a Tech Spanish group), and any other tag as written.
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import Cards from './Cards';
import { LangProvider, localize } from '../i18n';
import { cardsFor } from '../../courses/tech-spanish/glossary';

const show = (cards, lang) => render(
  <LangProvider languages={[lang]} defaultLanguage={lang}><Cards cards={localize(cards, lang)} onFinish={() => {}} /></LangProvider>,
);
const chips = () => [...document.querySelectorAll('.tag')].map((el) => el.textContent);

describe('Cards tags', () => {
  afterEach(cleanup);

  it('names a Tech Spanish card\'s group and direction in Spanish', () => {
    show(cardsFor(['deploy']), 'es');
    expect(chips()).toEqual(['Lo básico del desarrollo', 'Inglés → español']);
    expect(screen.queryByText('dev')).toBeNull();
  });

  it('names them in English', () => {
    show(cardsFor(['deploy'], { directions: ['es-en'] }), 'en');
    expect(chips()).toEqual(['Development basics', 'Spanish → English']);
  });

  it('shows any other tag as written (English-only courses are unchanged)', () => {
    show([{ id: 'a', front: 'Q', back: 'A', tags: ['security', 'cdk'], difficulty: 'easy' }], 'en');
    expect(chips()).toEqual(['security', 'cdk']);
  });
});
