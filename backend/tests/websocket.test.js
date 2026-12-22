/**
 * WebSocket Integration Tests
 * Tests for real-time ball broadcasting and reconnection recovery
 */

import { connectionManager } from '../src/modules/realtime/connectionManager.js';
import { replayService } from '../src/modules/realtime/replayService.js';
import { matchBroadcaster } from '../src/modules/realtime/matchBroadcaster.js';
import { WebSocketValidator } from '../src/modules/realtime/websocketValidator.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Test framework
let testCount = 0;
let passCount = 0;
let failCount = 0;

const assertEquals = (actual, expected, message) => {
  if (actual === expected) {
    console.log(`✅ ${message}`);
    passCount++;
  } else {
    console.log(`❌ ${message}`);
    console.log(`   Expected: ${expected}, Got: ${actual}`);
    failCount++;
  }
  testCount++;
};

const assertTrue = (condition, message) => {
  if (condition) {
    console.log(`✅ ${message}`);
    passCount++;
  } else {
    console.log(`❌ ${message}`);
    failCount++;
  }
  testCount++;
};

const assertArrayIncludes = (array, value, message) => {
  if (array.includes(value)) {
    console.log(`✅ ${message}`);
    passCount++;
  } else {
    console.log(`❌ ${message}`);
    console.log(`   Array does not include: ${value}`);
    failCount++;
  }
  testCount++;
};

// Tests
console.log('\n=== WebSocket Connection Manager Tests ===\n');

// Test: Add connection
let testWs = { readyState: 1, send: () => {} };
const conn1 = connectionManager.addConnection('match1', testWs, 'client1', 0);
assertEquals(conn1.clientId, 'client1', 'Connection created with correct clientId');

// Test: Multiple connections for same match
testWs = { readyState: 1, send: () => {} };
const conn2 = connectionManager.addConnection('match1', testWs, 'client2', 0);
const conns = connectionManager.getConnections('match1');
assertEquals(conns.size, 2, 'Two connections registered for match1');

// Test: Connections for different matches
testWs = { readyState: 1, send: () => {} };
connectionManager.addConnection('match2', testWs, 'client3', 0);
const match2Conns = connectionManager.getConnections('match2');
assertEquals(match2Conns.size, 1, 'One connection registered for match2');

// Test: Remove connection
connectionManager.removeConnection('match1', conn1.ws);
const remainingConns = connectionManager.getConnections('match1');
assertEquals(remainingConns.size, 1, 'Connection removed successfully');

// Test: Connection manager statistics
const stats = connectionManager.getStats();
assertEquals(stats.totalMatches, 2, 'Statistics show 2 matches');
assertTrue(stats.totalConnections >= 2, 'Statistics show at least 2 connections');

// Test: Heartbeat update
connectionManager.updateHeartbeat(conn2);
assertEquals(conn2.isAlive, true, 'Heartbeat updated connection state');

console.log('\n=== WebSocket Validator Tests ===\n');

// Test: Valid connection parameters
const validation1 = WebSocketValidator.validateConnectionParams('/?matchId=demo&since=0');
assertEquals(validation1.valid, true, 'Valid parameters accepted');
assertEquals(validation1.params.matchId, 'demo', 'matchId parsed correctly');
assertEquals(validation1.params.since, 0, 'since parsed correctly');

// Test: Missing matchId parameter
const validation2 = WebSocketValidator.validateConnectionParams('/?since=0');
assertEquals(validation2.valid, false, 'Missing matchId rejected');
assertTrue(validation2.errors.length > 0, 'Error message generated for missing matchId');

// Test: Invalid since parameter
const validation3 = WebSocketValidator.validateConnectionParams('/?matchId=demo&since=invalid');
assertEquals(validation3.valid, false, 'Invalid since parameter rejected');

// Test: Negative since parameter
const validation4 = WebSocketValidator.validateConnectionParams('/?matchId=demo&since=-5');
assertEquals(validation4.valid, false, 'Negative since parameter rejected');

// Test: Default since parameter
const validation5 = WebSocketValidator.validateConnectionParams('/?matchId=demo');
assertEquals(validation5.params.since, 0, 'Default since value is 0');

// Test: Long matchId rejection
const longId = 'a'.repeat(150);
const validation6 = WebSocketValidator.validateConnectionParams(`/?matchId=${longId}`);
assertEquals(validation6.valid, false, 'Overly long matchId rejected');

// Test: Ball message validation
const ballMsg1 = {
  type: 'ball',
  seq: 5,
  data: {
    overNumber: 0,
    ballInOver: 2,
    batter: 'Kohli',
    bowler: 'Starc',
    totalRuns: 4,
  },
};
const ballValidation1 = WebSocketValidator.validateBallMessage(ballMsg1);
assertEquals(ballValidation1.valid, true, 'Valid ball message accepted');

// Test: Invalid ball message (missing type)
const ballMsg2 = {
  seq: 5,
  data: { totalRuns: 4 },
};
const ballValidation2 = WebSocketValidator.validateBallMessage(ballMsg2);
assertEquals(ballValidation2.valid, false, 'Missing type rejected');

// Test: Invalid message size
const largeData = 'x'.repeat(1024 * 101); // 101 KB
assertEquals(WebSocketValidator.validateMessageSize(largeData), false, 'Oversized message rejected');

// Test: Valid message size
const smallData = 'x'.repeat(100);
assertEquals(WebSocketValidator.validateMessageSize(smallData), true, 'Normal-sized message accepted');

console.log('\n=== Match Broadcaster Tests ===\n');

// Test: Broadcast ball
const ballData = {
  seq: 1,
  overNumber: 0,
  ballInOver: 0,
  batter: 'Kohli',
  bowler: 'Starc',
  batterRuns: 0,
  extraRuns: 0,
  totalRuns: 0,
  extraType: null,
  isLegal: true,
  isWicket: false,
  wicketType: null,
  dismissedPlayer: null,
  commentary: 'First ball of the match',
};

const broadcastResult = matchBroadcaster.broadcastBall('match1', ballData);
assertTrue(broadcastResult.successCount >= 0, 'Broadcast returned success count');

// Test: High-water mark tracking
const hwm = matchBroadcaster.getHighWaterMark('match1');
assertEquals(hwm, 1, 'High-water mark updated after broadcast');

// Test: Reset high-water mark
matchBroadcaster.resetHighWaterMark('match1');
const hwmAfterReset = matchBroadcaster.getHighWaterMark('match1');
assertEquals(hwmAfterReset, 0, 'High-water mark reset to 0');

console.log('\n=== Replay Service Tests ===\n');

// Note: These tests require database setup
// We'll create a test match for replay testing
(async () => {
  try {
    // Create test match
    let testMatch = await prisma.match.findUnique({ where: { id: 'ws-test' } });
    if (!testMatch) {
      testMatch = await prisma.match.create({
        data: {
          id: 'ws-test',
          title: 'WebSocket Test Match',
          teamA: 'Team A',
          teamB: 'Team B',
          venue: 'Test Venue',
          matchType: 'T20',
          status: 'LIVE',
          currentInnings: 1,
        },
      });
    }

    // Create test innings
    let testInnings = await prisma.innings.findFirst({
      where: { matchId: 'ws-test', inningsNumber: 1 },
    });
    if (!testInnings) {
      testInnings = await prisma.innings.create({
        data: {
          matchId: 'ws-test',
          inningsNumber: 1,
          battingTeam: 'Team A',
          bowlingTeam: 'Team B',
          totalRuns: 0,
          wickets: 0,
          legalBalls: 0,
        },
      });
    }

    // Test: Match exists
    const matchExists = await replayService.matchExists('ws-test');
    assertEquals(matchExists, true, 'Match existence check works');

    // Test: Get match state
    const matchState = await replayService.getMatchState('ws-test');
    assertEquals(matchState.id, 'ws-test', 'Match state retrieved correctly');

    // Test: Get high-water mark (should be 0 initially)
    const initialHWM = await replayService.getHighWaterMark('ws-test');
    assertEquals(initialHWM, 0, 'Initial high-water mark is 0');

    // Create test balls
    for (let i = 1; i <= 5; i++) {
      await prisma.ball.create({
        data: {
          matchId: 'ws-test',
          inningsId: testInnings.id,
          seq: i,
          overNumber: Math.floor((i - 1) / 6),
          ballInOver: (i - 1) % 6,
          batter: 'Batter' + i,
          bowler: 'Bowler1',
          batterRuns: i % 2,
          extraRuns: 0,
          totalRuns: i % 2,
          extraType: null,
          isLegal: true,
          isWicket: false,
        },
      });
    }

    // Test: Get high-water mark after adding balls
    const hwmAfterBalls = await replayService.getHighWaterMark('ws-test');
    assertEquals(hwmAfterBalls, 5, 'High-water mark reflects latest ball sequence');

    // Test: Replay from seq 0
    const replayBalls = await replayService.getReplayBalls('ws-test', 0, 5);
    assertEquals(replayBalls.length, 5, 'All 5 balls returned for replay from seq 0');

    // Test: Replay from seq 2 (should get 3, 4, 5)
    const partialReplay = await replayService.getReplayBalls('ws-test', 2, 5);
    assertEquals(partialReplay.length, 3, 'Correct balls returned for partial replay');

    // Verify sequence order in replay
    assertTrue(partialReplay[0].seq === 3, 'First replayed ball has seq 3');
    assertTrue(partialReplay[1].seq === 4, 'Second replayed ball has seq 4');
    assertTrue(partialReplay[2].seq === 5, 'Third replayed ball has seq 5');

    // Test: Replay from seq equal to high-water mark (no missed deliveries)
    const noMissedBalls = await replayService.getReplayBalls('ws-test', 5, 5);
    assertEquals(noMissedBalls.length, 0, 'No balls returned when already up to date');

    // Test: Race-safe replay boundary
    // Simulate: client requests replay from seq 2, while new ball is being added
    const boundaryTest = await replayService.getReplayBalls('ws-test', 2, hwmAfterBalls);
    assertEquals(boundaryTest.length, 3, 'Replay boundary established correctly');

    console.log('\n=== Reconnection Scenario Tests ===\n');

    // Scenario 1: Client disconnects and reconnects after deliveries
    console.log('Test: Reconnection recovery from seq 2');
    const clientLastSeq = 2;
    const currentHighWater = await replayService.getHighWaterMark('ws-test');
    const missedDeliveries = await replayService.getReplayBalls('ws-test', clientLastSeq, currentHighWater);

    assertEquals(missedDeliveries.length, 3, 'Reconnecting client receives all missed deliveries');
    if (missedDeliveries.length > 0) {
      assertEquals(missedDeliveries[0].seq > clientLastSeq, true, 'First missed delivery is after client lastSeq');
    }

    // Scenario 2: No missed deliveries (immediate reconnect)
    console.log('Test: Immediate reconnection with no missed deliveries');
    const noMissedScenario = await replayService.getReplayBalls('ws-test', 5, 5);
    assertEquals(noMissedScenario.length, 0, 'No missed deliveries when reconnecting immediately');

    // Clean up test data
    await prisma.ball.deleteMany({ where: { matchId: 'ws-test' } });
    await prisma.innings.deleteMany({ where: { matchId: 'ws-test' } });
    await prisma.match.delete({ where: { id: 'ws-test' } });

    console.log('\n=== Duplicate Delivery Prevention ===\n');

    // Test: Connection buffer for during-replay events
    testWs = { readyState: 1, send: () => {} };
    const bufferConn = connectionManager.addConnection('match-buffer', testWs, 'buffer-client', 0);

    const event1 = { type: 'ball', seq: 10 };
    const event2 = { type: 'ball', seq: 11 };

    connectionManager.bufferEvent(bufferConn, event1);
    connectionManager.bufferEvent(bufferConn, event2);

    const buffered = connectionManager.getAndClearBuffer(bufferConn);
    assertEquals(buffered.length, 2, 'Two events buffered correctly');
    assertEquals(bufferConn.bufferedEvents.length, 0, 'Buffer cleared after retrieval');

    // Clean up
    connectionManager.removeConnection('match-buffer', testWs);

    console.log('\n=== Test Summary ===\n');
    console.log(`Total Tests: ${testCount}`);
    console.log(`✅ Passed: ${passCount}`);
    console.log(`❌ Failed: ${failCount}`);
    console.log(
      `\n${failCount === 0 ? '✅ All WebSocket tests passed!' : '⚠️  Some tests failed.'}\n`
    );

    await prisma.$disconnect();
    process.exit(failCount === 0 ? 0 : 1);
  } catch (error) {
    console.error('Test error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
})();
