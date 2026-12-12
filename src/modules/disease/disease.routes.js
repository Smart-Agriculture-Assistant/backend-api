import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { notImplemented } from '../../common/utils/notImplemented.js';

// Module layout to follow when you build this out:
//   disease.routes.js  ->  disease.controller.js  ->  disease.service.js  ->  disease.model.js
const router = Router();

router.use(authenticate);
router.all('/', notImplemented('Disease detection'));

export default router;
