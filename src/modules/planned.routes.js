import { Router } from 'express';
import { authenticate } from '../common/middleware/authenticate.js';
import { notImplemented } from '../common/utils/notImplemented.js';

// Features that are designed (docs/API_Documentation.md) but not built yet. They answer
// 501 not_implemented at the documented paths, so the app gets a clear answer, not a 404.
const router = Router();

const planned = (feature, paths) => {
  for (const path of paths) router.all(path, authenticate, notImplemented(feature));
};

planned('Recommendations', ['/recommendations', '/recommendations/:id']);
planned('Disease detection', ['/detections', '/detections/:id', '/detections/:id/answers']);
planned('Chatbot', [
  '/chat/conversations',
  '/chat/conversations/:id',
  '/chat/conversations/:id/messages',
]);
planned('Growth tracking', ['/user-plants/:id/growth', '/user-plants/:id/growth/:recordId']);
planned('Care plans', [
  '/user-plants/:id/care-plan',
  '/user-plants/:id/care-plan/regenerate',
  '/user-plants/:id/care-logs',
  '/care-tasks',
]);

export default router;
