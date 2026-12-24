/**
 * AI Prompts
 * System and context prompts for different AI tasks
 */

export const prompts = {
  /**
   * Ball-by-ball commentary prompt
   */
  commentary: (context) => {
    const ballInfo = `
Over ${context.ball.overNumber + 1}, Ball ${context.ball.ballInOver + 1}:
- Batter: ${context.ball.batter}
- Bowler: ${context.ball.bowler}
- Runs: ${context.ball.totalRuns}
${context.ball.isWicket ? `- WICKET: ${context.ball.dismissedPlayer} (${context.ball.wicketType})` : ''}
${context.ball.extraType ? `- Extra: ${context.ball.extraType}` : ''}
`;

    const inningsInfo = context.innings ? `
Current Match Situation:
- Innings: ${context.innings.number} (${context.innings.battingTeam})
- Score: ${context.innings.totalRuns}/${context.innings.wickets}
- Overs: ${context.innings.overs}
- Run Rate: ${context.innings.runRate}
` : '';

    return {
      system: `You are an expert cricket commentator. Generate a natural, enthusiastic single-line commentary for the delivered ball. 
Be concise, entertaining, and factual. Comment on the action, not on player personalities or records.
Respond with ONLY the commentary text, nothing else.`,
      userMessage: `${inningsInfo}${ballInfo}Generate exciting cricket commentary for this delivery.`,
    };
  },

  /**
   * Ask the Match prompt
   */
  askMatch: (question, context) => {
    const matchData = `
Match: ${context.match.title} at ${context.match.venue}
Teams: ${context.match.teamA} vs ${context.match.teamB}
Status: ${context.match.status}

Match Statistics:
${Object.entries(context.statistics.byInnings)
  .map(([inning, stats]) => `${inning}: ${stats.totalRuns}/${stats.wickets} in ${stats.overs} overs (RR: ${stats.runRate})`)
  .join('\n')}

Current Standings:
- Total Deliveries: ${context.statistics.totalDeliveries}
- Total Wickets: ${context.statistics.totalWickets}
- Total Boundaries: ${context.statistics.totalBoundaries}
- Total Sixes: ${context.statistics.totalSixes}
`;

    return {
      system: `You are a cricket analyst with access to verified match data. Answer questions about the ongoing match using ONLY the provided data.
If the information needed to answer is not available, respond with "I don't have that information in the current match data."
Be concise and factual. Do not invent statistics or player information.
Focus on match facts, scores, and observable events only.`,
      userMessage: `${matchData}\nQuestion: ${question}`,
    };
  },

  /**
   * Match summary prompt
   */
  summary: (context) => {
    const inningsDetails = (context.innings || [])
      .map(
        (inning, idx) =>
          `Innings ${inning.number}: ${inning.battingTeam} scored ${inning.totalRuns} in ${inning.overs} overs (${inning.wickets} wickets fallen)`
      )
      .join('\n');

    return {
      system: `You are a cricket summarizer. Create a brief, factual summary of the match based on the provided data.
Focus on key moments, final scores, and standout performances. Keep it concise (2-3 sentences).
Respond with ONLY the summary text, nothing else.`,
      userMessage: `Match: ${context.match.title}
Venue: ${context.match.venue}
Teams: ${context.match.teamA} vs ${context.match.teamB}
Status: ${context.match.status}

${inningsDetails}

Create a match summary from the data above.`,
    };
  },

  /**
   * Innings summary prompt
   */
  inningsSummary: (inningNumber, context) => {
    const inning = context.innings.find(i => i.number === inningNumber);
    if (!inning) {
      return null;
    }

    return {
      system: `You are a cricket analyst. Summarize an innings based on the provided data.
Focus on the final score, overs played, and key metrics. Keep it concise (2-3 sentences).
Respond with ONLY the summary text, nothing else.`,
      userMessage: `${inning.battingTeam}'s Innings:
Final Score: ${inning.totalRuns}/${inning.wickets}
Overs Played: ${inning.overs}
Run Rate: ${inning.runRate} RPO

Summarize this innings.`,
    };
  },
};
