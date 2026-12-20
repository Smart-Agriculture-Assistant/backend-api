import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env.js';
import { AppError } from '../errors/AppError.js';

// Limits are per client IP (see TRUST_PROXY in env.js). Off in tests unless RATE_LIMIT_IN_TEST=1.
export function limiter({ windowMs, limit }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.isTest && process.env.RATE_LIMIT_IN_TEST !== '1',
    handler: (_req, _res, next) => next(new AppError(429, 'rate_limited')),
  });
}
