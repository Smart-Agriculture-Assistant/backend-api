import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { notImplemented } from '../../common/utils/notImplemented.js';

// Module layout to follow when you build this out:
//   chatbot.routes.js  ->  chatbot.controller.js  ->  chatbot.service.js  ->  chatbot.model.js
const router = Router();

router.use(authenticate);
router.all('/', notImplemented('Chatbot'));

export default router;
