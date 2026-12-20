import { body } from 'express-validator';

const text = (field, max = 60) =>
  body(field)
    .optional({ nullable: true })
    .isString()
    .withMessage('text_length')
    .bail()
    .trim()
    .isLength({ min: 1, max })
    .withMessage('text_length');

const PROFILE_KEYS = ['name', 'governorate', 'city', 'language', 'userType', 'lat', 'lng'];

export const updateProfileRules = [
  body('name')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('name_length'),
  text('governorate'),
  text('city'),
  body('language').optional().isIn(['ar', 'en']).withMessage('language_invalid'),
  body('userType').optional().isIn(['home', 'farm']).withMessage('user_type_invalid'),
  body('lat')
    .optional({ nullable: true })
    .isFloat({ min: -90, max: 90 })
    .withMessage('lat_invalid')
    .toFloat(),
  body('lng')
    .optional({ nullable: true })
    .isFloat({ min: -180, max: 180 })
    .withMessage('lng_invalid')
    .toFloat(),
  body().custom((_value, { req }) => {
    const b = req.body ?? {};
    if (!PROFILE_KEYS.some((key) => b[key] !== undefined)) throw new Error('no_fields');
    // Coordinates are a pair: both numbers, or both null to clear.
    if ((b.lat === undefined) !== (b.lng === undefined) || (b.lat === null) !== (b.lng === null)) {
      throw new Error('coordinates_pair');
    }
    return true;
  }),
];

// Delete account: email accounts must confirm with their password; guest, phone and Google
// accounts have none. (The service decides; the body is optional here.)
export const deleteAccountRules = [
  body('password').optional().isString().withMessage('field_invalid'),
];

const bool = (field) => body(field).isBoolean({ strict: true }).withMessage('boolean_invalid');

export const remindersRules = [
  bool('enabled'),
  body('time')
    .isString()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('time_invalid'),
  bool('water'),
  bool('tasks'),
  bool('seasonTips'),
];
