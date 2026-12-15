import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import * as controller from './profile.controller.js';
import { updateProfileRules, deleteAccountRules } from './profile.validators.js';

const router = Router();

router.use(authenticate);

router.get('/', controller.getProfile);
router.patch('/', updateProfileRules, validate, controller.updateProfile);
router.delete('/', deleteAccountRules, validate, controller.deleteAccount);

export default router;
