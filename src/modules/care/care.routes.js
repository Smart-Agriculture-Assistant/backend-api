import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { notImplemented } from '../../common/utils/notImplemented.js';

// Module layout to follow when you build this out:
//   care.routes.js  ->  care.controller.js  ->  care.service.js  ->  care.model.js
const router = Router();

router.use(authenticate);
router.all('/', notImplemented('Plant care'));

export default router;
