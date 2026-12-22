/**
 * Match Routes
 * Endpoints for match and ball data
 */

import express from 'express';
import { matchController } from '../controllers/matchController.js';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware.js';
import { validateDelivery } from '../modules/scoring/index.js';

const router = express.Router();

// Public routes
router.get('/', matchController.getMatches);
router.get('/:id', matchController.getMatch);
router.get('/:id/balls', matchController.getBalls);
router.get('/:id/scorecard', matchController.getScorecard);

// Admin routes (require authentication and admin role)
router.post('/:id/delivery', authMiddleware, adminMiddleware, (req, res, next) => {
  try {
    validateDelivery(req.body);
    matchController.recordDelivery(req, res, next);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/simulate', authMiddleware, adminMiddleware, matchController.startSimulator);
router.post('/demo/initialize', matchController.initializeDemo);

export default router;
