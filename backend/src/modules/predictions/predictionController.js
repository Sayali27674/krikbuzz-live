/**
 * Prediction Controller
 * Handles prediction API endpoints
 */

import { PredictionService } from './predictionService.js';
import { predictionValidator } from './predictionValidator.js';
import { AppError } from '../../utils/errors.js';

export const predictionController = {
  /**
   * POST /api/matches/:id/predictions
   * Submit a prediction for an over
   */
  async submitPrediction(req, res, next) {
    try {
      const { id: matchId } = req.params;
      
      // Verify authentication
      if (!req.user || !req.user.userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
      }

      const userId = req.user.userId;

      // Validate input
      const { innings, over, bucket } = predictionValidator.validateSubmitPrediction(req.body);

      // Submit prediction
      const prediction = await PredictionService.submitPrediction(
        userId,
        matchId,
        innings,
        over,
        bucket
      );

      res.status(201).json({
        success: true,
        data: prediction,
      });
    } catch (error) {
      if (error.message.includes('not found')) {
        return next(new AppError('Match not found', 404, 'NOT_FOUND'));
      }
      if (error.message.includes('Invalid')) {
        return next(new AppError(error.message, 400, 'INVALID_INPUT'));
      }
      if (error.message.includes('already')) {
        return next(new AppError(error.message, 409, 'CONFLICT'));
      }
      if (error.message.includes('locked')) {
        return next(new AppError(error.message, 409, 'OVER_LOCKED'));
      }
      next(error);
    }
  },

  /**
   * GET /api/matches/:id/predictions/me
   * Get authenticated user's prediction for an over
   */
  async getUserPrediction(req, res, next) {
    try {
      const { id: matchId } = req.params;
      
      // Verify authentication
      if (!req.user || !req.user.userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
      }

      const userId = req.user.userId;
      const { innings, over } = predictionValidator.validateLeaderboardQuery(req.query);

      const prediction = await PredictionService.getUserPrediction(userId, matchId, innings, over);

      res.status(200).json({
        success: true,
        data: prediction,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/matches/:id/predictions/history
   * Get user's prediction history for a match
   */
  async getPredictionHistory(req, res, next) {
    try {
      const { id: matchId } = req.params;
      
      // Verify authentication
      if (!req.user || !req.user.userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
      }

      const userId = req.user.userId;

      const history = await PredictionService.getUserPredictionHistory(userId, matchId);

      res.status(200).json({
        success: true,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/matches/:id/predictions/stats
   * Get prediction statistics for an over
   */
  async getPredictionStats(req, res, next) {
    try {
      const { id: matchId } = req.params;
      const { innings, over } = predictionValidator.validateLeaderboardQuery(req.query);

      const stats = await PredictionService.getPredictionStats(matchId, innings, over);

      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/matches/:id/leaderboard
   * Get match leaderboard
   */
  async getMatchLeaderboard(req, res, next) {
    try {
      const { id: matchId } = req.params;
      const { limit, offset } = predictionValidator.validateLeaderboardQuery(req.query);

      const leaderboard = await PredictionService.getMatchLeaderboard(matchId, limit, offset);

      res.status(200).json({
        success: true,
        data: leaderboard,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/leaderboard
   * Get overall leaderboard
   */
  async getOverallLeaderboard(req, res, next) {
    try {
      const { limit, offset } = predictionValidator.validateLeaderboardQuery(req.query);

      const leaderboard = await PredictionService.getOverallLeaderboard(limit, offset);

      res.status(200).json({
        success: true,
        data: leaderboard,
      });
    } catch (error) {
      next(error);
    }
  },
};
