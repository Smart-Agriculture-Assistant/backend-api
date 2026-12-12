import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { notImplemented } from '../../common/utils/notImplemented.js';

// Module layout to follow when you build this out:
//   growth.routes.js  ->  growth.controller.js  ->  growth.service.js  ->  growth.model.js
const router = Router();

router.use(authenticate);
router.all('/', notImplemented('Growth tracking'));

export default router;
