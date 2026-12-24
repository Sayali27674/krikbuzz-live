/**
 * AI Controller
 * HTTP handlers for AI endpoints
 */

import { askMatchService } from './askMatchService.js';
import { commentaryService } from './commentaryService.js';
import { matchSummaryService } from './matchSummaryService.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * POST /api/matches/:id/ask
 * Answer a question about the match
 */
export const askMatch = async (req, res) => {
  try {
    const { id } = req.params;
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({
        success: false,
        message: 'Question is required',
        error: 'MISSING_QUESTION',
        statusCode: 400,
      });
    }

    // Verify match exists
    const match = await prisma.match.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found',
        error: 'NOT_FOUND',
        statusCode: 404,
      });
    }

    // Get answer
    const result = await askMatchService.answerQuestion(id, question);

    return res.json({
      success: true,
      data: {
        question,
        answer: result.answer,
        source: result.source,
      },
    });
  } catch (error) {
    console.error('Error in askMatch:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
      statusCode: 500,
    });
  }
};

/**
 * GET /api/matches/:id/commentary
 * Get commentary history for a match
 */
export const getCommentary = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 30, since = 0 } = req.query;

    const limitNum = Math.min(parseInt(limit) || 30, 100);
    const sinceNum = Math.max(parseInt(since) || 0, 0);

    // Verify match exists
    const match = await prisma.match.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found',
        error: 'NOT_FOUND',
        statusCode: 404,
      });
    }

    // Get commentary
    const commentary = await commentaryService.getRecentCommentary(id, limitNum, sinceNum);

    return res.json({
      success: true,
      data: {
        commentary,
        count: commentary.length,
        limit: limitNum,
        since: sinceNum,
      },
    });
  } catch (error) {
    console.error('Error in getCommentary:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
      statusCode: 500,
    });
  }
};

/**
 * GET /api/matches/:id/commentary/:seq
 * Get commentary for a specific ball
 */
export const getCommentaryForBall = async (req, res) => {
  try {
    const { id, seq } = req.params;
    const seqNum = parseInt(seq);

    if (isNaN(seqNum) || seqNum < 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ball sequence number',
        error: 'INVALID_SEQ',
        statusCode: 400,
      });
    }

    // Verify match exists
    const match = await prisma.match.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found',
        error: 'NOT_FOUND',
        statusCode: 404,
      });
    }

    // Get commentary
    const commentary = await commentaryService.getCommentaryForBall(id, seqNum);

    if (!commentary) {
      return res.status(404).json({
        success: false,
        message: 'Commentary not found for this ball',
        error: 'NOT_FOUND',
        statusCode: 404,
      });
    }

    return res.json({
      success: true,
      data: commentary,
    });
  } catch (error) {
    console.error('Error in getCommentaryForBall:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
      statusCode: 500,
    });
  }
};

/**
 * GET /api/matches/:id/commentary/status
 * Get commentary status for a match
 */
export const getCommentaryStatus = async (req, res) => {
  try {
    const { id } = req.params;

    // Verify match exists
    const match = await prisma.match.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found',
        error: 'NOT_FOUND',
        statusCode: 404,
      });
    }

    // Get status
    const status = await commentaryService.getCommentaryStatus(id);

    return res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error('Error in getCommentaryStatus:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
      statusCode: 500,
    });
  }
};

/**
 * POST /api/matches/:id/summary
 * Generate match summary
 */
export const generateMatchSummary = async (req, res) => {
  try {
    const { id } = req.params;
    const { type = 'match', inningNumber = null } = req.body;

    // Validate type
    if (!['match', 'innings'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid summary type. Must be "match" or "innings".',
        error: 'INVALID_TYPE',
        statusCode: 400,
      });
    }

    // Verify match exists
    const match = await prisma.match.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found',
        error: 'NOT_FOUND',
        statusCode: 404,
      });
    }

    // Generate summary
    const summary = await matchSummaryService.generateSummary(id, type, inningNumber);

    return res.json({
      success: true,
      data: {
        type,
        inningNumber: inningNumber || null,
        summary,
      },
    });
  } catch (error) {
    console.error('Error in generateMatchSummary:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
      statusCode: 500,
    });
  }
};
