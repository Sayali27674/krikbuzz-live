/**
 * Prediction Service
 * Handles prediction submission, retrieval, and leaderboard calculations
 */

import { PrismaClient } from '@prisma/client';
import { PredictionScoring } from './predictionScoring.js';
import { PredictionSettlement } from './predictionSettlement.js';

const prisma = new PrismaClient();

export class PredictionService {
  /**
   * Submit a prediction
   * @param {string} userId - User ID
   * @param {string} matchId - Match ID
   * @param {number} inningsNumber - Innings number
   * @param {number} overNumber - Over number
   * @param {string} bucket - Prediction bucket (0-5, 6-10, 11+)
   * @returns {object} Created prediction
   */
  static async submitPrediction(userId, matchId, inningsNumber, overNumber, bucket) {
    // Validate match exists
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        innings: {
          where: { inningsNumber },
        },
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    if (!match.innings[0]) {
      throw new Error('Innings not found');
    }

    // Validate bucket
    if (!PredictionScoring.isValidBucket(bucket)) {
      throw new Error('Invalid bucket');
    }

    // Validate over number is reasonable (0-19 for T20)
    if (overNumber < 0 || overNumber > 19) {
      throw new Error('Invalid over number');
    }

    const innings = match.innings[0];

    // Check if prediction window is still open
    // A prediction for an over can only be submitted BEFORE its first delivery has been recorded
    // The first delivery of over N occurs when overNumber * 6 <= seq < (overNumber + 1) * 6
    // So we check if any ball exists with overNumber = overNumber
    const firstDeliveryOfTargetOver = await prisma.ball.findFirst({
      where: {
        inningsId: innings.id,
        overNumber: overNumber,
      },
      select: { seq: true },
    });

    if (firstDeliveryOfTargetOver) {
      throw new Error('Over has already started, predictions locked');
    }

    // Try to create prediction (unique constraint will prevent duplicates)
    try {
      const prediction = await prisma.prediction.create({
        data: {
          userId,
          matchId,
          inningsNumber,
          overNumber,
          bucket,
          status: 'PENDING',
        },
      });

      return prediction;
    } catch (error) {
      if (error.code === 'P2002') {
        // Unique constraint violation
        throw new Error('You already have a prediction for this over');
      }
      throw error;
    }
  }

  /**
   * Get user's prediction for a specific over
   */
  static async getUserPrediction(userId, matchId, inningsNumber, overNumber) {
    const prediction = await prisma.prediction.findUnique({
      where: {
        userId_matchId_inningsNumber_overNumber: {
          userId,
          matchId,
          inningsNumber,
          overNumber,
        },
      },
    });

    return prediction;
  }

  /**
   * Get prediction history for a user in a match
   */
  static async getUserPredictionHistory(userId, matchId) {
    const predictions = await prisma.prediction.findMany({
      where: {
        userId,
        matchId,
      },
      orderBy: {
        submittedAt: 'desc',
      },
    });

    return predictions;
  }

  /**
   * Get match leaderboard
   */
  static async getMatchLeaderboard(matchId, limit = 100, offset = 0) {
    // Get all settled predictions for the match
    const predictions = await prisma.prediction.findMany({
      where: {
        matchId,
        status: 'SETTLED',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Aggregate scores by user
    const userScores = {};

    predictions.forEach((pred) => {
      if (!userScores[pred.userId]) {
        userScores[pred.userId] = {
          userId: pred.userId,
          name: pred.user.name,
          totalPoints: 0,
          correctPredictions: 0,
          adjacentPredictions: 0,
          totalSettledPredictions: 0,
        };
      }

      userScores[pred.userId].totalPoints += pred.points;
      userScores[pred.userId].totalSettledPredictions++;

      if (pred.points === 10) {
        userScores[pred.userId].correctPredictions++;
      } else if (pred.points === 3) {
        userScores[pred.userId].adjacentPredictions++;
      }
    });

    // Convert to array and sort
    let leaderboard = Object.values(userScores);

    // Sort by: total points (desc), correct (desc), adjacent (desc), user ID (asc for stability)
    leaderboard.sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      if (b.correctPredictions !== a.correctPredictions) {
        return b.correctPredictions - a.correctPredictions;
      }
      if (b.adjacentPredictions !== a.adjacentPredictions) {
        return b.adjacentPredictions - a.adjacentPredictions;
      }
      return a.userId.localeCompare(b.userId);
    });

    // Add rank
    leaderboard = leaderboard.map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));

    // Apply pagination
    const paginatedLeaderboard = leaderboard.slice(offset, offset + limit);

    return {
      leaderboard: paginatedLeaderboard,
      total: leaderboard.length,
      offset,
      limit,
    };
  }

  /**
   * Get overall leaderboard across all matches
   */
  static async getOverallLeaderboard(limit = 100, offset = 0) {
    // Get all settled predictions across all matches
    const predictions = await prisma.prediction.findMany({
      where: {
        status: 'SETTLED',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Aggregate scores by user
    const userScores = {};

    predictions.forEach((pred) => {
      if (!userScores[pred.userId]) {
        userScores[pred.userId] = {
          userId: pred.userId,
          name: pred.user.name,
          totalPoints: 0,
          correctPredictions: 0,
          adjacentPredictions: 0,
          totalSettledPredictions: 0,
          matchesParticipated: new Set(),
        };
      }

      userScores[pred.userId].totalPoints += pred.points;
      userScores[pred.userId].totalSettledPredictions++;
      userScores[pred.userId].matchesParticipated.add(pred.matchId);

      if (pred.points === 10) {
        userScores[pred.userId].correctPredictions++;
      } else if (pred.points === 3) {
        userScores[pred.userId].adjacentPredictions++;
      }
    });

    // Convert to array and format
    let leaderboard = Object.values(userScores).map((entry) => ({
      userId: entry.userId,
      name: entry.name,
      totalPoints: entry.totalPoints,
      matchesParticipated: entry.matchesParticipated.size,
      correctPredictions: entry.correctPredictions,
      adjacentPredictions: entry.adjacentPredictions,
      totalSettledPredictions: entry.totalSettledPredictions,
    }));

    // Sort by: total points (desc), correct (desc), adjacent (desc), user ID (asc for stability)
    leaderboard.sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      if (b.correctPredictions !== a.correctPredictions) {
        return b.correctPredictions - a.correctPredictions;
      }
      if (b.adjacentPredictions !== a.adjacentPredictions) {
        return b.adjacentPredictions - a.adjacentPredictions;
      }
      return a.userId.localeCompare(b.userId);
    });

    // Add rank
    leaderboard = leaderboard.map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));

    // Apply pagination
    const paginatedLeaderboard = leaderboard.slice(offset, offset + limit);

    return {
      leaderboard: paginatedLeaderboard,
      total: leaderboard.length,
      offset,
      limit,
    };
  }

  /**
   * Get statistics for predictions on a specific over (without exposing user predictions)
   */
  static async getPredictionStats(matchId, inningsNumber, overNumber) {
    const predictions = await prisma.prediction.findMany({
      where: {
        matchId,
        inningsNumber,
        overNumber,
      },
    });

    const stats = {
      totalPredictions: predictions.length,
      bucketsDistribution: {
        '0-5': 0,
        '6-10': 0,
        '11+': 0,
      },
      status: {
        PENDING: 0,
        LOCKED: 0,
        SETTLED: 0,
      },
      actualBucket: predictions[0]?.actualBucket || null,
    };

    predictions.forEach((pred) => {
      if (stats.bucketsDistribution[pred.bucket] !== undefined) {
        stats.bucketsDistribution[pred.bucket]++;
      }
      stats.status[pred.status]++;
    });

    return stats;
  }

  /**
   * Settlement trigger - called after a delivery is recorded
   * Checks if an over just completed and settles predictions
   */
  static async checkAndSettleCompletedOvers(matchId, inningsNumber) {
    // Get current innings state
    const innings = await prisma.innings.findUnique({
      where: {
        matchId_inningsNumber: {
          matchId,
          inningsNumber,
        },
      },
    });

    if (!innings) {
      return;
    }

    // Calculate which over just completed
    const ballsPerOver = 6;
    const completedOvers = Math.floor(innings.legalBalls / ballsPerOver);

    // Check all overs up to the completed overs
    for (let overNum = 0; overNum < completedOvers; overNum++) {
      // Check if already settled
      const settled = await prisma.prediction.findMany({
        where: {
          matchId,
          inningsNumber,
          overNumber: overNum,
          status: 'SETTLED',
        },
        take: 1,
      });

      if (settled.length === 0) {
        // Lock and settle this over
        await PredictionSettlement.lockPredictionsForOver(matchId, inningsNumber, overNum);
        await PredictionSettlement.settleOverPredictions(matchId, inningsNumber, overNum);
      }
    }
  }

  /**
   * Check if next over's predictions should be locked
   */
  static async checkAndLockNextOver(matchId, inningsNumber) {
    // Get current innings state
    const innings = await prisma.innings.findUnique({
      where: {
        matchId_inningsNumber: {
          matchId,
          inningsNumber,
        },
      },
    });

    if (!innings) {
      return;
    }

    // The "next over" that's about to start is the current over (based on legal balls)
    const ballsPerOver = 6;
    const nextOverNumber = Math.floor(innings.legalBalls / ballsPerOver);

    // Lock pending predictions for this over
    const result = await PredictionSettlement.lockPredictionsForOver(matchId, inningsNumber, nextOverNumber);

    return result;
  }
}
