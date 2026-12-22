/**
 * Prediction Routes
 * API endpoints for predictions and leaderboards
 */

import express from 'express';
import { predictionController } from '../modules/predictions/predictionController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// All prediction endpoints require authentication
router.use(authMiddleware);

// Submit a prediction
router.post('/:id/predictions', predictionController.submitPrediction);

// Get user's prediction for an over
router.get('/:id/predictions/me', predictionController.getUserPrediction);

// Get prediction history
router.get('/:id/predictions/history', predictionController.getPredictionHistory);

// Get prediction statistics for an over
router.get('/:id/predictions/stats', predictionController.getPredictionStats);

// Get match leaderboard
router.get('/:id/leaderboard', predictionController.getMatchLeaderboard);

// Overall leaderboard (can be on a separate mount point)
// This route would be better at /api/leaderboard but we'll add it here too
router.get('/', predictionController.getOverallLeaderboard);

export default router;
