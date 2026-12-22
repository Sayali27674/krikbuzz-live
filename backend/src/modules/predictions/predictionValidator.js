/**
 * Prediction Validator
 * Input validation for prediction endpoints
 */

import { z } from 'zod';
import { PredictionScoring } from './predictionScoring.js';

export const predictionValidator = {
  submitPredictionSchema: z.object({
    innings: z.number().int().min(1).max(2),
    over: z.number().int().min(0).max(19),
    bucket: z.enum([
      PredictionScoring.BUCKETS.BUCKET_0_5,
      PredictionScoring.BUCKETS.BUCKET_6_10,
      PredictionScoring.BUCKETS.BUCKET_11_PLUS,
    ]),
  }),

  validateSubmitPrediction(data) {
    return this.submitPredictionSchema.parse(data);
  },

  leaderboardQuerySchema: z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  }),

  validateLeaderboardQuery(data) {
    return this.leaderboardQuerySchema.parse(data);
  },
};
