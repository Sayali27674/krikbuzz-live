/**
 * Match Summary Service
 * Generates AI summaries for completed innings and matches
 */

import env from '../../config/env.js';
import { groqProvider } from './groqProvider.js';
import { responseValidator } from './responseValidator.js';
import { contextBuilder } from './contextBuilder.js';
import { prompts } from './prompts.js';

class MatchSummaryService {
  /**
   * Generate a summary for completed match or innings
   * @param {string} matchId - Match ID
   * @param {string} type - 'match' or 'innings'
   * @param {number} inningNumber - Inning number (optional, for 'innings' type)
   * @returns {Promise<string>} - Generated summary
   */
  async generateSummary(matchId, type = 'match', inningNumber = null) {
    if (!groqProvider.isReady()) {
      return this.getDefaultSummary(type);
    }

    try {
      let summary = null;

      if (type === 'innings' && inningNumber) {
        summary = await this.generateInningsSummary(matchId, inningNumber);
      } else {
        summary = await this.generateMatchSummary(matchId);
      }

      return summary || this.getDefaultSummary(type);
    } catch (error) {
      console.error('Error generating summary:', error);
      return this.getDefaultSummary(type);
    }
  }

  /**
   * Generate innings summary
   */
  async generateInningsSummary(matchId, inningNumber) {
    try {
      const context = await contextBuilder.buildSummaryContext(matchId);
      if (!context) {
        return null;
      }

      const prompt = prompts.inningsSummary(inningNumber, context);
      if (!prompt) {
        return null;
      }

      const response = await groqProvider.call(
        env.GROQ_SUMMARY_MODEL,
        [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.userMessage },
        ],
        {
          temperature: 0.7,
          maxTokens: 200,
        }
      );

      const sanitized = responseValidator.sanitize(response);
      if (responseValidator.validateSummary(sanitized)) {
        return sanitized;
      }

      return null;
    } catch (error) {
      console.error('Error generating innings summary:', error);
      return null;
    }
  }

  /**
   * Generate match summary
   */
  async generateMatchSummary(matchId) {
    try {
      const context = await contextBuilder.buildSummaryContext(matchId);
      if (!context) {
        return null;
      }

      const prompt = prompts.summary(context);
      const response = await groqProvider.call(
        env.GROQ_SUMMARY_MODEL,
        [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.userMessage },
        ],
        {
          temperature: 0.7,
          maxTokens: 300,
        }
      );

      const sanitized = responseValidator.sanitize(response);
      if (responseValidator.validateSummary(sanitized)) {
        return sanitized;
      }

      return null;
    } catch (error) {
      console.error('Error generating match summary:', error);
      return null;
    }
  }

  /**
   * Get default summary (fallback)
   */
  getDefaultSummary(type) {
    if (type === 'innings') {
      return 'Innings summary will be available when the AI service is configured.';
    }
    return 'Match summary will be available when the AI service is configured.';
  }
}

export const matchSummaryService = new MatchSummaryService();
