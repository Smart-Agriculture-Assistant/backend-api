import { Router } from 'express';
import { validate } from '../../common/middleware/validate.js';
import { authenticate, optionalAuthenticate } from '../../common/middleware/authenticate.js';
import { limiter } from '../../common/middleware/rateLimit.js';
import * as controller from './auth.controller.js';
import {
  registerRules,
  loginRules,
  refreshRules,
  logoutRules,
  changePasswordRules,
  otpRequestRules,
  otpVerifyRules,
  googleRules,
  upgradeRules,
} from './auth.validators.js';

const router = Router();

const MIN_15 = 15 * 60 * 1000;
const passwordLimiter = limiter({ windowMs: MIN_15, limit: 10 }); // register + login
const otpRequestLimiter = limiter({ windowMs: MIN_15, limit: 5 });
const otpVerifyLimiter = limiter({ windowMs: MIN_15, limit: 10 });
const googleLimiter = limiter({ windowMs: MIN_15, limit: 20 });
const guestLimiter = limiter({ windowMs: 60 * MIN_15, limit: 20 });
const refreshLimiter = limiter({ windowMs: MIN_15, limit: 60 });

router.post('/register', passwordLimiter, registerRules, validate, controller.register);
router.post('/login', passwordLimiter, loginRules, validate, controller.login);

router.post('/otp/request', otpRequestLimiter, otpRequestRules, validate, controller.requestOtp);
router.post('/otp/verify', otpVerifyLimiter, otpVerifyRules, validate, controller.verifyOtp);
router.post('/google', googleLimiter, googleRules, validate, controller.google);
router.post('/guest', guestLimiter, controller.guest);
router.post(
  '/guest/upgrade',
  authenticate,
  otpVerifyLimiter,
  upgradeRules,
  validate,
  controller.upgradeGuest,
);

router.post('/refresh', refreshLimiter, refreshRules, validate, controller.refresh);
router.post('/logout', optionalAuthenticate, logoutRules, validate, controller.logout);
router.post(
  '/change-password',
  authenticate,
  changePasswordRules,
  validate,
  controller.changePassword,
);

export default router;
