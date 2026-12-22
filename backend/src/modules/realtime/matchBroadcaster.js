/**
 * Match Broadcaster
 * Publishes ball events to all subscribed clients
 */

import { connectionManager } from './connectionManager.js';

export class MatchBroadcaster {
  constructor() {
    // matchId -> highest seq broadcasted
    this.matchHighWater = new Map();
  }

  /**
   * Broadcast a new ball to all connected clients
   * Called after a delivery is persisted in the database
   */
  broadcastBall(matchId, ballData) {
    const message = {
      type: 'ball',
      matchId,
      seq: ballData.seq,
      data: {
        overNumber: ballData.overNumber,
        ballInOver: ballData.ballInOver,
        batter: ballData.batter,
        bowler: ballData.bowler,
        batterRuns: ballData.batterRuns,
        extraRuns: ballData.extraRuns,
        totalRuns: ballData.totalRuns,
        extraType: ballData.extraType,
        isLegal: ballData.isLegal,
        isWicket: ballData.isWicket,
        wicketType: ballData.wicketType,
        dismissedPlayer: ballData.dismissedPlayer,
        commentary: ballData.commentary,
      },
      replay: false,
    };

    const result = connectionManager.broadcastToMatch(matchId, message);

    // Update high-water mark
    this.matchHighWater.set(matchId, ballData.seq);

    return result;
  }

  /**
   * Broadcast a match status update
   */
  broadcastMatchStatus(matchId, status, currentInnings) {
    const message = {
      type: 'match_status',
      matchId,
      data: {
        status,
        currentInnings,
      },
    };

    return connectionManager.broadcastToMatch(matchId, message);
  }

  /**
   * Send an error message to all connections for a match
   */
  broadcastError(matchId, code, message) {
    const errorMessage = {
      type: 'error',
      code,
      message,
    };

    return connectionManager.broadcastToMatch(matchId, errorMessage);
  }

  /**
   * Get high-water mark for a match
   */
  getHighWaterMark(matchId) {
    return this.matchHighWater.get(matchId) || 0;
  }

  /**
   * Reset high-water mark (for testing or match reset)
   */
  resetHighWaterMark(matchId) {
    this.matchHighWater.delete(matchId);
  }
}

export const matchBroadcaster = new MatchBroadcaster();
