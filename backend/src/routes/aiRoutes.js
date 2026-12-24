/**
 * AI Routes
 * Endpoints for AI commentary, Ask the Match, and summaries
 */

import express from 'express';
import {
  askMatch,
  getCommentary,
  getCommentaryForBall,
  getCommentaryStatus,
  generateMatchSummary,
} from '../modules/ai/aiController.js';

const router = express.Router();

// Ask the Match endpoint
router.post('/:id/ask', askMatch);

// Commentary endpoints
router.get('/:id/commentary', getCommentary);
router.get('/:id/commentary/:seq', getCommentaryForBall);
router.get('/:id/commentary/status', getCommentaryStatus);

// Summary endpoints
router.post('/:id/summary', generateMatchSummary);

export default router;
