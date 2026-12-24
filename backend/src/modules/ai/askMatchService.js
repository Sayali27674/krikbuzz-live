/**
 * Ask the Match Service
 * Handles user questions about live matches with verified data
 */

import env from '../../config/env.js';
import { groqProvider } from './groqProvider.js';
import { responseValidator } from './responseValidator.js';
import { contextBuilder } from './contextBuilder.js';
import { prompts } from './prompts.js';

class AskMatchService {
  constructor() {
    this.timeout = env.GROQ_TIMEOUT_MS;
  }

  /**
   * Answer a question about a match
   * @param {string} matchId - Match ID
   * @param {string} question - User's question
   * @returns {Promise<{answer: string, source: string}>} - Answer with source
   */
  async answerQuestion(matchId, question) {
    if (!question || typeof question !== 'string') {
      return {
        answer: 'Please provide a valid question.',
        source: 'validation',
      };
    }

    // Validate question length
    if (question.length < 3 || question.length > 500) {
      return {
        answer: 'Question must be between 3 and 500 characters.',
        source: 'validation',
      };
    }

    // Check if Groq is configured
    if (!groqProvider.isReady()) {
      return {
        answer: this.getDefaultAnswer(question),
        source: 'fallback',
      };
    }

    try {
      // Build verified match context
      const context = await contextBuilder.buildMatchContext(matchId);
      if (!context) {
        return {
          answer: "I couldn't find information about this match.",
          source: 'error',
        };
      }

      // Generate answer using Groq
      const prompt = prompts.askMatch(question, context);
      const response = await groqProvider.call(
        env.GROQ_ASK_MATCH_MODEL,
        [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.userMessage },
        ],
        {
          temperature: 0.5, // Lower temperature for factual answers
          maxTokens: 300,
        }
      );

      const sanitized = responseValidator.sanitize(response);

      if (!responseValidator.validateAnswer(sanitized)) {
        return {
          answer: "I couldn't generate a reliable answer to that question.",
          source: 'validation_failed',
        };
      }

      return {
        answer: sanitized,
        source: 'ai',
      };
    } catch (error) {
      console.error('Error answering question:', error);

      if (error.message === 'RATE_LIMITED') {
        return {
          answer: 'The AI service is currently rate-limited. Please try again later.',
          source: 'rate_limited',
        };
      }

      if (error.message === 'TIMEOUT') {
        return {
          answer: 'The AI service took too long to respond. Please try again.',
          source: 'timeout',
        };
      }

      return {
        answer: 'Unable to process your question at this time.',
        source: 'error',
      };
    }
  }

  /**
   * Get a default answer when AI is not available
   */
  getDefaultAnswer(question) {
    const lowerQuestion = question.toLowerCase();

    // Simple pattern matching for common questions
    if (lowerQuestion.includes('wicket') || lowerQuestion.includes('fall')) {
      return 'Please refer to the match scorecard for wicket information.';
    }

    if (lowerQuestion.includes('boundary') || lowerQuestion.includes('four')) {
      return 'Please refer to the live scoreboard for boundary information.';
    }

    if (lowerQuestion.includes('six')) {
      return 'Please refer to the live scoreboard for six information.';
    }

    if (lowerQuestion.includes('over') || lowerQuestion.includes('overs')) {
      return 'Please refer to the match scorecard for over information.';
    }

    return "I'm currently unable to answer detailed questions. Please check the match scorecard and live updates.";
  }
}

export const askMatchService = new AskMatchService();
