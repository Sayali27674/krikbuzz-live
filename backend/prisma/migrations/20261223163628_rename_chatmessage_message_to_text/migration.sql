/*
  Warnings:

  - You are about to drop the column `message` on the `ChatMessage` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Prediction` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Prediction` table. All the data in the column will be lost.
  - Added the required column `text` to the `ChatMessage` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ChatStatus" AS ENUM ('APPROVED', 'REJECTED');

-- DropIndex
DROP INDEX "Prediction_matchId_idx";

-- DropIndex
DROP INDEX "Prediction_userId_idx";

-- DropIndex
DROP INDEX "Prediction_userId_matchId_key";

-- AlterTable
ALTER TABLE "ChatMessage" DROP COLUMN "message",
ADD COLUMN     "status" "ChatStatus" NOT NULL DEFAULT 'APPROVED',
ADD COLUMN     "text" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Prediction" DROP COLUMN "createdAt",
DROP COLUMN "updatedAt",
ALTER COLUMN "inningsNumber" DROP DEFAULT,
ALTER COLUMN "overNumber" DROP DEFAULT,
ALTER COLUMN "bucket" DROP DEFAULT,
ALTER COLUMN "bucket" SET DATA TYPE TEXT,
ALTER COLUMN "actualBucket" SET DATA TYPE TEXT,
ALTER COLUMN "status" SET DATA TYPE TEXT;

-- DropEnum
DROP TYPE "PredictionResult";

-- CreateIndex
CREATE INDEX "ChatMessage_status_idx" ON "ChatMessage"("status");
