import express from 'express';
import { signup, login, getMe, checkAdmin } from '../controllers/authController.js';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public routes
router.post('/signup', authLimiter, signup);
router.post('/login', authLimiter, login);

// Protected routes
router.get('/me', authMiddleware, getMe);
router.get('/admin/check', authMiddleware, adminMiddleware, checkAdmin);

export default router;
