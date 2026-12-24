/**
 * AI Commentary Service
 * Generates AI commentary for delivered balls
 */

import { PrismaClient } from '@prisma/client';
import env from '../../config/env.js';
import { groqProvider } from './groqProvider.js';
import { responseValidator } from './responseValidator.js';
import { contextBuilder } from './contextBuilder.js';
import { prompts } from './prompts.js';

const prisma = new PrismaClient();

class CommentaryService {
  constructor() {
    this.maxRetries = env.AI_COMMENTARY_MAX_RETRIES;
    this.retryDelayMs = env.AI_COMMENTARY_RETRY_DELAY_MS;
    this.enabled = env.AI_COMMENTARY_ENABLED;
  }

  /**
   * Generate commentary for a ball (async, non-blocking)
   * This should be called after the ball is persisted
   */
  async generateCommentary(matchId, ballSeq) {
    if (!this.enabled || !groqProvider.isReady()) {
      return null;
    }

    // Run asynchronously without awaiting
    this.generateCommentaryInternal(matchId, ballSeq).catch(error => {
      console.error(`Failed to generate commentary for match ${matchId} ball ${ballSeq}:`, error.message);
    });

    return null;
  }

  /**
   * Internal commentary generation with retry logic
   */
  async generateCommentaryInternal(matchId, ballSeq) {
    try {
      // Check if commentary already exists for this ball
      const existing = await prisma.commentary.findFirst({
        where: {
          matchId,
          ballNumber: ballSeq,
        },
      });

      if (existing) {
        console.log(`Commentary already exists for match ${matchId} ball ${ballSeq}`);
        return;
      }

      // Build context
      const context = await contextBuilder.buildBallContext(matchId, ballSeq);
      if (!context) {
        console.error(`Failed to build context for match ${matchId} ball ${ballSeq}`);
        return;
      }

      // Try to generate commentary with retries
      let commentary = null;
      let lastError = null;

      for (let attempt = 0; attempt < this.maxRetries; attempt++) {
        try {
          if (attempt > 0) {
            await this.sleep(this.retryDelayMs * Math.pow(2, attempt - 1));
          }

          const prompt = prompts.commentary(context);
          const response = await groqProvider.call(
            env.GROQ_COMMENTARY_MODEL,
            [
              { role: 'system', content: prompt.system },
              { role: 'user', content: prompt.userMessage },
            ],
            {
              temperature: 0.8,
              maxTokens: 150,
            }
          );

          const sanitized = responseValidator.sanitize(response);
          if (responseValidator.validateCommentary(sanitized)) {
            commentary = sanitized;
            break;
          }
        } catch (error) {
          lastError = error;
          console.warn(`Commentary generation attempt ${attempt + 1} failed:`, error.message);

          if (error.message === 'RATE_LIMITED') {
            console.warn('Rate limited by Groq API, stopping retries');
            break;
          }
        }
      }

      // Persist commentary
      if (commentary) {
        const persistedCommentary = await prisma.commentary.create({
          data: {
            matchId,
            ballNumber: ballSeq,
            userId: 'ai-system', // System-generated commentary
            text: commentary,
          },
        });

        console.log(`✓ Generated commentary for match ${matchId} ball ${ballSeq}`);

        // Broadcast to WebSocket clients
        try {
          const { getWebSocketServer } = await import('../realtime/websocketServer.js');
          const wsServer = getWebSocketServer();
          if (wsServer) {
            wsServer.broadcastAICommentary(matchId, persistedCommentary);
          }
        } catch (error) {
          console.error('Error broadcasting AI commentary:', error.message);
          // Don't fail if broadcast fails
        }
      } else {
        console.error(`Failed to generate valid commentary after ${this.maxRetries} attempts:`, lastError?.message);
      }
    } catch (error) {
      console.error('Error in generateCommentaryInternal:', error);
    }
  }

  /**
   * Get commentary for a ball
   */
  async getCommentaryForBall(matchId, ballSeq) {
    try {
      return await prisma.commentary.findFirst({
        where: {
          matchId,
          ballNumber: ballSeq,
        },
      });
    } catch (error) {
      console.error('Error fetching commentary:', error);
      return null;
    }
  }

  /**
   * Get recent commentary for a match
   */
  async getRecentCommentary(matchId, limit = 30, since = 0) {
    try {
      return await prisma.commentary.findMany({
        where: {
          matchId,
          ballNumber: { gte: since },
        },
        orderBy: { ballNumber: 'desc' },
        take: limit,
      });
    } catch (error) {
      console.error('Error fetching recent commentary:', error);
      return [];
    }
  }

  /**
   * Get commentary status
   */
  async getCommentaryStatus(matchId) {
    try {
      const match = await prisma.match.findUnique({
        where: { id: matchId },
        include: { balls: true },
      });

      if (!match) {
        return null;
      }

      const commentary = await prisma.commentary.findMany({
        where: { matchId },
      });

      return {
        totalDeliveries: match.balls.length,
        completedCommentary: commentary.length,
        pendingCommentary: match.balls.length - commentary.length,
        latestProcessedSeq: Math.max(...match.balls.map(b => b.seq), 0),
      };
    } catch (error) {
      console.error('Error getting commentary status:', error);
      return null;
    }
  }

  /**
   * Utility: sleep for given milliseconds
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const commentaryService = new CommentaryService();
