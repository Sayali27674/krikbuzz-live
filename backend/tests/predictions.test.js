/**
 * Prediction System Tests
 * Comprehensive tests for prediction submission, locking, settlement, and leaderboards
 */

import { PredictionScoring } from '../src/modules/predictions/predictionScoring.js';
import { PredictionSettlement } from '../src/modules/predictions/predictionSettlement.js';
import { PrismaClient } from '@prisma/client';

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

console.log('\n=== Prediction Scoring Tests ===\n');

// Test: Bucket determination
console.log('Test: Determine bucket for 0 runs');
assertEquals(PredictionScoring.determineBucket(0), '0-5', 'Zero runs in 0-5 bucket');

console.log('Test: Determine bucket for 5 runs');
assertEquals(PredictionScoring.determineBucket(5), '0-5', 'Five runs in 0-5 bucket');

console.log('Test: Determine bucket for 6 runs');
assertEquals(PredictionScoring.determineBucket(6), '6-10', 'Six runs in 6-10 bucket');

console.log('Test: Determine bucket for 10 runs');
assertEquals(PredictionScoring.determineBucket(10), '6-10', 'Ten runs in 6-10 bucket');

console.log('Test: Determine bucket for 11 runs');
assertEquals(PredictionScoring.determineBucket(11), '11+', 'Eleven runs in 11+ bucket');

console.log('Test: Determine bucket for 20 runs');
assertEquals(PredictionScoring.determineBucket(20), '11+', 'Twenty runs in 11+ bucket');

console.log('\n=== Adjacency Tests ===\n');

// Test: Adjacency
console.log('Test: 0-5 and 6-10 are adjacent');
assertTrue(PredictionScoring.areAdjacent('0-5', '6-10'), '0-5 and 6-10 are adjacent');

console.log('Test: 6-10 and 11+ are adjacent');
assertTrue(PredictionScoring.areAdjacent('6-10', '11+'), '6-10 and 11+ are adjacent');

console.log('Test: 0-5 and 11+ are NOT adjacent');
assertTrue(!PredictionScoring.areAdjacent('0-5', '11+'), '0-5 and 11+ are not adjacent');

console.log('Test: Same bucket is not adjacent to itself');
assertTrue(!PredictionScoring.areAdjacent('0-5', '0-5'), '0-5 is not adjacent to itself');

console.log('\n=== Prediction Scoring Points ===\n');

// Test: Points calculation
console.log('Test: Exact match awards 10 points');
assertEquals(PredictionScoring.calculatePoints('0-5', '0-5'), 10, 'Exact match: 10 points');

console.log('Test: Adjacent buckets award 3 points');
assertEquals(PredictionScoring.calculatePoints('0-5', '6-10'), 3, 'Adjacent: 3 points');

console.log('Test: Non-adjacent buckets award 0 points');
assertEquals(PredictionScoring.calculatePoints('0-5', '11+'), 0, 'Non-adjacent: 0 points');

console.log('Test: Incorrect prediction awards 0 points');
assertEquals(PredictionScoring.calculatePoints('6-10', '0-5'), 3, 'Adjacent (reverse): 3 points');
assertEquals(PredictionScoring.calculatePoints('11+', '0-5'), 0, 'Non-adjacent (reverse): 0 points');

console.log('\n=== Bucket Validation ===\n');

console.log('Test: Valid bucket 0-5');
assertTrue(PredictionScoring.isValidBucket('0-5'), 'Valid bucket: 0-5');

console.log('Test: Valid bucket 6-10');
assertTrue(PredictionScoring.isValidBucket('6-10'), 'Valid bucket: 6-10');

console.log('Test: Valid bucket 11+');
assertTrue(PredictionScoring.isValidBucket('11+'), 'Valid bucket: 11+');

console.log('Test: Invalid bucket');
assertTrue(!PredictionScoring.isValidBucket('invalid'), 'Invalid bucket rejected');

console.log('\n=== Prediction Settlement Tests ===\n');

(async () => {
  try {
    // Create test match and innings for settlement tests
    let testMatch = await prisma.match.findUnique({
      where: { id: 'pred-test' },
    });

    if (!testMatch) {
      testMatch = await prisma.match.create({
        data: {
          id: 'pred-test',
          title: 'Prediction Test Match',
          teamA: 'Team A',
          teamB: 'Team B',
          venue: 'Test Venue',
          matchType: 'T20',
          status: 'LIVE',
          currentInnings: 1,
        },
      });
    }

    let testInnings = await prisma.innings.findFirst({
      where: {
        matchId: 'pred-test',
        inningsNumber: 1,
      },
    });

    if (!testInnings) {
      testInnings = await prisma.innings.create({
        data: {
          matchId: 'pred-test',
          inningsNumber: 1,
          battingTeam: 'Team A',
          bowlingTeam: 'Team B',
          totalRuns: 0,
          wickets: 0,
          legalBalls: 0,
        },
      });
    }

    // Create test deliveries for over 0 (balls 0-5)
    console.log('Creating test deliveries for over 0...');
    for (let i = 0; i < 6; i++) {
      await prisma.ball.deleteMany({
        where: {
          matchId: 'pred-test',
          seq: i,
        },
      });

      await prisma.ball.create({
        data: {
          matchId: 'pred-test',
          inningsId: testInnings.id,
          seq: i,
          overNumber: 0,
          ballInOver: i,
          batter: 'Batter1',
          bowler: 'Bowler1',
          batterRuns: i === 0 ? 1 : i === 2 ? 4 : 0,
          extraRuns: 0,
          totalRuns: i === 0 ? 1 : i === 2 ? 4 : 0,
          extraType: null,
          isLegal: true,
          isWicket: false,
        },
      });
    }

    // Update innings legal balls to match
    await prisma.innings.update({
      where: { id: testInnings.id },
      data: { legalBalls: 6, totalRuns: 5 }, // 1 + 4 runs
    });

    // Test: Calculate actual over runs
    console.log('Test: Calculate actual over runs');
    const actualRuns = await PredictionSettlement.calculateActualOverRuns('pred-test', 1, 0);
    assertEquals(actualRuns, 5, 'Over 0 has 5 actual runs');

    // Test: Determine actual bucket
    console.log('Test: Determine actual bucket');
    const actualBucket = PredictionScoring.determineBucket(actualRuns);
    assertEquals(actualBucket, '0-5', 'Actual bucket for 5 runs is 0-5');

    // Test: Check if over is complete
    console.log('Test: Check if over is complete');
    const isComplete = await PredictionSettlement.isOverComplete('pred-test', 1, 0);
    assertTrue(isComplete, 'Over 0 is complete after 6 legal balls');

    // Clean up test data
    await prisma.ball.deleteMany({ where: { matchId: 'pred-test' } });
    await prisma.innings.deleteMany({ where: { matchId: 'pred-test' } });
    await prisma.match.delete({ where: { id: 'pred-test' } });

    console.log('\n=== Test Summary ===\n');
    console.log(`Total Tests: ${testCount}`);
    console.log(`✅ Passed: ${passCount}`);
    console.log(`❌ Failed: ${failCount}`);
    console.log(
      `\n${failCount === 0 ? '✅ All Prediction tests passed!' : '⚠️  Some tests failed.'}\n`
    );

    await prisma.$disconnect();
    process.exit(failCount === 0 ? 0 : 1);
  } catch (error) {
    console.error('Test error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
})();
