/**
 * Match Controller
 * Handles match-related API requests
 */

import { scoringService } from '../modules/scoring/index.js';
import { simulatorService } from '../modules/simulator/index.js';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../utils/errors.js';

const prisma = new PrismaClient();

export const matchController = {
  /**
   * GET /api/matches
   * Get all available matches
   */
  async getMatches(req, res, next) {
    try {
      const matches = await prisma.match.findMany({
        include: {
          innings: {
            orderBy: { inningsNumber: 'asc' },
            select: {
              inningsNumber: true,
              totalRuns: true,
              wickets: true,
              legalBalls: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      const data = matches.map((match) => {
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
          currentScore: currentInnings
            ? {
                runs: currentInnings.totalRuns,
                wickets: currentInnings.wickets,
                overs: `${Math.floor(currentInnings.legalBalls / 6)}.${currentInnings.legalBalls % 6}`,
              }
            : null,
        };
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/matches/:id
   * Get match details with current score
   */
  async getMatch(req, res, next) {
    try {
      const { id } = req.params;

      const match = await scoringService.getMatchWithScore(id);

      res.status(200).json({
        success: true,
        data: match,
      });
    } catch (error) {
      if (error.message.includes('not found')) {
        return next(new AppError('Match not found', 404, 'NOT_FOUND'));
      }
      next(error);
    }
  },

  /**
   * GET /api/matches/:id/balls
   * Get ball-by-ball data for a match
   */
  async getBalls(req, res, next) {
    try {
      const { id } = req.params;
      let { since } = req.query;

      since = since ? parseInt(since, 10) : 0;

      if (isNaN(since) || since < 0) {
        return next(new AppError('Invalid since parameter', 400, 'INVALID_INPUT'));
      }

      const balls = await scoringService.getBallsSince(id, since);

      res.status(200).json({
        success: true,
        data: {
          balls,
          count: balls.length,
        },
      });
    } catch (error) {
      if (error.message.includes('not found')) {
        return next(new AppError('Match not found', 404, 'NOT_FOUND'));
      }
      next(error);
    }
  },

  /**
   * GET /api/matches/:id/scorecard
   * Get detailed scorecard for a match
   */
  async getScorecard(req, res, next) {
    try {
      const { id } = req.params;

      const scorecard = await scoringService.getScorecard(id);

      res.status(200).json({
        success: true,
        data: scorecard,
      });
    } catch (error) {
      if (error.message.includes('not found')) {
        return next(new AppError('Match not found', 404, 'NOT_FOUND'));
      }
      next(error);
    }
  },

  /**
   * POST /api/matches/:id/delivery
   * Record a delivery (admin only)
   */
  async recordDelivery(req, res, next) {
    try {
      const { id } = req.params;
      const delivery = req.body;

      // Record the delivery
      const result = await scoringService.recordDelivery(id, delivery);

      res.status(201).json({
        success: true,
        data: {
          ball: result.ball,
          inningsState: result.inningsState,
        },
      });
    } catch (error) {
      if (error.message.includes('not found')) {
        return next(new AppError('Match not found', 404, 'NOT_FOUND'));
      }
      if (error.message.includes('completed')) {
        return next(new AppError('Match has already completed', 400, 'INVALID_STATE'));
      }
      next(error);
    }
  },

  /**
   * POST /api/matches/:id/simulate
   * Start simulator for a match (admin only)
   */
  async startSimulator(req, res, next) {
    try {
      const { id } = req.params;

      if (simulatorService.isRunning(id)) {
        return next(new AppError('Simulator already running', 400, 'SIMULATOR_RUNNING'));
      }

      await simulatorService.startSimulator(id);

      res.status(200).json({
        success: true,
        message: `Simulator started for match ${id}`,
      });
    } catch (error) {
      if (error.message.includes('not found')) {
        return next(new AppError('Match not found', 404, 'NOT_FOUND'));
      }
      next(error);
    }
  },

  /**
   * POST /api/matches/demo/initialize
   * Initialize and start demo match
   */
  async initializeDemo(req, res, next) {
    try {
      const match = await simulatorService.getOrCreateDemoMatch();

      // Start simulator if not already running
      if (!simulatorService.isRunning('demo')) {
        await simulatorService.startSimulator('demo');
      }

      res.status(200).json({
        success: true,
        message: 'Demo match initialized and simulator started',
        data: {
          id: match.id,
          title: match.title,
          teamA: match.teamA,
          teamB: match.teamB,
        },
      });
    } catch (error) {
      next(error);
    }
  },
};
