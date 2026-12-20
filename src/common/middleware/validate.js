import { validationResult } from 'express-validator';
import { AppError } from '../errors/AppError.js';
import { hasMessage } from '../i18n/index.js';

// Validators use field codes from i18n/messages.js as their message (withMessage('email_invalid')).
// They become error.details[] = [{ field, code, message }] in the 422 answer.
export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array({ onlyFirstError: true }).map((e) => ({
    field: e.path || 'body',
    code: hasMessage(e.msg) ? e.msg : 'field_invalid',
  }));
  return next(AppError.validation(details));
}
