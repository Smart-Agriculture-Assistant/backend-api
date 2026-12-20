import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../errors/AppError.js';

function readToken(req) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

function verify(token) {
  const payload = jwt.verify(token, env.jwt.accessSecret, { algorithms: ['HS256'] });
  return { id: payload.sub, role: payload.role ?? 'user' };
}

// 401 only when the access token is missing, wrong or expired (the app then refreshes it).
export function authenticate(req, _res, next) {
  const token = readToken(req);
  if (!token) return next(new AppError(401, 'unauthorized'));
  try {
    req.user = verify(token);
    return next();
  } catch {
    return next(new AppError(401, 'unauthorized'));
  }
}

// Reads the user when a valid token is sent, and lets the request through when it is not.
export function optionalAuthenticate(req, _res, next) {
  const token = readToken(req);
  if (token) {
    try {
      req.user = verify(token);
    } catch {
      // ignored on purpose
    }
  }
  next();
}

export const requireRole =
  (...roles) =>
  (req, _res, next) =>
    roles.includes(req.user?.role) ? next() : next(new AppError(403, 'forbidden'));
