/**
 * Dashboard Fixes Test Suite
 * Tests for overs formatting, run rate calculation, prediction locking, and wide/no-ball handling
 */

import { PrismaClient } from '@prisma/client';
import { ScoringEngine } from '../src/modules/scoring/scoringEngine.js';
import { PredictionService } from '../src/modules/predictions/predictionService.js';

const prisma = new PrismaClient();

// Test framework
let testCount = 0;
let passCount = 0;
let failCount = 0;

const assertEquals = (actual, expected, message) => {
  if (actual !== expected) {
    console.log(`❌ ${message}`);
    console.log(`   Expected: ${expected}, Got: ${actual}`);
    failCount++;
  } else {
    console.log(`✅ ${message}`);
    passCount++;
  }
  testCount++;
};

const assertTrue = (condition, message) => {
  if (!condition) {
    console.log(`❌ ${message}`);
    failCount++;
  } else {
    console.log(`✅ ${message}`);
    passCount++;
  }
  testCount++;
};

console.log('\n=== DASHBOARD FIXES TEST SUITE ===\n');

// Setup test data
(async () => {
  try {
    console.log('=== OVERS AND RUN RATE FORMATTING ===\n');

    // Test 1: Zero legal deliveries
    console.log('Test: Zero legal deliveries');
    assertEquals(ScoringEngine.calculateOvers(0), '0.0', 'Zero deliveries formatted as "0.0"');
    assertEquals(ScoringEngine.calculateRunRate(0, 0), 0, 'Zero runs and balls returns 0 run rate');

    // Test 2: Partial over
    console.log('\nTest: Partial over (3 legal deliveries)');
    assertEquals(ScoringEngine.calculateOvers(3), '0.3', 'Three deliveries formatted as "0.3"');
    assertEquals(ScoringEngine.calculateRunRate(12, 3), 24, '12 runs in 3 balls is 24 run rate (4 runs per ball)');

    // Test 3: Complete over
    console.log('\nTest: Complete over (6 legal deliveries)');
    assertEquals(ScoringEngine.calculateOvers(6), '1.0', 'Six deliveries formatted as "1.0"');
    assertEquals(ScoringEngine.calculateRunRate(12, 6), 12, '12 runs in 6 balls is 12 run rate');

    // Test 4: Multiple overs
    console.log('\nTest: Multiple overs (14 legal deliveries)');
    assertEquals(ScoringEngine.calculateOvers(14), '2.2', '14 deliveries formatted as "2.2"');
    assertEquals(ScoringEngine.calculateRunRate(28, 14), 12, '28 runs in 14 balls is 12 run rate');

    console.log('\n=== WIDE AND NO-BALL HANDLING ===\n');

    // Test 5: Wide delivery (should be illegal)
    console.log('Test: Wide delivery must not be legal');
    try {
      ScoringEngine.validateDelivery({
        batterRuns: 1,
        extraRuns: 1,
        isLegal: true,  // This is wrong for WIDE
        isWicket: false,
        extraType: 'WIDE',
      });
      console.log('❌ Wide delivery with isLegal=true should throw error');
      failCount++;
    } catch (error) {
      if (error.message.includes('WIDE and NO_BALL deliveries must not be legal')) {
        console.log('✅ Wide delivery correctly rejected when isLegal=true');
        passCount++;
      } else {
        console.log('❌ Wrong error for wide delivery: ' + error.message);
        failCount++;
      }
    }
    testCount++;

    // Test 6: No-ball delivery (should be illegal)
    console.log('\nTest: No-ball delivery must not be legal');
    try {
      ScoringEngine.validateDelivery({
        batterRuns: 1,
        extraRuns: 1,
        isLegal: true,  // This is wrong for NO_BALL
        isWicket: false,
        extraType: 'NO_BALL',
      });
      console.log('❌ No-ball delivery with isLegal=true should throw error');
      failCount++;
    } catch (error) {
      if (error.message.includes('WIDE and NO_BALL deliveries must not be legal')) {
        console.log('✅ No-ball delivery correctly rejected when isLegal=true');
        passCount++;
      } else {
        console.log('❌ Wrong error for no-ball delivery: ' + error.message);
        failCount++;
      }
    }
    testCount++;

    // Test 7: Bye delivery (should be legal)
    console.log('\nTest: Bye delivery must be legal');
    try {
      ScoringEngine.validateDelivery({
        batterRuns: 0,
        extraRuns: 1,
        isLegal: true,
        isWicket: false,
        extraType: 'BYE',
      });
      console.log('✅ Bye delivery with isLegal=true is valid');
      passCount++;
    } catch (error) {
      console.log('❌ Bye delivery should be valid: ' + error.message);
      failCount++;
    }
    testCount++;

    // Test 8: Leg-bye delivery (should be legal)
    console.log('\nTest: Leg-bye delivery must be legal');
    try {
      ScoringEngine.validateDelivery({
        batterRuns: 0,
        extraRuns: 1,
        isLegal: true,
        isWicket: false,
        extraType: 'LEG_BYE',
      });
      console.log('✅ Leg-bye delivery with isLegal=true is valid');
      passCount++;
    } catch (error) {
      console.log('❌ Leg-bye delivery should be valid: ' + error.message);
      failCount++;
    }
    testCount++;

    console.log('\n=== WIDE/NO-BALL AS FIRST DELIVERY ===\n');

    // Create test match and innings
    let testMatch = await prisma.match.findUnique({
      where: { id: 'dashboard-test' },
    });

    if (testMatch) {
      await prisma.ball.deleteMany({
        where: { matchId: 'dashboard-test' },
      });
      await prisma.innings.deleteMany({
        where: { matchId: 'dashboard-test' },
      });
      await prisma.match.delete({
        where: { id: 'dashboard-test' },
      });
    }

    testMatch = await prisma.match.create({
      data: {
        id: 'dashboard-test',
        title: 'Dashboard Test Match',
        teamA: 'Team A',
        teamB: 'Team B',
        venue: 'Test Venue',
        matchType: 'T20',
        status: 'LIVE',
        currentInnings: 1,
      },
    });

    const testInnings = await prisma.innings.create({
      data: {
        matchId: 'dashboard-test',
        inningsNumber: 1,
        battingTeam: 'Team A',
        bowlingTeam: 'Team B',
        totalRuns: 0,
        wickets: 0,
        legalBalls: 0,
      },
    });

    // Test 9: Create test user for predictions
    let testUser = await prisma.user.findUnique({
      where: { email: 'dashboard-test@example.com' },
    });

    if (!testUser) {
      testUser = await prisma.user.create({
        data: {
          email: 'dashboard-test@example.com',
          password: 'hashed',
          name: 'Dashboard Test User',
        },
      });
    }

    // Test 10: Prediction allowed before any delivery
    console.log('Test: Prediction allowed before first delivery');
    try {
      const pred = await PredictionService.submitPrediction(
        testUser.id,
        'dashboard-test',
        1,
        0,
        '0-5'
      );
      assertEquals(pred.overNumber, 0, 'Prediction for over 0 accepted when no deliveries exist');
    } catch (error) {
      console.log(`❌ Failed: ${error.message}`);
      failCount++;
    }
    testCount++;

    // Test 11: Create wide as first delivery of over 0
    console.log('\nTest: Wide as first delivery locks over');
    await prisma.ball.create({
      data: {
        matchId: 'dashboard-test',
        inningsId: testInnings.id,
        seq: 1,
        overNumber: 0,
        ballInOver: 1,
        batter: 'Batter A',
        bowler: 'Bowler B',
        batterRuns: 0,
        extraRuns: 1,
        totalRuns: 1,
        extraType: 'WIDE',
        isLegal: false,
        isWicket: false,
        commentary: 'Wide delivery',
      },
    });

    // Update innings
    await prisma.innings.update({
      where: { id: testInnings.id },
      data: { totalRuns: 1 },
    });

    // Try to submit another prediction for over 0 (should fail)
    console.log('\nTest: Prediction rejected after wide delivery in that over');
    try {
      await PredictionService.submitPrediction(
        testUser.id,
        'dashboard-test',
        1,
        0,
        '6-10'
      );
      console.log('❌ Should have rejected prediction (wide already started the over)');
      failCount++;
    } catch (error) {
      if (error.message.includes('already started')) {
        console.log('✅ Prediction correctly locked after wide delivery');
        passCount++;
      } else {
        console.log(`❌ Wrong error: ${error.message}`);
        failCount++;
      }
    }
    testCount++;

    // Test 12: Prediction allowed for future over
    console.log('\nTest: Prediction allowed for future over');
    try {
      const pred = await PredictionService.submitPrediction(
        testUser.id,
        'dashboard-test',
        1,
        1,
        '0-5'
      );
      assertEquals(pred.overNumber, 1, 'Prediction for future over 1 accepted');
    } catch (error) {
      console.log(`❌ Failed: ${error.message}`);
      failCount++;
    }
    testCount++;

    // Test 13: No-ball as first delivery locks over
    console.log('\nTest: No-ball as first delivery locks over');
    await prisma.ball.create({
      data: {
        matchId: 'dashboard-test',
        inningsId: testInnings.id,
        seq: 2,
        overNumber: 1,
        ballInOver: 1,
        batter: 'Batter A',
        bowler: 'Bowler B',
        batterRuns: 1,
        extraRuns: 1,
        totalRuns: 2,
        extraType: 'NO_BALL',
        isLegal: false,
        isWicket: false,
        commentary: 'No-ball delivery',
      },
    });

    try {
      await PredictionService.submitPrediction(
        testUser.id,
        'dashboard-test',
        1,
        1,
        '6-10'  // Try to submit another prediction for over 1
      );
      console.log('❌ Should have rejected prediction (no-ball already started the over)');
      failCount++;
    } catch (error) {
      if (error.message.includes('already')) {
        console.log('✅ Prediction correctly locked after no-ball delivery');
        passCount++;
      } else {
        console.log(`❌ Wrong error: ${error.message}`);
        failCount++;
      }
    }
    testCount++;

    console.log('\n=== TEST SUMMARY ===\n');
    console.log(`Total Tests: ${testCount}`);
    console.log(`✅ Passed: ${passCount}`);
    console.log(`❌ Failed: ${failCount}`);

    if (failCount === 0) {
      console.log('\n✅ All Dashboard Fixes Tests Passed!');
    } else {
      console.log(`\n❌ ${failCount} test(s) failed`);
    }

    await prisma.$disconnect();
    process.exit(failCount > 0 ? 1 : 0);
  } catch (error) {
    console.error('Test setup error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
})();
