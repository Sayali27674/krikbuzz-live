/**
 * Chat Rate Limiter
 * Enforces per-user rate limiting for chat messages
 */

import env from '../../config/env.js';

class ChatRateLimiter {
  constructor() {
    this.limits = new Map(); // userId -> { count, resetAt }
    this.maxMessages = env.CHAT_RATE_LIMIT_COUNT;
    this.windowMs = env.CHAT_RATE_LIMIT_WINDOW_MS;
    
    // Cleanup expired entries every minute
    setInterval(() => this.cleanup(), 60000);
  }

  /**
   * Check if user can send a message
   * @param {string} userId - User ID
   * @returns {{allowed: boolean, remaining: number, resetAt: number}}
   */
  checkLimit(userId) {
    const now = Date.now();
    const userLimit = this.limits.get(userId);

    // First message or window expired
    if (!userLimit || now >= userLimit.resetAt) {
      this.limits.set(userId, {
        count: 1,
        resetAt: now + this.windowMs
      });
      return {
        allowed: true,
        remaining: this.maxMessages - 1,
        resetAt: now + this.windowMs
      };
    }

    // Within window
    if (userLimit.count < this.maxMessages) {
      userLimit.count += 1;
      return {
        allowed: true,
        remaining: this.maxMessages - userLimit.count,
        resetAt: userLimit.resetAt
      };
    }

    // Limit exceeded
    return {
      allowed: false,
      remaining: 0,
      resetAt: userLimit.resetAt
    };
  }

  /**
   * Clean up expired rate limit entries
   */
  cleanup() {
    const now = Date.now();
    for (const [userId, limit] of this.limits.entries()) {
      if (now >= limit.resetAt) {
        this.limits.delete(userId);
      }
    }
  }

  /**
   * Reset limit for a specific user (for testing)
   */
  reset(userId) {
    this.limits.delete(userId);
  }

  /**
   * Reset all limits (for testing)
   */
  resetAll() {
    this.limits.clear();
  }
}

export const chatRateLimiter = new ChatRateLimiter();
