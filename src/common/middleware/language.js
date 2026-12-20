import { resolveLanguage } from '../i18n/index.js';

// Sets req.lang ('ar' | 'en') from Accept-Language, and tells the client what was used.
export function language(req, res, next) {
  req.lang = resolveLanguage(req.headers['accept-language']);
  res.set('Content-Language', req.lang);
  res.vary('Accept-Language');
  next();
}
