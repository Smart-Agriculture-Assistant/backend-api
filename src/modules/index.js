import { Router } from 'express';
import healthRoutes from './health/health.routes.js';
import authRoutes from './auth/auth.routes.js';
import profileRoutes from './profile/profile.routes.js';
import plantsRoutes from './plants/plants.routes.js';
import diseaseRoutes from './disease/disease.routes.js';
import careRoutes from './care/care.routes.js';
import chatbotRoutes from './chatbot/chatbot.routes.js';
import growthRoutes from './growth/growth.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/plants', plantsRoutes);
router.use('/disease', diseaseRoutes);
router.use('/care', careRoutes);
router.use('/chatbot', chatbotRoutes);
router.use('/growth', growthRoutes);

export default router;
