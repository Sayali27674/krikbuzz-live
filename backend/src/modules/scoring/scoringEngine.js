/**
 * Cricket Scoring Engine
 * Processes deliveries and calculates innings statistics
 * Implements proper cricket rules for runs, wickets, and overs
 */

export class ScoringEngine {
  /**
   * Process a delivery and return updated innings state
   * @param {Object} delivery - Delivery data
   * @param {Object} currentInnings - Current innings state
   * @returns {Object} Updated innings state
   */
  static processDelivery(delivery, currentInnings) {
    // Validate delivery
    this.validateDelivery(delivery);

    // Start with current state
    const updated = JSON.parse(JSON.stringify(currentInnings));

    // Increment legal balls if applicable
    if (delivery.isLegal) {
      updated.legalBalls += 1;
    }

    // Add runs
    updated.totalRuns += delivery.batterRuns + delivery.extraRuns;

    // Handle wicket
    if (delivery.isWicket) {
      updated.wickets += 1;
    }

    // Calculate overs from legal balls
    updated.overs = this.calculateOvers(updated.legalBalls);
    updated.runRate = this.calculateRunRate(updated.totalRuns, updated.legalBalls);

    return updated;
  }

  /**
   * Validate delivery data
   * @param {Object} delivery - Delivery to validate
   */
  static validateDelivery(delivery) {
    if (!delivery) throw new Error('Delivery required');
    if (typeof delivery.batterRuns !== 'number') throw new Error('batterRuns must be number');
    if (typeof delivery.extraRuns !== 'number') throw new Error('extraRuns must be number');
    if (typeof delivery.isLegal !== 'boolean') throw new Error('isLegal must be boolean');
    if (typeof delivery.isWicket !== 'boolean') throw new Error('isWicket must be boolean');

    // Validate runs
    if (delivery.batterRuns < 0 || delivery.batterRuns > 6) {
      throw new Error('batterRuns must be 0-6');
    }

    // Validate extra type
    const validExtras = ['WIDE', 'NO_BALL', 'BYE', 'LEG_BYE'];
    if (delivery.extraType && !validExtras.includes(delivery.extraType)) {
      throw new Error(`Invalid extraType: ${delivery.extraType}`);
    }

    // Validate wicket type
    const validWickets = ['BOWLED', 'CAUGHT', 'LBW', 'RUN_OUT', 'STUMPED', 'HIT_WICKET'];
    if (delivery.wicketType && !validWickets.includes(delivery.wicketType)) {
      throw new Error(`Invalid wicketType: ${delivery.wicketType}`);
    }

    // Wide and no-ball must not be legal
    if ((delivery.extraType === 'WIDE' || delivery.extraType === 'NO_BALL') && delivery.isLegal) {
      throw new Error('WIDE and NO_BALL deliveries must not be legal');
    }
  }

  /**
   * Calculate overs from legal balls
   * 6 legal balls = 1 over
   * @param {number} legalBalls - Total legal balls
   * @returns {string} Overs in format "1.3" (1 over, 3 balls)
   */
  static calculateOvers(legalBalls) {
    const overs = Math.floor(legalBalls / 6);
    const balls = legalBalls % 6;
    return `${overs}.${balls}`;
  }

  /**
   * Calculate run rate
   * @param {number} totalRuns - Total runs scored
   * @param {number} legalBalls - Total legal balls faced
   * @returns {number} Run rate (runs per over)
   */
  static calculateRunRate(totalRuns, legalBalls) {
    if (legalBalls === 0) return 0;
    const oversPlayed = legalBalls / 6;
    return parseFloat((totalRuns / oversPlayed).toFixed(2));
  }

  /**
   * Check if delivery is valid according to cricket rules
   * @param {Object} delivery - Delivery to validate
   * @returns {boolean} true if valid
   */
  static isValidDelivery(delivery) {
    try {
      this.validateDelivery(delivery);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate delivery commentary
   * @param {Object} delivery - Delivery data
   * @returns {string} Commentary text
   */
  static generateCommentary(delivery) {
    if (delivery.isWicket) {
      return `${delivery.dismissedPlayer} out ${delivery.wicketType.toLowerCase()}! Bowled by ${delivery.bowler}`;
    }

    if (delivery.extraType === 'WIDE') {
      return `Wide! +${delivery.extraRuns} runs`;
    }

    if (delivery.extraType === 'NO_BALL') {
      return `No-ball! +${delivery.extraRuns} runs`;
    }

    if (delivery.batterRuns === 0 && delivery.extraRuns === 0) {
      return `Dot ball`;
    }

    if (delivery.batterRuns === 4) {
      return `Four! Excellent shot to the boundary`;
    }

    if (delivery.batterRuns === 6) {
      return `Six! Over the boundary!`;
    }

    const runText = delivery.extraRuns > 0 ? `${delivery.batterRuns} + ${delivery.extraRuns} extras` : `${delivery.batterRuns}`;
    return `${runText} run${delivery.totalRuns !== 1 ? 's' : ''}`;
  }
}
