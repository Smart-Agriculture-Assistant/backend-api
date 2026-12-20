import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import * as controller from './care.controller.js';
import { snoozeRules } from './care.validators.js';

// Mounted at /care
export const careRouter = Router();
careRouter.use(authenticate);
careRouter.get('/today', controller.today);

// Mounted at /care-tasks. Every action answers with the same body as GET /care/today.
export const careTasksRouter = Router();
careTasksRouter.use(authenticate);
careTasksRouter.patch('/:id', snoozeRules, validate, controller.snooze);
careTasksRouter.post('/:id/complete', controller.complete);
careTasksRouter.post('/:id/undo', controller.undo);
careTasksRouter.post('/:id/skip', controller.skip);
careTasksRouter.post('/:id/soil-wet', controller.soilWet);
