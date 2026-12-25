/**
 * Notification Routes
 * Endpoints for Web Push notifications
 */

import express from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  getVapidPublicKey,
  subscribe,
  unsubscribe,
  getPreferences,
  updatePreferences,
} from '../modules/notifications/notificationController.js';

const router = express.Router();

// Public endpoint - get VAPID key
router.get('/vapid-public-key', getVapidPublicKey);

// Protected endpoints - require authentication
router.post('/subscribe', authMiddleware, subscribe);
router.delete('/unsubscribe', authMiddleware, unsubscribe);
router.get('/preferences', authMiddleware, getPreferences);
router.put('/preferences', authMiddleware, updatePreferences);

export default router;
