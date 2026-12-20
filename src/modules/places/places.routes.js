import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import * as controller from './places.controller.js';
import { createPlaceRules } from './places.validators.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', createPlaceRules, validate, controller.create);

export default router;
