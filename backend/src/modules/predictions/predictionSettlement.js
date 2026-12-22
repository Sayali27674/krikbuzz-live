/**
 * Prediction Settlement Service
 * Handles automatic settlement of predictions when overs complete
 */

import { PrismaClient } from '@prisma/client';
import { PredictionScoring } from './predictionScoring.js';

const prisma = new PrismaClient();

export class PredictionSettlement {
  /**
   * Calculate actual runs for a specific over
   * @param {string} matchId - Match ID
   * @param {number} inningsNumber - Innings number (1 or 2)
   * @param {number} overNumber - Over number (0-based)
   * @returns {number} Total runs in the over
   */
  static async calculateActualOverRuns(matchId, inningsNumber, overNumber) {
    // Find the innings
    const innings = await prisma.innings.findUnique({
      where: {
        matchId_inningsNumber: {
          matchId,
          inningsNumber,
        },
      },
    });

    if (!innings) {
      throw new Error(`Innings not found: match ${matchId}, innings ${inningsNumber}`);
    }

    // Calculate which legal balls belong to this over
    const ballsPerOver = 6;
    const startLegalBall = overNumber * ballsPerOver;
    const endLegalBall = startLegalBall + ballsPerOver - 1;

    // Get all balls for this over
    // We need to find balls where the legal ball count falls within this over's range
    const balls = await prisma.ball.findMany({
      where: {
        matchId,
        inningsId: innings.id,
      },
      orderBy: {
        seq: 'asc',
      },
    });

    let legalBallCount = 0;
    let totalRuns = 0;
    let lastLegalBallSeq = -1;

    for (const ball of balls) {
      // Count legal deliveries
      if (ball.isLegal) {
        // Check if this legal ball belongs to the target over
        if (legalBallCount >= startLegalBall && legalBallCount <= endLegalBall) {
          totalRuns += ball.totalRuns;
          lastLegalBallSeq = ball.seq;
        }

        legalBallCount++;

        // Stop if we've processed all balls in this over
        if (legalBallCount > endLegalBall) {
          break;
        }
      } else {
        // For illegal balls (wide, no-ball), add runs to current over if we're in the right over
        if (legalBallCount >= startLegalBall && legalBallCount <= endLegalBall + 1) {
          totalRuns += ball.totalRuns;
        }
      }
    }

    return totalRuns;
  }

  /**
   * Check if an over is complete
   * @param {string} matchId - Match ID
   * @param {number} inningsNumber - Innings number
   * @param {number} overNumber - Over number
   * @param {number} totalOversInMatch - Total overs in the match (e.g., 20 for T20)
   * @returns {boolean} True if over is complete
   */
  static async isOverComplete(matchId, inningsNumber, overNumber, totalOversInMatch = 20) {
    const innings = await prisma.innings.findUnique({
      where: {
        matchId_inningsNumber: {
          matchId,
          inningsNumber,
        },
      },
    });

    if (!innings) {
      return false;
    }

    // Check if innings is complete
    if (innings.status === 'COMPLETED') {
      return true;
    }

    // Check if the over has 6 legal deliveries completed
    const ballsPerOver = 6;
    const legalBalls = innings.legalBalls;

    // The first over that is "complete" is when we've had 6 legal balls (over 0 completes when legalBalls >= 6)
    const lowestBallForThisOver = overNumber * ballsPerOver;
    const highestBallForThisOver = lowestBallForThisOver + ballsPerOver;

    return legalBalls >= highestBallForThisOver;
  }

  /**
   * Settle predictions for a completed over
   * @param {string} matchId - Match ID
   * @param {number} inningsNumber - Innings number
   * @param {number} overNumber - Over number
   * @returns {object} Settlement result
   */
  static async settleOverPredictions(matchId, inningsNumber, overNumber) {
    // Check if over is already settled
    const existingSettled = await prisma.prediction.findMany({
      where: {
        matchId,
        inningsNumber,
        overNumber,
        status: 'SETTLED',
      },
    });

    if (existingSettled.length > 0) {
      // Already settled, return idempotent result
      return {
        settled: false,
        message: 'Already settled',
        predictions: existingSettled,
      };
    }

    // Calculate actual runs for the over
    const actualRuns = await this.calculateActualOverRuns(matchId, inningsNumber, overNumber);
    const actualBucket = PredictionScoring.determineBucket(actualRuns);

    // Get all predictions for this over
    const predictions = await prisma.prediction.findMany({
      where: {
        matchId,
        inningsNumber,
        overNumber,
        status: 'LOCKED',
      },
    });

    if (predictions.length === 0) {
      return {
        settled: false,
        message: 'No predictions to settle',
      };
    }

    // Update all predictions in a transaction
    const updatePromises = predictions.map((pred) => {
      const points = PredictionScoring.calculatePoints(pred.bucket, actualBucket);

      return prisma.prediction.update({
        where: { id: pred.id },
        data: {
          actualBucket,
          points,
          status: 'SETTLED',
          settledAt: new Date(),
        },
      });
    });

    const settledPredictions = await Promise.all(updatePromises);

    return {
      settled: true,
      overNumber,
      actualBucket,
      actualRuns,
      predictionCount: settledPredictions.length,
      predictions: settledPredictions,
    };
  }

  /**
   * Lock predictions for the next over that's about to start
   * @param {string} matchId - Match ID
   * @param {number} inningsNumber - Innings number
   * @param {number} nextOverNumber - Over that's about to start
   * @returns {object} Lock result
   */
  static async lockPredictionsForOver(matchId, inningsNumber, nextOverNumber) {
    // Update pending predictions for this over to LOCKED
    const result = await prisma.prediction.updateMany({
      where: {
        matchId,
        inningsNumber,
        overNumber: nextOverNumber,
        status: 'PENDING',
      },
      data: {
        status: 'LOCKED',
      },
    });

    return {
      locked: result.count,
      overNumber: nextOverNumber,
    };
  }

  /**
   * Get settlement status for an over
   */
  static async getOverSettlementStatus(matchId, inningsNumber, overNumber) {
    const predictions = await prisma.prediction.findMany({
      where: {
        matchId,
        inningsNumber,
        overNumber,
      },
    });

    const statuses = {
      PENDING: 0,
      LOCKED: 0,
      SETTLED: 0,
    };

    predictions.forEach((p) => {
      statuses[p.status]++;
    });

    return {
      overNumber,
      inningsNumber,
      totalPredictions: predictions.length,
      ...statuses,
      actualBucket: predictions[0]?.actualBucket || null,
    };
  }
}
