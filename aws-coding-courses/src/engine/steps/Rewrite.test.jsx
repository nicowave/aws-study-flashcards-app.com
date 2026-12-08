// @vitest-environment jsdom
// A writing step says plainly that only the key terms are checked, in the interface language.
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import Rewrite from './Rewrite';
import { LangProvider, STRINGS } from '../i18n';

const STEP = { target: 'es', task: 'Escribe.', mustUse: [{ any: ['despleg*'] }], model: 'Desplegamos la API hoy por la tarde.' };
const show = (lang) => render(
  <LangProvider languages={[lang]} defaultLanguage={lang}><Rewrite step={STEP} storageId={`rewrite-test-${lang}`} done={false} onDone={() => {}} /></LangProvider>,
);

describe('Rewrite', () => {
  afterEach(cleanup);

  for (const lang of ['en', 'es']) {
    it(`says how the text is checked (${lang})`, () => {
      show(lang);
      const note = screen.getByText(STRINGS[lang]['rewrite.howChecked']);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe(note.id);
    });
  }
});
