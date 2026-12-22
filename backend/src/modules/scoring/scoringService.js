/**
 * Scoring Service
 * Business logic for handling deliveries and innings
 */

import { ScoringEngine } from './scoringEngine.js';
import { PrismaClient } from '@prisma/client';
import { getWebSocketServer } from '../realtime/index.js';

const prisma = new PrismaClient();

export const scoringService = {
  /**
   * Record a delivery in a match
   * @param {string} matchId - Match ID
   * @param {Object} deliveryData - Delivery information
   * @returns {Object} Recorded delivery with updated innings state
   */
  async recordDelivery(matchId, deliveryData) {
    // Get the match
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        innings: {
          where: { inningsNumber: match?.currentInnings || 1 },
        },
      },
    });

    if (!match) {
      throw new Error(`Match ${matchId} not found`);
    }

    if (match.status === 'COMPLETED') {
      throw new Error('Match has already completed');
    }

    // Get current innings
    let currentInnings = match.innings[0];
    if (!currentInnings) {
      // Create innings if not exists
      currentInnings = await prisma.innings.create({
        data: {
          matchId,
          inningsNumber: match.currentInnings,
          battingTeam: match.currentInnings === 1 ? match.teamA : match.teamB,
          bowlingTeam: match.currentInnings === 1 ? match.teamB : match.teamA,
        },
      });
    }

    // Get the last sequence number for this match
    const lastBall = await prisma.ball.findFirst({
      where: { matchId },
      orderBy: { seq: 'desc' },
      select: { seq: true },
    });

    const nextSeq = (lastBall?.seq || 0) + 1;

    // Calculate over and ball in over
    const overNumber = Math.floor((currentInnings.legalBalls) / 6);
    const ballInOver = (currentInnings.legalBalls) % 6;

    // Process delivery through scoring engine
    const inningsState = {
      totalRuns: currentInnings.totalRuns,
      wickets: currentInnings.wickets,
      legalBalls: currentInnings.legalBalls,
    };

    const updatedState = ScoringEngine.processDelivery(
      {
        batterRuns: deliveryData.batterRuns || 0,
        extraRuns: deliveryData.extraRuns || 0,
        isLegal: deliveryData.isLegal !== false,
        isWicket: deliveryData.isWicket || false,
        extraType: deliveryData.extraType,
        wicketType: deliveryData.wicketType,
        bowler: deliveryData.bowler,
        dismissedPlayer: deliveryData.dismissedPlayer,
      },
      inningsState
    );

    // Generate commentary if not provided
    const commentary =
      deliveryData.commentary ||
      ScoringEngine.generateCommentary({
        isWicket: deliveryData.isWicket,
        wicketType: deliveryData.wicketType,
        dismissedPlayer: deliveryData.dismissedPlayer,
        bowler: deliveryData.bowler,
        extraType: deliveryData.extraType,
        extraRuns: deliveryData.extraRuns || 0,
        batterRuns: deliveryData.batterRuns || 0,
        totalRuns: (deliveryData.batterRuns || 0) + (deliveryData.extraRuns || 0),
      });

    // Create ball record in transaction
    const ball = await prisma.$transaction(async (tx) => {
      // Record the delivery
      const newBall = await tx.ball.create({
        data: {
          matchId,
          inningsId: currentInnings.id,
          seq: nextSeq,
          overNumber,
          ballInOver,
          batter: deliveryData.batter,
          bowler: deliveryData.bowler,
          batterRuns: deliveryData.batterRuns || 0,
          extraRuns: deliveryData.extraRuns || 0,
          totalRuns: (deliveryData.batterRuns || 0) + (deliveryData.extraRuns || 0),
          extraType: deliveryData.extraType,
          isLegal: deliveryData.isLegal !== false,
          isWicket: deliveryData.isWicket || false,
          wicketType: deliveryData.wicketType,
          dismissedPlayer: deliveryData.dismissedPlayer,
          commentary,
        },
      });

      // Update innings totals
      await tx.innings.update({
        where: { id: currentInnings.id },
        data: {
          totalRuns: updatedState.totalRuns,
          wickets: updatedState.wickets,
          legalBalls: updatedState.legalBalls,
          status: updatedState.wickets >= 10 ? 'COMPLETED' : 'ONGOING',
        },
      });

      return newBall;
    });

    // Broadcast ball to WebSocket clients
    // This happens AFTER the database transaction commits
    try {
      const wsServer = getWebSocketServer();
      if (wsServer) {
        wsServer.broadcastBall(matchId, ball);
      }
    } catch (error) {
      console.error('Error broadcasting ball:', error.message);
      // Don't fail the delivery if WebSocket broadcast fails
    }

    return {
      ball,
      inningsState: updatedState,
    };
  },

  /**
   * Get all deliveries for a match after a sequence number
   * @param {string} matchId - Match ID
   * @param {number} since - Return balls after this sequence number
   * @returns {Array} Array of balls
   */
  async getBallsSince(matchId, since = 0) {
    // Validate match exists
    await prisma.match.findUniqueOrThrow({
      where: { id: matchId },
    });

    return prisma.ball.findMany({
      where: {
        matchId,
        seq: { gt: since },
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
  },

  /**
   * Get scorecard for a match
   * @param {string} matchId - Match ID
   * @returns {Object} Scorecard data
   */
  async getScorecard(matchId) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        innings: {
          orderBy: { inningsNumber: 'asc' },
          include: {
            balls: {
              orderBy: { seq: 'asc' },
            },
          },
        },
      },
    });

    if (!match) {
      throw new Error(`Match ${matchId} not found`);
    }

    // Calculate scorecard data
    const scorecard = {
      match: {
        id: match.id,
        title: match.title,
        teamA: match.teamA,
        teamB: match.teamB,
        venue: match.venue,
        status: match.status,
      },
      innings: match.innings.map((inn) => {
        const extrasBreakdown = {
          wides: 0,
          noBalls: 0,
          byes: 0,
          legByes: 0,
        };

        let topBatters = {};
        let topBowlers = {};

        inn.balls.forEach((ball) => {
          if (ball.extraType === 'WIDE') extrasBreakdown.wides += ball.extraRuns;
          if (ball.extraType === 'NO_BALL') extrasBreakdown.noBalls += ball.extraRuns;
          if (ball.extraType === 'BYE') extrasBreakdown.byes += ball.extraRuns;
          if (ball.extraType === 'LEG_BYE') extrasBreakdown.legByes += ball.extraRuns;

          // Track batters
          if (!topBatters[ball.batter]) {
            topBatters[ball.batter] = { runs: 0, balls: 0, dismissal: null };
          }
          topBatters[ball.batter].runs += ball.batterRuns;
          if (ball.isLegal) topBatters[ball.batter].balls += 1;
          if (ball.isWicket && ball.dismissedPlayer === ball.batter) {
            topBatters[ball.batter].dismissal = ball.wicketType;
          }

          // Track bowlers
          if (!topBowlers[ball.bowler]) {
            topBowlers[ball.bowler] = { runs: 0, balls: 0, wickets: 0 };
          }
          if (ball.isLegal) topBowlers[ball.bowler].balls += 1;
          topBowlers[ball.bowler].runs += ball.extraRuns;
          if (ball.isWicket) topBowlers[ball.bowler].wickets += 1;
        });

        return {
          inningsNumber: inn.inningsNumber,
          battingTeam: inn.battingTeam,
          totalRuns: inn.totalRuns,
          wickets: inn.wickets,
          overs: ScoringEngine.calculateOvers(inn.legalBalls),
          runRate: ScoringEngine.calculateRunRate(inn.totalRuns, inn.legalBalls),
          extrasBreakdown,
          topBatters: Object.entries(topBatters).map(([name, stats]) => ({
            name,
            ...stats,
            strikeRate: stats.balls > 0 ? parseFloat((stats.runs / stats.balls * 100).toFixed(2)) : 0,
          })),
          topBowlers: Object.entries(topBowlers).map(([name, stats]) => ({
            name,
            ...stats,
            economy: stats.balls > 0 ? parseFloat((stats.runs / (stats.balls / 6)).toFixed(2)) : 0,
          })),
        };
      }),
    };

    return scorecard;
  },

  /**
   * Get match with current score
   * @param {string} matchId - Match ID
   * @returns {Object} Match with score
   */
  async getMatchWithScore(matchId) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        innings: {
          orderBy: { inningsNumber: 'asc' },
          include: {
            balls: {
              take: -1, // Last ball only for status
            },
          },
        },
      },
    });

    if (!match) {
      throw new Error(`Match ${matchId} not found`);
    }

    const currentInnings = match.innings.find((i) => i.inningsNumber === match.currentInnings);

    return {
      id: match.id,
      title: match.title,
      teamA: match.teamA,
      teamB: match.teamB,
      venue: match.venue,
      matchType: match.matchType,
      status: match.status,
      currentInnings: match.currentInnings,
      innings: match.innings.map((inn) => ({
        inningsNumber: inn.inningsNumber,
        battingTeam: inn.battingTeam,
        totalRuns: inn.totalRuns,
        wickets: inn.wickets,
        overs: ScoringEngine.calculateOvers(inn.legalBalls),
        runRate: ScoringEngine.calculateRunRate(inn.totalRuns, inn.legalBalls),
      })),
      currentScore: currentInnings
        ? {
            runs: currentInnings.totalRuns,
            wickets: currentInnings.wickets,
            overs: ScoringEngine.calculateOvers(currentInnings.legalBalls),
            runRate: ScoringEngine.calculateRunRate(currentInnings.totalRuns, currentInnings.legalBalls),
          }
        : null,
    };
  },
};

  /**
   * Get all deliveries for a match after a sequence number
   * @param {string} matchId - Match ID
   * @param {number} since - Return balls after this sequence number
   * @returns {Array} Array of balls
   */
  async getBallsSince(matchId, since = 0) {
    // Validate match exists
    await prisma.match.findUniqueOrThrow({
      where: { id: matchId },
    });

    return prisma.ball.findMany({
      where: {
        matchId,
        seq: { gt: since },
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
  },

  /**
   * Get scorecard for a match
   * @param {string} matchId - Match ID
   * @returns {Object} Scorecard data
   */
  async getScorecard(matchId) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        innings: {
          orderBy: { inningsNumber: 'asc' },
          include: {
            balls: {
              orderBy: { seq: 'asc' },
            },
          },
        },
      },
    });

    if (!match) {
      throw new Error(`Match ${matchId} not found`);
    }

    // Calculate scorecard data
    const scorecard = {
      match: {
        id: match.id,
        title: match.title,
        teamA: match.teamA,
        teamB: match.teamB,
        venue: match.venue,
        status: match.status,
      },
      innings: match.innings.map((inn) => {
        const extrasBreakdown = {
          wides: 0,
          noBalls: 0,
          byes: 0,
          legByes: 0,
        };

        let topBatters = {};
        let topBowlers = {};

        inn.balls.forEach((ball) => {
          if (ball.extraType === 'WIDE') extrasBreakdown.wides += ball.extraRuns;
          if (ball.extraType === 'NO_BALL') extrasBreakdown.noBalls += ball.extraRuns;
          if (ball.extraType === 'BYE') extrasBreakdown.byes += ball.extraRuns;
          if (ball.extraType === 'LEG_BYE') extrasBreakdown.legByes += ball.extraRuns;

          // Track batters
          if (!topBatters[ball.batter]) {
            topBatters[ball.batter] = { runs: 0, balls: 0, dismissal: null };
          }
          topBatters[ball.batter].runs += ball.batterRuns;
          if (ball.isLegal) topBatters[ball.batter].balls += 1;
          if (ball.isWicket && ball.dismissedPlayer === ball.batter) {
            topBatters[ball.batter].dismissal = ball.wicketType;
          }

          // Track bowlers
          if (!topBowlers[ball.bowler]) {
            topBowlers[ball.bowler] = { runs: 0, balls: 0, wickets: 0 };
          }
          if (ball.isLegal) topBowlers[ball.bowler].balls += 1;
          topBowlers[ball.bowler].runs += ball.extraRuns;
          if (ball.isWicket) topBowlers[ball.bowler].wickets += 1;
        });

        return {
          inningsNumber: inn.inningsNumber,
          battingTeam: inn.battingTeam,
          totalRuns: inn.totalRuns,
          wickets: inn.wickets,
          overs: ScoringEngine.calculateOvers(inn.legalBalls),
          runRate: ScoringEngine.calculateRunRate(inn.totalRuns, inn.legalBalls),
          extrasBreakdown,
          topBatters: Object.entries(topBatters).map(([name, stats]) => ({
            name,
            ...stats,
            strikeRate: stats.balls > 0 ? parseFloat((stats.runs / stats.balls * 100).toFixed(2)) : 0,
          })),
          topBowlers: Object.entries(topBowlers).map(([name, stats]) => ({
            name,
            ...stats,
            economy: stats.balls > 0 ? parseFloat((stats.runs / (stats.balls / 6)).toFixed(2)) : 0,
          })),
        };
      }),
    };

    return scorecard;
  },

  /**
   * Get match with current score
   * @param {string} matchId - Match ID
   * @returns {Object} Match with score
   */
  async getMatchWithScore(matchId) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        innings: {
          orderBy: { inningsNumber: 'asc' },
          include: {
            balls: {
              take: -1, // Last ball only for status
            },
          },
        },
      },
    });

    if (!match) {
      throw new Error(`Match ${matchId} not found`);
    }

    const currentInnings = match.innings.find((i) => i.inningsNumber === match.currentInnings);

    return {
      id: match.id,
      title: match.title,
      teamA: match.teamA,
      teamB: match.teamB,
      venue: match.venue,
      matchType: match.matchType,
      status: match.status,
      currentInnings: match.currentInnings,
      innings: match.innings.map((inn) => ({
        inningsNumber: inn.inningsNumber,
        battingTeam: inn.battingTeam,
        totalRuns: inn.totalRuns,
        wickets: inn.wickets,
        overs: ScoringEngine.calculateOvers(inn.legalBalls),
        runRate: ScoringEngine.calculateRunRate(inn.totalRuns, inn.legalBalls),
      })),
      currentScore: currentInnings
        ? {
            runs: currentInnings.totalRuns,
            wickets: currentInnings.wickets,
            overs: ScoringEngine.calculateOvers(currentInnings.legalBalls),
            runRate: ScoringEngine.calculateRunRate(currentInnings.totalRuns, currentInnings.legalBalls),
          }
        : null,
    };
  },
};
