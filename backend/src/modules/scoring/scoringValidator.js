/**
 * Scoring Request Validators
 * Zod schemas for delivery and innings validation
 */

import { z } from 'zod';

export const deliverySchema = z.object({
  batter: z.string().min(1, 'Batter name required'),
  bowler: z.string().min(1, 'Bowler name required'),
  batterRuns: z.number().int().min(0).max(6, 'Batter runs must be 0-6'),
  extraRuns: z.number().int().min(0, 'Extra runs must be non-negative'),
  extraType: z.enum(['WIDE', 'NO_BALL', 'BYE', 'LEG_BYE']).optional(),
  isLegal: z.boolean().default(true),
  isWicket: z.boolean().default(false),
  wicketType: z
    .enum(['BOWLED', 'CAUGHT', 'LBW', 'RUN_OUT', 'STUMPED', 'HIT_WICKET'])
    .optional(),
  dismissedPlayer: z.string().optional(),
  commentary: z.string().optional(),
});

export const validateDelivery = (data) => {
  return deliverySchema.parse(data);
};
