import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import * as controller from './userPlants.controller.js';
import {
  createUserPlantRules,
  listUserPlantsRules,
  updateUserPlantRules,
} from './userPlants.validators.js';

const router = Router();
router.use(authenticate);

router.get('/', listUserPlantsRules, validate, controller.list);
router.post('/', createUserPlantRules, validate, controller.create);
router.get('/:id', controller.get);
router.patch('/:id', updateUserPlantRules, validate, controller.update);
router.delete('/:id', controller.remove);

export default router;
