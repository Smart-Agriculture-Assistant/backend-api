import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import * as controller from './plants.controller.js';
import { listPlantsRules } from './plants.validators.js';

const router = Router();
router.use(authenticate);

router.get('/', listPlantsRules, validate, controller.list);
router.get('/:id', controller.get);

export default router;
