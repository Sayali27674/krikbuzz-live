/**
 * WebSocket Authentication
 * Handles JWT token verification for WebSocket connections
 */

import jwt from 'jsonwebtoken';
import env from '../../config/env.js';

export class WebSocketAuth {
  /**
   * Extract and verify JWT token from connection
   * Token can be in:
   * 1. Query parameter: ?token=xyz
   * 2. Authorization header (not typical for ws:// but supported for compatibility)
   */
  static getTokenFromRequest(req, url) {
    // Try query parameter
    const urlParams = new URL(`http://localhost${url}`);
    const token = urlParams.searchParams.get('token');

    if (token) {
      return token;
    }

    // Try Authorization header (for HTTP upgrade requests)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    return null;
  }

  /**
   * Verify JWT token
   */
  static verifyToken(token) {
    if (!token) {
      return { valid: false, user: null };
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      return {
        valid: true,
        user: {
          userId: decoded.userId,
          email: decoded.email,
          role: decoded.role,
        },
      };
    } catch (error) {
      return { valid: false, user: null, error: error.message };
    }
  }

  /**
   * Check if user has admin access
   */
  static isAdmin(user) {
    return user && user.role === 'ADMIN';
  }

  /**
   * Generate a unique client ID
   */
  static generateClientId() {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
