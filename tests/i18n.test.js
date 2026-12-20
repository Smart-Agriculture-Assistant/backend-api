import { describe, expect, test } from '@jest/globals';
import { localized, resolveLanguage, translate } from '../src/common/i18n/index.js';
import { messages } from '../src/common/i18n/messages.js';

describe('Accept-Language', () => {
  test.each([
    ['ar', 'ar'],
    ['en', 'en'],
    ['en-US,en;q=0.9', 'en'],
    ['ar-EG,ar;q=0.9,en;q=0.5', 'ar'],
    ['fr;q=0.9,en;q=0.5', 'en'],
    ['en;q=0.4,ar;q=0.8', 'ar'],
    ['fr', 'ar'],
    ['*', 'ar'],
    ['', 'ar'],
    [undefined, 'ar'],
  ])('%s -> %s', (header, expected) => {
    expect(resolveLanguage(header)).toBe(expected);
  });
});

describe('messages', () => {
  test('every message has Arabic and English', () => {
    for (const [code, entry] of Object.entries(messages)) {
      expect({ code, ar: Boolean(entry.ar) }).toEqual({ code, ar: true });
      expect({ code, en: Boolean(entry.en) }).toEqual({ code, en: true });
    }
  });

  test('placeholders are filled', () => {
    expect(translate('route_not_found', 'en', { method: 'GET', path: '/x' })).toBe(
      'Route not found: GET /x',
    );
  });

  test('Arabic is the fallback', () => {
    expect(localized({ ar: 'ريحان' }, 'en')).toBe('ريحان');
    expect(localized({ ar: 'ريحان', en: 'Basil' }, 'en')).toBe('Basil');
  });
});
