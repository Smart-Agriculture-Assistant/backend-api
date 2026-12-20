import { body } from 'express-validator';

// snoozedUntil: an ISO date-time with an offset, e.g. 2026-12-20T15:00:00+02:00, or null.
export const snoozeRules = [
  body('snoozedUntil')
    .custom(
      (value) =>
        value === null ||
        (typeof value === 'string' &&
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(value) &&
          !Number.isNaN(new Date(value).getTime())),
    )
    .withMessage('snooze_invalid'),
];
