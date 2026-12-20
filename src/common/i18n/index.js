import { messages } from './messages.js';

export const SUPPORTED_LANGUAGES = ['ar', 'en'];
export const DEFAULT_LANGUAGE = 'ar';

// Picks ar or en from an Accept-Language header ("ar", "en-US,en;q=0.9", "fr;q=0.8,ar;q=0.5").
// Anything unsupported or missing falls back to Arabic.
export function resolveLanguage(header) {
  if (!header || typeof header !== 'string') return DEFAULT_LANGUAGE;
  const candidates = header
    .split(',')
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const quality = q ? Number(q.slice(2)) : 1;
      return {
        lang: tag.trim().toLowerCase().split('-')[0],
        quality: Number.isNaN(quality) ? 0 : quality,
        index,
      };
    })
    .filter((c) => c.quality > 0 && SUPPORTED_LANGUAGES.includes(c.lang))
    .sort((a, b) => b.quality - a.quality || a.index - b.index);
  return candidates[0]?.lang ?? DEFAULT_LANGUAGE;
}

export const hasMessage = (code) => Object.hasOwn(messages, code);

export function translate(code, lang = DEFAULT_LANGUAGE, params = {}) {
  const entry = messages[code] ?? messages.internal_error;
  const text = entry[lang] ?? entry[DEFAULT_LANGUAGE];
  return text.replace(/\{(\w+)\}/g, (match, key) => (key in params ? String(params[key]) : match));
}

// For stored texts like { ar: 'ريحان', en: 'Basil' }. Arabic when the language is missing.
export function localized(texts, lang = DEFAULT_LANGUAGE) {
  if (!texts) return null;
  return texts[lang] || texts[DEFAULT_LANGUAGE] || null;
}
