import { body } from 'express-validator';

const email = () =>
  body('email')
    .trim()
    .isEmail()
    .withMessage('email_invalid')
    .bail()
    .isLength({ max: 254 })
    .withMessage('email_invalid')
    .bail()
    .toLowerCase();

// bcrypt only reads the first 72 BYTES. Arabic letters take 2 bytes, so check bytes, not letters.
const passwordFits = (value) =>
  typeof value === 'string' &&
  value.length >= 8 &&
  value.length <= 72 &&
  Buffer.byteLength(value, 'utf8') <= 72;

const password = (field = 'password') =>
  body(field).custom(passwordFits).withMessage('password_length');

// 0100 123 4567 and +20 100-123-4567 both become +201001234567.
export function normalizePhone(value) {
  if (typeof value !== 'string') return value;
  let phone = value.replace(/[\s\-().]/g, '');
  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  if (/^01[0125]\d{8}$/.test(phone)) phone = `+2${phone}`;
  return phone;
}

const phone = () =>
  body('phone')
    .customSanitizer(normalizePhone)
    .matches(/^\+[1-9]\d{7,14}$/)
    .withMessage('phone_invalid');

const code = () =>
  body('code')
    .isString()
    .matches(/^\d{6}$/)
    .withMessage('otp_format');

const idToken = () =>
  body('idToken').isString().isLength({ min: 10, max: 4096 }).withMessage('field_invalid');

const displayName = () =>
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('name_length');

export const registerRules = [displayName(), email(), password()];

export const loginRules = [
  email(),
  body('password')
    .isString()
    .withMessage('field_required')
    .bail()
    .notEmpty()
    .withMessage('field_required'),
];

export const refreshRules = [
  body('refreshToken')
    .isString()
    .withMessage('field_required')
    .bail()
    .notEmpty()
    .withMessage('field_required'),
];

// Logout works with a refresh token (this device) or, without a body, with a valid access
// token (all devices). It never fails: logging out twice is fine.
export const logoutRules = [
  body('refreshToken').optional().isString().withMessage('field_invalid'),
];

export const changePasswordRules = [
  body('currentPassword')
    .isString()
    .withMessage('field_required')
    .bail()
    .notEmpty()
    .withMessage('field_required'),
  password('newPassword'),
  body('newPassword')
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('password_same_as_current'),
];

export const otpRequestRules = [phone()];
export const otpVerifyRules = [phone(), code()];
export const googleRules = [idToken()];

// Upgrade a guest: exactly one of
//   { email, password, name? }  |  { phone, code }  |  { idToken }
export const upgradeRules = [
  body().custom((_value, { req }) => {
    const b = req.body ?? {};
    const ok = (b.email && b.password) || (b.phone && b.code) || b.idToken;
    if (!ok) throw new Error('auth_method_required');
    return true;
  }),
  body('email').optional().trim().isEmail().withMessage('email_invalid').bail().toLowerCase(),
  body('password').optional().custom(passwordFits).withMessage('password_length'),
  body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('name_length'),
  body('phone')
    .optional()
    .customSanitizer(normalizePhone)
    .matches(/^\+[1-9]\d{7,14}$/)
    .withMessage('phone_invalid'),
  body('code')
    .optional()
    .isString()
    .matches(/^\d{6}$/)
    .withMessage('otp_format'),
  body('idToken')
    .optional()
    .isString()
    .isLength({ min: 10, max: 4096 })
    .withMessage('field_invalid'),
];
