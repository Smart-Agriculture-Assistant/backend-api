import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { notImplemented } from '../../common/utils/notImplemented.js';

// Module layout to follow when you build this out:
//   plants.routes.js  ->  plants.controller.js  ->  plants.service.js  ->  plants.model.js
const router = Router();

router.use(authenticate);
router.all('/', notImplemented('Plants'));

export default router;
