/**
 * Cricket Match Simulator Engine
 * Generates realistic deliveries and updates match state
 */

export class SimulatorEngine {
  constructor(seed = 42) {
    this.seed = seed;
    this.state = seed;
  }

  /**
   * Seeded random number generator for reproducibility
   * Returns value between 0 and 1
   */
  random() {
    this.state = (this.state * 9301 + 49297) % 233280;
    return this.state / 233280;
  }

  /**
   * Get random integer between min and max (inclusive)
   */
  randomInt(min, max) {
    return Math.floor(this.random() * (max - min + 1)) + min;
  }

  /**
   * Generate a realistic delivery
   * @param {Object} context - Match context (innings, overs played, etc.)
   * @returns {Object} Delivery object
   */
  generateDelivery(context) {
    const { inningsNumber, legalBalls, wickets, teamA, teamB, currentInnings } = context;

    // Determine batting and bowling teams
    const battingTeam = currentInnings === 1 ? teamA : teamB;
    const bowlingTeam = currentInnings === 1 ? teamB : teamA;

    // Get current batter and bowler (simple rotation)
    const batter = this.getBatterName(wickets, battingTeam);
    const bowler = this.getBowlerName(Math.floor(legalBalls / 6) % 5, bowlingTeam);

    // Decide delivery type
    const deliveryType = this.random();

    let delivery;

    // 70% normal deliveries
    if (deliveryType < 0.70) {
      delivery = this.generateNormalDelivery(batter, bowler);
    }
    // 15% extras
    else if (deliveryType < 0.85) {
      delivery = this.generateExtraDelivery(batter, bowler);
    }
    // 15% wickets
    else {
      delivery = this.generateWicketDelivery(batter, bowler, wickets);
    }

    return delivery;
  }

  /**
   * Generate a normal delivery (dot, run, boundary)
   */
  generateNormalDelivery(batter, bowler) {
    const runType = this.randomInt(1, 100);

    let batterRuns = 0;
    let extraRuns = 0;

    if (runType <= 40) {
      // 40% dot balls
      batterRuns = 0;
    } else if (runType <= 65) {
      // 25% singles
      batterRuns = 1;
    } else if (runType <= 80) {
      // 15% doubles
      batterRuns = 2;
    } else if (runType <= 90) {
      // 10% fours
      batterRuns = 4;
    } else {
      // 10% sixes
      batterRuns = 6;
    }

    return {
      batter,
      bowler,
      batterRuns,
      extraRuns,
      isLegal: true,
      isWicket: false,
      extraType: null,
      wicketType: null,
      dismissedPlayer: null,
      commentary: null,
    };
  }

  /**
   * Generate an extra delivery (wide, no-ball, bye, leg-bye)
   */
  generateExtraDelivery(batter, bowler) {
    const extraType = this.randomInt(1, 4);
    let type, runs, isLegal;

    switch (extraType) {
      case 1: // Wide
        type = 'WIDE';
        runs = this.randomInt(1, 2);
        isLegal = false;
        break;
      case 2: // No-ball
        type = 'NO_BALL';
        runs = this.randomInt(1, 2);
        isLegal = false;
        break;
      case 3: // Bye
        type = 'BYE';
        runs = this.randomInt(1, 2);
        isLegal = true;
        break;
      case 4: // Leg-bye
        type = 'LEG_BYE';
        runs = this.randomInt(1, 2);
        isLegal = true;
        break;
    }

    return {
      batter,
      bowler,
      batterRuns: 0,
      extraRuns: runs,
      isLegal,
      isWicket: false,
      extraType: type,
      wicketType: null,
      dismissedPlayer: null,
      commentary: null,
    };
  }

  /**
   * Generate a wicket delivery
   */
  generateWicketDelivery(batter, bowler, currentWickets) {
    if (currentWickets >= 10) {
      // If 10 wickets fallen, make it a normal delivery
      return this.generateNormalDelivery(batter, bowler);
    }

    const wicketType = this.randomInt(1, 6);
    let type;

    switch (wicketType) {
      case 1:
        type = 'BOWLED';
        break;
      case 2:
        type = 'CAUGHT';
        break;
      case 3:
        type = 'LBW';
        break;
      case 4:
        type = 'RUN_OUT';
        break;
      case 5:
        type = 'STUMPED';
        break;
      case 6:
        type = 'HIT_WICKET';
        break;
    }

    return {
      batter,
      bowler,
      batterRuns: 0,
      extraRuns: 0,
      isLegal: wicketType !== 4, // Run-outs can happen on illegal deliveries
      isWicket: true,
      extraType: null,
      wicketType: type,
      dismissedPlayer: batter,
      commentary: null,
    };
  }

  /**
   * Get a batter name based on wickets fallen
   */
  getBatterName(wickets, team) {
    const batters = [
      `${team} Opener 1`,
      `${team} Opener 2`,
      `${team} Middle Order 1`,
      `${team} Middle Order 2`,
      `${team} Middle Order 3`,
      `${team} Lower Middle 1`,
      `${team} Lower Middle 2`,
      `${team} Bowler 1`,
      `${team} Bowler 2`,
      `${team} Bowler 3`,
    ];

    return batters[Math.min(wickets, 9)];
  }

  /**
   * Get a bowler name based on over number
   */
  getBowlerName(overIndex, team) {
    const bowlers = [
      `${team} Pacer 1`,
      `${team} Pacer 2`,
      `${team} Spinner 1`,
      `${team} Spinner 2`,
      `${team} All-rounder`,
    ];

    return bowlers[overIndex % bowlers.length];
  }
}

export default SimulatorEngine;
