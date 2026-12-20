import { Router } from 'express';
import healthRoutes from './health/health.routes.js';
import authRoutes from './auth/auth.routes.js';
import profileRoutes from './profile/profile.routes.js';
import plantsRoutes from './plants/plants.routes.js';
import placesRoutes from './places/places.routes.js';
import userPlantsRoutes from './userPlants/userPlants.routes.js';
import { careRouter, careTasksRouter } from './care/care.routes.js';
import plannedRoutes from './planned.routes.js';

// Every implemented router and where it is mounted. tests/openapi.test.js reads this list to
// check that docs/openapi.yaml and the real routes match.
export const mounts = [
  ['/health', healthRoutes],
  ['/auth', authRoutes],
  ['/profile', profileRoutes],
  ['/me', profileRoutes], // same as /profile (the contract's name)
  ['/plants', plantsRoutes],
  ['/places', placesRoutes],
  ['/user-plants', userPlantsRoutes],
  ['/care', careRouter],
  ['/care-tasks', careTasksRouter],
];

const router = Router();
for (const [path, routes] of mounts) router.use(path, routes);
router.use(plannedRoutes); // designed but not built: 501 not_implemented

export default router;
