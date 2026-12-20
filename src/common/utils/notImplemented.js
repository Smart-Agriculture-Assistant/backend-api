import { AppError } from '../errors/AppError.js';

export const notImplemented = (feature) => (_req, _res, next) =>
  next(new AppError(501, 'not_implemented', { params: { feature } }));
