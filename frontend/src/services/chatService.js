/**
 * Chat Service
 * Client-side chat API communication
 */

import api from './api';

export const chatService = {
  /**
   * Send a chat message
   */
  async sendMessage(matchId, text) {
    try {
      const response = await api.post(`/matches/${matchId}/chat`, {
        text,
      });

      return {
        success: true,
        message: response.data.data,
      };
    } catch (error) {
      if (error.response?.status === 429) {
        return {
          success: false,
          error: 'RATE_LIMITED',
          message: error.response.data.message || 'You are sending messages too quickly. Please wait.',
        };
      }

      if (error.response?.status === 422) {
        return {
          success: false,
          error: 'MESSAGE_REJECTED',
          message: error.response.data.message || 'Your message was blocked due to content guidelines.',
        };
      }

      if (error.response?.status === 401) {
        return {
          success: false,
          error: 'UNAUTHORIZED',
          message: 'Please log in to send messages.',
        };
      }

      return {
        success: false,
        error: 'SEND_FAILED',
        message: 'Failed to send message. Please try again.',
      };
    }
  },

  /**
   * Get chat history with pagination
   */
  async getChatHistory(matchId, limit = 50, before = null) {
    try {
      const params = new URLSearchParams({
        limit,
        ...(before && { before }),
      });

      const response = await api.get(`/matches/${matchId}/chat?${params}`);

      return {
        success: true,
        messages: response.data.data.messages || [],
        hasMore: response.data.data.hasMore || false,
      };
    } catch (error) {
      console.error('Failed to load chat history:', error);
      return {
        success: false,
        error: 'LOAD_FAILED',
        messages: [],
        hasMore: false,
      };
    }
  },
};
