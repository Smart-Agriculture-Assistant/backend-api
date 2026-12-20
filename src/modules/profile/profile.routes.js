import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import * as controller from './profile.controller.js';
import { deleteAccountRules, remindersRules, updateProfileRules } from './profile.validators.js';

// Mounted at both /profile and /me (same router): the contract calls it /me.
const router = Router();
router.use(authenticate);

router.get('/', controller.get);
router.patch('/', updateProfileRules, validate, controller.update);
router.delete('/', deleteAccountRules, validate, controller.remove);

router.get('/reminders', controller.getReminders);
router.put('/reminders', remindersRules, validate, controller.putReminders);

export default router;
