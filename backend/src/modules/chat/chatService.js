/**
 * Chat Service
 * Business logic for chat messaging
 */

import { PrismaClient } from '@prisma/client';
import { chatRepository } from './chatRepository.js';
import { moderationProvider } from './moderationProvider.js';
import { chatRateLimiter } from './chatRateLimiter.js';
import { validateChatMessage } from './chatValidator.js';
import { getWebSocketServer } from '../realtime/index.js';

const prisma = new PrismaClient();

export const chatService = {
  /**
   * Submit a chat message
   * Full workflow: validation → rate limit → moderation → persistence → broadcast
   */
  async submitMessage(matchId, userId, text) {
    // Step 1: Validate input
    const validation = validateChatMessage({ text });
    if (!validation.valid) {
      return {
        success: false,
        error: {
          code: 'INVALID_MESSAGE',
          message: validation.error,
        },
      };
    }

    // Step 2: Check rate limit
    const rateLimit = chatRateLimiter.checkLimit(userId);
    if (!rateLimit.allowed) {
      return {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'You are sending messages too quickly. Please wait a moment.',
          resetAt: rateLimit.resetAt,
        },
        statusCode: 429,
      };
    }

    // Step 3: Run moderation
    const moderation = await moderationProvider.checkMessage(validation.data.text);
    if (!moderation.approved) {
      // Check if this is a provider error or actual moderation rejection
      if (moderation.category === 'provider_error') {
        return {
          success: false,
          error: {
            code: 'MODERATION_UNAVAILABLE',
            message: 'Chat moderation is temporarily unavailable. Please try again.',
            category: moderation.category,
          },
          statusCode: 503,
        };
      }
      
      return {
        success: false,
        error: {
          code: 'MESSAGE_REJECTED',
          message: 'Your message was blocked by moderation.',
          category: moderation.category,
        },
        statusCode: 422,
      };
    }

    // Step 4: Verify match exists
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });
    if (!match) {
      return {
        success: false,
        error: {
          code: 'INVALID_MATCH',
          message: 'Match not found',
        },
        statusCode: 404,
      };
    }

    // Step 5: Persist message
    const message = await chatRepository.createMessage(
      matchId,
      userId,
      validation.data.text
    );

    // Step 6: Broadcast via WebSocket
    this.broadcastMessage(matchId, message);

    return {
      success: true,
      message: {
        id: message.id,
        matchId: message.matchId,
        text: message.text,
        user: message.user,
        createdAt: message.createdAt,
      },
    };
  },

  /**
   * Get chat history
   */
  async getChatHistory(matchId, limit = 50, before = null) {
    // Validate match exists
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });
    if (!match) {
      throw new Error('Match not found');
    }

    const result = await chatRepository.getChatHistory(matchId, limit, before);

    return {
      messages: result.messages.map((msg) => ({
        id: msg.id,
        text: msg.text,
        user: msg.user,
        createdAt: msg.createdAt,
      })),
      hasMore: result.hasMore,
    };
  },

  /**
   * Broadcast message to all connected clients
   */
  broadcastMessage(matchId, message) {
    try {
      const wsServer = getWebSocketServer();
      if (wsServer) {
        wsServer.broadcastChatMessage(matchId, {
          id: message.id,
          text: message.text,
          user: message.user,
          createdAt: message.createdAt,
        });
      }
    } catch (error) {
      console.error('Error broadcasting chat message:', error.message);
      // Don't fail - message is already persisted
    }
  },

  /**
   * Reset rate limit (testing only)
   */
  resetRateLimit(userId) {
    chatRateLimiter.reset(userId);
  },

  /**
   * Reset all rate limits (testing only)
   */
  resetAllRateLimits() {
    chatRateLimiter.resetAll();
  },
};
