-- AlterTable
-- Drop the old unique constraint on Prediction
ALTER TABLE "Prediction" DROP CONSTRAINT IF EXISTS "Prediction_userId_matchId_key";

-- Drop old columns if they exist
ALTER TABLE "Prediction" DROP COLUMN IF EXISTS "prediction";
ALTER TABLE "Prediction" DROP COLUMN IF EXISTS "confidence";
ALTER TABLE "Prediction" DROP COLUMN IF EXISTS "result";

-- Add new columns for Phase 4 prediction system
ALTER TABLE "Prediction" ADD COLUMN "inningsNumber" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Prediction" ADD COLUMN "overNumber" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Prediction" ADD COLUMN "bucket" VARCHAR(255) NOT NULL DEFAULT '0-5';
ALTER TABLE "Prediction" ADD COLUMN "actualBucket" VARCHAR(255);
ALTER TABLE "Prediction" ADD COLUMN "points" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Prediction" ADD COLUMN "status" VARCHAR(255) NOT NULL DEFAULT 'PENDING';
ALTER TABLE "Prediction" ADD COLUMN "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Prediction" ADD COLUMN "settledAt" TIMESTAMP(3);

-- Create new unique constraint for Phase 4 (one prediction per user per over)
ALTER TABLE "Prediction" ADD CONSTRAINT "Prediction_userId_matchId_inningsNumber_overNumber_key" UNIQUE ("userId", "matchId", "inningsNumber", "overNumber");

-- Add indexes for prediction queries
CREATE INDEX "Prediction_matchId_inningsNumber_overNumber_idx" ON "Prediction"("matchId", "inningsNumber", "overNumber");
CREATE INDEX "Prediction_userId_matchId_idx" ON "Prediction"("userId", "matchId");
CREATE INDEX "Prediction_status_idx" ON "Prediction"("status");
