/**
 * WebSocket Validator
 * Validates connection parameters and messages
 */

export class WebSocketValidator {
  /**
   * Validate connection parameters
   */
  static validateConnectionParams(url) {
    const params = new URL(`http://localhost${url}`).searchParams;

    const matchId = params.get('matchId');
    const since = params.get('since');

    const errors = [];

    if (!matchId) {
      errors.push('matchId parameter is required');
    } else if (typeof matchId !== 'string' || matchId.length === 0) {
      errors.push('matchId must be a non-empty string');
    } else if (matchId.length > 100) {
      errors.push('matchId is too long (max 100 characters)');
    }

    if (since !== null) {
      const sinceNum = parseInt(since, 10);
      if (isNaN(sinceNum) || sinceNum < 0) {
        errors.push('since must be a non-negative integer');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      params: {
        matchId,
        since: since ? parseInt(since, 10) : 0,
      },
    };
  }

  /**
   * Validate a ball message structure
   */
  static validateBallMessage(message) {
    if (!message || typeof message !== 'object') {
      return { valid: false, error: 'Message must be a valid JSON object' };
    }

    if (message.type !== 'ball') {
      return { valid: false, error: 'Message type must be "ball"' };
    }

    if (!Number.isInteger(message.seq) || message.seq < 0) {
      return { valid: false, error: 'seq must be a non-negative integer' };
    }

    if (!message.data || typeof message.data !== 'object') {
      return { valid: false, error: 'data must be a valid object' };
    }

    // Validate data structure
    const data = message.data;
    if (!Number.isInteger(data.overNumber) || data.overNumber < 0) {
      return { valid: false, error: 'overNumber must be a non-negative integer' };
    }

    if (!Number.isInteger(data.ballInOver) || data.ballInOver < 0 || data.ballInOver > 5) {
      return { valid: false, error: 'ballInOver must be between 0 and 5' };
    }

    if (typeof data.batter !== 'string' || data.batter.length === 0) {
      return { valid: false, error: 'batter must be a non-empty string' };
    }

    if (typeof data.bowler !== 'string' || data.bowler.length === 0) {
      return { valid: false, error: 'bowler must be a non-empty string' };
    }

    if (!Number.isInteger(data.totalRuns) || data.totalRuns < 0) {
      return { valid: false, error: 'totalRuns must be a non-negative integer' };
    }

    return { valid: true };
  }

  /**
   * Sanitize error message to prevent information leakage
   */
  static sanitizeErrorMessage(error) {
    // Don't expose internal server errors to clients
    if (error.message && error.message.includes('database')) {
      return 'Internal server error';
    }

    if (error.message && error.message.includes('prisma')) {
      return 'Internal server error';
    }

    // Safe messages
    const knownErrors = ['Match not found', 'Invalid parameters', 'Unauthorized'];
    if (knownErrors.some((msg) => error.message?.includes(msg))) {
      return error.message;
    }

    return 'An unexpected error occurred';
  }

  /**
   * Validate message size
   */
  static validateMessageSize(data, maxSize = 1024 * 100) {
    // 100 KB max message size
    return data.length <= maxSize;
  }
}
