import { AppError } from '../errors/AppError.js';

export function notFound(req, _res, next) {
  next(
    new AppError(404, 'route_not_found', {
      params: { method: req.method, path: req.originalUrl.split('?')[0] },
    }),
  );
}
