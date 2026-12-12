import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../../config/env.js';
import { validate } from '../../common/middleware/validate.js';
import { authenticate } from '../../common/middleware/authenticate.js';
import * as controller from './auth.controller.js';
import { registerRules, loginRules, refreshRules, changePasswordRules } from './auth.validators.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
});

router.post('/register', authLimiter, registerRules, validate, controller.register);
router.post('/login', authLimiter, loginRules, validate, controller.login);
router.post('/refresh', refreshRules, validate, controller.refresh);
router.post('/logout', refreshRules, validate, controller.logout);
router.post(
  '/change-password',
  authenticate,
  changePasswordRules,
  validate,
  controller.changePassword,
);

export default router;
