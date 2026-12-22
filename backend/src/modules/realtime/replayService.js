/**
 * Replay Service
 * Handles race-safe replay of historical deliveries
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class ReplayService {
  /**
   * Get the high-water mark (latest sequence number) for a match
   * This is used to establish the replay boundary
   */
  async getHighWaterMark(matchId) {
    const lastBall = await prisma.ball.findFirst({
      where: { matchId },
      orderBy: { seq: 'desc' },
      select: { seq: true },
    });

    return lastBall?.seq || 0;
  }

  /**
   * Get all balls between two sequence numbers (exclusive lower, inclusive upper)
   * This ensures we get all missed deliveries
   */
  async getReplayBalls(matchId, since, highWater) {
    if (since >= highWater) {
      return []; // No missed deliveries
    }

    return prisma.ball.findMany({
      where: {
        matchId,
        seq: {
          gt: since,
          lte: highWater,
        },
      },
      orderBy: { seq: 'asc' },
      select: {
        seq: true,
        overNumber: true,
        ballInOver: true,
        batter: true,
        bowler: true,
        batterRuns: true,
        extraRuns: true,
        totalRuns: true,
        extraType: true,
        isLegal: true,
        isWicket: true,
        wicketType: true,
        dismissedPlayer: true,
        commentary: true,
        createdAt: true,
      },
    });
  }

  /**
   * Verify match exists (for connection validation)
   */
  async matchExists(matchId) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true, status: true },
    });
    return match !== null;
  }

  /**
   * Get current match state for initial connection
   */
  async getMatchState(matchId) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: {
        id: true,
        status: true,
        currentInnings: true,
        teamA: true,
        teamB: true,
      },
    });

    return match;
  }
}

export const replayService = new ReplayService();
