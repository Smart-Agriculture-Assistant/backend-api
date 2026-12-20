import { DEFAULT_LANGUAGE, hasMessage, translate } from '../i18n/index.js';

// MongoDB duplicate-key errors: tell which field collided.
const DUPLICATE_CODES = { email: 'email_taken', phone: 'phone_taken', googleId: 'google_taken' };

function normalize(err) {
  if (err?.name === 'AppError') {
    return {
      status: err.statusCode,
      code: err.code,
      params: err.params,
      details: err.details,
      headers: err.headers,
    };
  }
  if (err?.type === 'entity.parse.failed') return { status: 400, code: 'invalid_json' };
  if (err?.type === 'entity.too.large') return { status: 413, code: 'payload_too_large' };
  if (err?.name === 'ValidationError' && err.errors) {
    return {
      status: 422,
      code: 'validation_failed',
      details: Object.values(err.errors).map((e) => ({ field: e.path, code: 'field_invalid' })),
    };
  }
  if (err?.name === 'CastError') {
    return {
      status: 422,
      code: 'validation_failed',
      details: [{ field: err.path, code: 'field_invalid' }],
    };
  }
  if (err?.code === 11000) {
    const key = Object.keys(err.keyPattern ?? {})[0];
    return { status: 409, code: DUPLICATE_CODES[key] ?? 'already_exists' };
  }
  const status = err?.statusCode ?? err?.status;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return { status, code: 'bad_request' };
  }
  return { status: 500, code: 'internal_error' };
}

export function errorHandler(err, req, res, _next) {
  const lang = req.lang ?? DEFAULT_LANGUAGE;
  const { status, code, params = {}, details = [], headers = {} } = normalize(err);

  // Log real bugs. Expected failures (501 not built, 503 provider down) are AppErrors.
  if (status >= 500 && err?.name !== 'AppError') {
    console.error(err);
  }

  for (const [name, value] of Object.entries(headers)) res.set(name, value);

  res.status(status).json({
    error: {
      code: hasMessage(code) ? code : 'internal_error',
      message: translate(code, lang, params),
      details: details.map((d) => ({
        field: d.field,
        code: d.code,
        message: translate(d.code, lang),
      })),
    },
  });
}
