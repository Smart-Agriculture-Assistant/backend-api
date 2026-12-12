import { validationResult } from 'express-validator';
import { AppError } from '../errors/AppError.js';

// Put after express-validator rules: [...rules, validate, controller]
export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return next(new AppError(422, 'Validation failed', details));
}
