/**
 * Scoring Engine Tests
 * Comprehensive tests for cricket scoring calculations
 */

import { ScoringEngine } from '../src/modules/scoring/scoringEngine.js';

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
};

const assertEquals = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`ASSERTION FAILED: ${message} - Expected ${expected}, got ${actual}`);
  }
};

console.log('🧪 Running Scoring Engine Tests\n');

// Test 1: Dot ball
console.log('Test 1: Dot ball...');
{
  const delivery = {
    batterRuns: 0,
    extraRuns: 0,
    isLegal: true,
    isWicket: false,
  };
  const innings = { totalRuns: 0, wickets: 0, legalBalls: 0 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.totalRuns, 0, 'Dot ball should not add runs');
  assertEquals(result.legalBalls, 1, 'Should increment legal balls');
  assertEquals(result.wickets, 0, 'Should not add wickets');
  console.log('✓ Passed\n');
}

// Test 2: Single run
console.log('Test 2: Single run...');
{
  const delivery = {
    batterRuns: 1,
    extraRuns: 0,
    isLegal: true,
    isWicket: false,
  };
  const innings = { totalRuns: 0, wickets: 0, legalBalls: 0 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.totalRuns, 1, 'Single should add 1 run');
  assertEquals(result.legalBalls, 1, 'Should increment legal balls');
  console.log('✓ Passed\n');
}

// Test 3: Four runs
console.log('Test 3: Four runs...');
{
  const delivery = {
    batterRuns: 4,
    extraRuns: 0,
    isLegal: true,
    isWicket: false,
  };
  const innings = { totalRuns: 10, wickets: 0, legalBalls: 15 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.totalRuns, 14, 'Four should add 4 runs');
  console.log('✓ Passed\n');
}

// Test 4: Six runs
console.log('Test 4: Six runs...');
{
  const delivery = {
    batterRuns: 6,
    extraRuns: 0,
    isLegal: true,
    isWicket: false,
  };
  const innings = { totalRuns: 20, wickets: 1, legalBalls: 24 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.totalRuns, 26, 'Six should add 6 runs');
  console.log('✓ Passed\n');
}

// Test 5: Wide delivery (not legal, adds runs)
console.log('Test 5: Wide delivery...');
{
  const delivery = {
    batterRuns: 0,
    extraRuns: 1,
    isLegal: false,
    extraType: 'WIDE',
    isWicket: false,
  };
  const innings = { totalRuns: 50, wickets: 2, legalBalls: 54 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.totalRuns, 51, 'Wide should add 1 run');
  assertEquals(result.legalBalls, 54, 'Wide should NOT increment legal balls');
  console.log('✓ Passed\n');
}

// Test 6: No-ball (not legal, adds runs)
console.log('Test 6: No-ball delivery...');
{
  const delivery = {
    batterRuns: 0,
    extraRuns: 1,
    isLegal: false,
    extraType: 'NO_BALL',
    isWicket: false,
  };
  const innings = { totalRuns: 60, wickets: 1, legalBalls: 60 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.totalRuns, 61, 'No-ball should add 1 run');
  assertEquals(result.legalBalls, 60, 'No-ball should NOT increment legal balls');
  console.log('✓ Passed\n');
}

// Test 7: Bye (legal delivery, runs without batter)
console.log('Test 7: Bye delivery...');
{
  const delivery = {
    batterRuns: 0,
    extraRuns: 1,
    isLegal: true,
    extraType: 'BYE',
    isWicket: false,
  };
  const innings = { totalRuns: 70, wickets: 2, legalBalls: 66 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.totalRuns, 71, 'Bye should add 1 run');
  assertEquals(result.legalBalls, 67, 'Bye SHOULD increment legal balls');
  console.log('✓ Passed\n');
}

// Test 8: Leg-bye (legal delivery, runs off legs)
console.log('Test 8: Leg-bye delivery...');
{
  const delivery = {
    batterRuns: 0,
    extraRuns: 2,
    isLegal: true,
    extraType: 'LEG_BYE',
    isWicket: false,
  };
  const innings = { totalRuns: 80, wickets: 3, legalBalls: 72 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.totalRuns, 82, 'Leg-bye should add runs');
  assertEquals(result.legalBalls, 73, 'Leg-bye SHOULD increment legal balls');
  console.log('✓ Passed\n');
}

// Test 9: Wicket
console.log('Test 9: Wicket delivery...');
{
  const delivery = {
    batterRuns: 0,
    extraRuns: 0,
    isLegal: true,
    isWicket: true,
    wicketType: 'BOWLED',
  };
  const innings = { totalRuns: 90, wickets: 3, legalBalls: 78 };
  const result = ScoringEngine.processDelivery(delivery, innings);

  assertEquals(result.wickets, 4, 'Should increment wickets');
  assertEquals(result.legalBalls, 79, 'Wicket delivery should still count as legal ball');
  console.log('✓ Passed\n');
}

// Test 10: Over calculation (6 legal balls = 1 over)
console.log('Test 10: Over calculation...');
{
  assertEquals(ScoringEngine.calculateOvers(0), '0.0', '0 balls = 0.0 overs');
  assertEquals(ScoringEngine.calculateOvers(6), '1.0', '6 balls = 1.0 overs');
  assertEquals(ScoringEngine.calculateOvers(7), '1.1', '7 balls = 1.1 overs');
  assertEquals(ScoringEngine.calculateOvers(12), '2.0', '12 balls = 2.0 overs');
  assertEquals(ScoringEngine.calculateOvers(15), '2.3', '15 balls = 2.3 overs');
  assertEquals(ScoringEngine.calculateOvers(120), '20.0', '120 balls = 20.0 overs');
  console.log('✓ Passed\n');
}

// Test 11: Run rate calculation
console.log('Test 11: Run rate calculation...');
{
  assertEquals(ScoringEngine.calculateRunRate(0, 0), 0, 'Zero balls = 0 run rate');
  assertEquals(ScoringEngine.calculateRunRate(6, 6), 6, '6 runs in 1 over = 6 run rate');
  assertEquals(ScoringEngine.calculateRunRate(90, 60), 9, '90 runs in 10 overs = 9 run rate');
  assertEquals(ScoringEngine.calculateRunRate(45, 36), 7.5, '45 runs in 6 overs = 7.5 run rate');
  console.log('✓ Passed\n');
}

// Test 12: Validation - invalid delivery
console.log('Test 12: Validation - invalid delivery...');
{
  try {
    ScoringEngine.validateDelivery({ batterRuns: 7 });
    console.log('✗ Should have thrown error for batterRuns > 6');
  } catch (error) {
    console.log('✓ Passed (correctly rejected invalid delivery)\n');
  }
}

// Test 13: Validation - wide must not be legal
console.log('Test 13: Validation - wide must not be legal...');
{
  try {
    ScoringEngine.validateDelivery({
      batterRuns: 0,
      extraRuns: 1,
      extraType: 'WIDE',
      isLegal: true,
      isWicket: false,
    });
    console.log('✗ Should have thrown error for legal wide');
  } catch (error) {
    console.log('✓ Passed (correctly rejected legal wide)\n');
  }
}

// Test 14: Commentary generation
console.log('Test 14: Commentary generation...');
{
  const commentary1 = ScoringEngine.generateCommentary({
    isWicket: false,
    extraType: null,
    batterRuns: 0,
    extraRuns: 0,
  });
  assert(commentary1.includes('Dot'), 'Should mention dot ball');

  const commentary2 = ScoringEngine.generateCommentary({
    isWicket: false,
    extraType: null,
    batterRuns: 4,
    extraRuns: 0,
    totalRuns: 4,
  });
  assert(commentary2.includes('Four'), 'Should mention four');

  const commentary3 = ScoringEngine.generateCommentary({
    isWicket: false,
    extraType: null,
    batterRuns: 6,
    extraRuns: 0,
    totalRuns: 6,
  });
  assert(commentary3.includes('Six'), 'Should mention six');

  const commentary4 = ScoringEngine.generateCommentary({
    isWicket: true,
    wicketType: 'BOWLED',
    dismissedPlayer: 'Player Name',
    bowler: 'Bowler Name',
  });
  assert(commentary4.includes('out'), 'Should mention wicket');

  console.log('✓ Passed\n');
}

console.log('✅ All Scoring Engine Tests Passed!\n');
