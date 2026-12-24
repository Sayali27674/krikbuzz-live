/**
 * Match Context Builder
 * Retrieves and structures verified match data for AI analysis
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

class ContextBuilder {
  /**
   * Build context for a specific ball (delivery)
   * Used for AI commentary generation
   */
  async buildBallContext(matchId, ballSeq) {
    try {
      const match = await prisma.match.findUnique({
        where: { id: matchId },
        include: {
          innings: true,
          balls: {
            where: { seq: { lte: ballSeq } },
            orderBy: { seq: 'desc' },
            take: 5, // Last 5 balls for context
          },
        },
      });

      if (!match) {
        return null;
      }

      const ball = match.balls.find(b => b.seq === ballSeq);
      if (!ball) {
        return null;
      }

      // Get current innings
      const currentInnings = match.innings.find(
        i => i.inningsNumber === match.currentInnings
      );

      return {
        match: {
          id: match.id,
          title: match.title,
          teamA: match.teamA,
          teamB: match.teamB,
          venue: match.venue,
          status: match.status,
          currentInnings: match.currentInnings,
        },
        innings: currentInnings ? {
          number: currentInnings.inningsNumber,
          battingTeam: currentInnings.battingTeam,
          bowlingTeam: currentInnings.bowlingTeam,
          totalRuns: currentInnings.totalRuns,
          wickets: currentInnings.wickets,
          legalBalls: currentInnings.legalBalls,
          overs: this.calculateOvers(currentInnings.legalBalls),
          runRate: this.calculateRunRate(currentInnings.totalRuns, currentInnings.legalBalls),
        } : null,
        ball: {
          seq: ball.seq,
          overNumber: ball.overNumber,
          ballInOver: ball.ballInOver,
          batter: ball.batter,
          bowler: ball.bowler,
          batterRuns: ball.batterRuns,
          extraRuns: ball.extraRuns,
          totalRuns: ball.totalRuns,
          extraType: ball.extraType,
          isLegal: ball.isLegal,
          isWicket: ball.isWicket,
          wicketType: ball.wicketType,
          dismissedPlayer: ball.dismissedPlayer,
        },
        recentBalls: match.balls
          .reverse()
          .slice(1, 6)
          .map(b => ({
            overNumber: b.overNumber,
            ballInOver: b.ballInOver,
            batter: b.batter,
            bowler: b.bowler,
            totalRuns: b.totalRuns,
            extraType: b.extraType,
            isWicket: b.isWicket,
          })),
      };
    } catch (error) {
      console.error('Error building ball context:', error);
      return null;
    }
  }

  /**
   * Build context for Ask the Match questions
   * Includes match statistics and history
   */
  async buildMatchContext(matchId) {
    try {
      const match = await prisma.match.findUnique({
        where: { id: matchId },
        include: {
          innings: true,
          balls: true,
        },
      });

      if (!match) {
        return null;
      }

      // Calculate statistics
      const stats = this.calculateMatchStatistics(match.balls, match.innings);

      return {
        match: {
          id: match.id,
          title: match.title,
          teamA: match.teamA,
          teamB: match.teamB,
          venue: match.venue,
          matchType: match.matchType,
          status: match.status,
          currentInnings: match.currentInnings,
        },
        inningsData: match.innings.map(innings => ({
          number: innings.inningsNumber,
          battingTeam: innings.battingTeam,
          bowlingTeam: innings.bowlingTeam,
          totalRuns: innings.totalRuns,
          wickets: innings.wickets,
          legalBalls: innings.legalBalls,
          overs: this.calculateOvers(innings.legalBalls),
          runRate: this.calculateRunRate(innings.totalRuns, innings.legalBalls),
        })),
        statistics: stats,
      };
    } catch (error) {
      console.error('Error building match context:', error);
      return null;
    }
  }

  /**
   * Calculate match statistics from balls and innings
   */
  calculateMatchStatistics(balls, innings) {
    const stats = {
      totalDeliveries: balls.length,
      totalWickets: balls.filter(b => b.isWicket).length,
      totalBoundaries: balls.filter(b => b.totalRuns === 4 && b.batterRuns === 4).length,
      totalSixes: balls.filter(b => b.totalRuns === 6 && b.batterRuns === 6).length,
      totalExtras: balls.reduce((sum, b) => sum + (b.extraRuns || 0), 0),
      byInnings: {},
    };

    // Per-innings stats
    for (const inning of innings) {
      const inningBalls = balls.filter(b => b.inningsId === inning.id);
      stats.byInnings[`innings_${inning.inningsNumber}`] = {
        totalRuns: inning.totalRuns,
        wickets: inning.wickets,
        legalBalls: inning.legalBalls,
        overs: this.calculateOvers(inning.legalBalls),
        runRate: this.calculateRunRate(inning.totalRuns, inning.legalBalls),
        boundaries: inningBalls.filter(b => b.totalRuns === 4 && b.batterRuns === 4).length,
        sixes: inningBalls.filter(b => b.totalRuns === 6 && b.batterRuns === 6).length,
      };
    }

    return stats;
  }

  /**
   * Calculate overs from legal balls
   * E.g., 86 balls = 14.2 overs (14 complete overs + 2 balls)
   */
  calculateOvers(legalBalls) {
    const overs = Math.floor(legalBalls / 6);
    const balls = legalBalls % 6;
    return `${overs}.${balls}`;
  }

  /**
   * Calculate run rate
   */
  calculateRunRate(runs, legalBalls) {
    if (legalBalls === 0) return 0;
    const overs = legalBalls / 6;
    return parseFloat((runs / overs).toFixed(2));
  }

  /**
   * Build context for match summary
   */
  async buildSummaryContext(matchId) {
    try {
      const match = await prisma.match.findUnique({
        where: { id: matchId },
        include: {
          innings: {
            include: {
              balls: {
                orderBy: { seq: 'desc' },
                take: 1, // Last ball of innings
              },
            },
          },
          balls: true,
        },
      });

      if (!match) {
        return null;
      }

      return {
        match: {
          id: match.id,
          title: match.title,
          teamA: match.teamA,
          teamB: match.teamB,
          venue: match.venue,
          status: match.status,
        },
        innings: match.innings.map(inning => ({
          number: inning.inningsNumber,
          battingTeam: inning.battingTeam,
          totalRuns: inning.totalRuns,
          wickets: inning.wickets,
          overs: this.calculateOvers(inning.legalBalls),
          runRate: this.calculateRunRate(inning.totalRuns, inning.legalBalls),
        })),
        totalBalls: match.balls.length,
        status: match.status,
      };
    } catch (error) {
      console.error('Error building summary context:', error);
      return null;
    }
  }
}

export const contextBuilder = new ContextBuilder();
