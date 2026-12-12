import { body } from 'express-validator';

const email = body('email')
  .trim()
  .isEmail()
  .withMessage('A valid email is required')
  .bail()
  .toLowerCase();
const password = (field) =>
  body(field).isString().isLength({ min: 8, max: 72 }).withMessage('Must be 8 to 72 characters');
const refreshToken = body('refreshToken')
  .isString()
  .notEmpty()
  .withMessage('refreshToken is required');

export const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  email,
  password('password'),
];
export const loginRules = [email, body('password').isString().notEmpty()];
export const refreshRules = [refreshToken];
export const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('currentPassword is required'),
  password('newPassword'),
];
