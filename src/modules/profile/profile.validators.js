import { body } from 'express-validator';

// Only fields listed here can ever be updated through PATCH /profile
// (email, password and role are deliberately not editable here).
export const updateProfileRules = [
  body('name')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ max: 100 }),
  body('governorate').optional().isString().trim().isLength({ min: 1, max: 60 }),
  body('language').optional().isIn(['ar', 'en']).withMessage('Must be "ar" or "en"'),
];

export const deleteAccountRules = [
  body('password').isString().notEmpty().withMessage('password is required'),
];
