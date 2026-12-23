/**
 * Chat Routes
 * Endpoints for real-time fan chat
 */

import express from 'express';
import { chatController } from '../modules/chat/chatController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router({ mergeParams: true });

// Send a chat message (requires authentication)
router.post('/:id/chat', authMiddleware, (req, res, next) => {
  chatController.sendMessage(req, res, next);
});

// Get chat history (public)
router.get('/:id/chat', (req, res, next) => {
  chatController.getChatHistory(req, res, next);
});

export default router;
