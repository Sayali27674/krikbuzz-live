/**
 * Chat Controller
 * Request handlers for chat endpoints
 */

import { chatService } from './chatService.js';

export const chatController = {
  /**
   * POST /api/matches/:id/chat
   * Send a chat message
   */
  async sendMessage(req, res, next) {
    try {
      const { id: matchId } = req.params;
      const { text } = req.body;
      
      // Verify authentication
      if (!req.user || !req.user.userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
      }

      const userId = req.user.userId; // From JWT token (authMiddleware)

      const result = await chatService.submitMessage(matchId, userId, text);

      if (!result.success) {
        const statusCode = result.statusCode || 400;
        return res.status(statusCode).json({
          success: false,
          error: result.error,
        });
      }

      return res.status(201).json({
        success: true,
        data: result.message,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/matches/:id/chat
   * Get chat history
   */
  async getChatHistory(req, res, next) {
    try {
      const { id: matchId } = req.params;
      const { limit = 50, before } = req.query;

      // Validate limit
      const parsedLimit = Math.min(Math.max(1, parseInt(limit) || 50), 100);

      const result = await chatService.getChatHistory(
        matchId,
        parsedLimit,
        before
      );

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      if (error.message === 'Match not found') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Match not found',
          },
        });
      }
      next(error);
    }
  },
};
