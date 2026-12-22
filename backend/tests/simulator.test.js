/**
 * Simulator Engine Tests
 * Tests for realistic delivery generation
 */

import { SimulatorEngine } from '../src/modules/simulator/simulatorEngine.js';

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

console.log('🧪 Running Simulator Engine Tests\n');

// Test 1: Deterministic random with seed
console.log('Test 1: Deterministic random with seed...');
{
  const engine1 = new SimulatorEngine(42);
  const engine2 = new SimulatorEngine(42);

  for (let i = 0; i < 10; i++) {
    const r1 = engine1.random();
    const r2 = engine2.random();
    assertEquals(r1, r2, `Random sequences should match at position ${i}`);
  }
  console.log('✓ Passed\n');
}

// Test 2: Random integers in range
console.log('Test 2: Random integers in range...');
{
  const engine = new SimulatorEngine(123);

  for (let i = 0; i < 100; i++) {
    const num = engine.randomInt(1, 10);
    assert(num >= 1 && num <= 10, `Random int should be between 1 and 10, got ${num}`);
  }
  console.log('✓ Passed\n');
}

// Test 3: Generate normal delivery
console.log('Test 3: Generate normal delivery...');
{
  const engine = new SimulatorEngine(42);

  const delivery = engine.generateNormalDelivery('Batter', 'Bowler');

  assert(delivery.batter === 'Batter', 'Should set batter name');
  assert(delivery.bowler === 'Bowler', 'Should set bowler name');
  assert([0, 1, 2, 4, 6].includes(delivery.batterRuns), 'Batter runs should be realistic');
  assertEquals(delivery.extraRuns, 0, 'Should have no extra runs');
  assertEquals(delivery.isLegal, true, 'Should be legal');
  assertEquals(delivery.isWicket, false, 'Should not be a wicket');
  console.log('✓ Passed\n');
}

// Test 4: Generate extra delivery
console.log('Test 4: Generate extra delivery...');
{
  const engine = new SimulatorEngine(42);

  for (let i = 0; i < 10; i++) {
    const delivery = engine.generateExtraDelivery('Batter', 'Bowler');

    assert(['WIDE', 'NO_BALL', 'BYE', 'LEG_BYE'].includes(delivery.extraType), 'Should be valid extra');
    
    if (delivery.extraType === 'WIDE' || delivery.extraType === 'NO_BALL') {
      assertEquals(delivery.isLegal, false, 'Wide and no-ball must be illegal');
    } else {
      assertEquals(delivery.isLegal, true, 'Bye and leg-bye must be legal');
    }
  }
  console.log('✓ Passed\n');
}

// Test 5: Generate wicket delivery
console.log('Test 5: Generate wicket delivery...');
{
  const engine = new SimulatorEngine(42);

  const delivery = engine.generateWicketDelivery('Batter', 'Bowler', 2);

  assert(['BOWLED', 'CAUGHT', 'LBW', 'RUN_OUT', 'STUMPED', 'HIT_WICKET'].includes(delivery.wicketType), 'Should be valid wicket type');
  assertEquals(delivery.isWicket, true, 'Should mark as wicket');
  assertEquals(delivery.dismissedPlayer, 'Batter', 'Should set dismissed player');
  console.log('✓ Passed\n');
}

// Test 6: Batter name rotation
console.log('Test 6: Batter name rotation...');
{
  const engine = new SimulatorEngine(42);

  const batter0 = engine.getBatterName(0, 'India');
  const batter1 = engine.getBatterName(1, 'India');
  const batter9 = engine.getBatterName(9, 'India');

  assert(batter0 !== batter1, 'Different batters should have different names');
  assert(batter9.includes('Bowler'), 'Last batter should be a bowler');
  console.log('✓ Passed\n');
}

// Test 7: Bowler name rotation
console.log('Test 7: Bowler name rotation...');
{
  const engine = new SimulatorEngine(42);

  const bowler0 = engine.getBowlerName(0, 'Australia');
  const bowler1 = engine.getBowlerName(1, 'Australia');

  assert(bowler0 !== bowler1, 'Different bowlers should have different names');
  assert(bowler0.includes('Australia'), 'Bowler name should include team');
  console.log('✓ Passed\n');
}

// Test 8: Generate full delivery with context
console.log('Test 8: Generate full delivery with context...');
{
  const engine = new SimulatorEngine(42);

  const context = {
    inningsNumber: 1,
    legalBalls: 20,
    wickets: 2,
    teamA: 'India',
    teamB: 'Australia',
    currentInnings: 1,
  };

  const delivery = engine.generateDelivery(context);

  assert(delivery.batter, 'Should have batter');
  assert(delivery.bowler, 'Should have bowler');
  assert(typeof delivery.batterRuns === 'number', 'Should have batterRuns');
  assert(typeof delivery.extraRuns === 'number', 'Should have extraRuns');
  assert(typeof delivery.isLegal === 'boolean', 'Should have isLegal');
  assert(typeof delivery.isWicket === 'boolean', 'Should have isWicket');
  console.log('✓ Passed\n');
}

// Test 9: Distribution of delivery types
console.log('Test 9: Distribution of delivery types...');
{
  const engine = new SimulatorEngine(42);

  const context = {
    inningsNumber: 1,
    legalBalls: 20,
    wickets: 2,
    teamA: 'India',
    teamB: 'Australia',
    currentInnings: 1,
  };

  const counts = { normal: 0, extra: 0, wicket: 0 };

  for (let i = 0; i < 100; i++) {
    const delivery = engine.generateDelivery(context);

    if (delivery.isWicket) {
      counts.wicket++;
    } else if (delivery.extraType) {
      counts.extra++;
    } else {
      counts.normal++;
    }
  }

  // Should have roughly 70% normal, 15% extra, 15% wicket
  const totalNormal = counts.normal + counts.extra + counts.wicket;
  const normalPct = (counts.normal / totalNormal) * 100;
  const extraPct = (counts.extra / totalNormal) * 100;
  const wicketPct = (counts.wicket / totalNormal) * 100;

  assert(normalPct > 50, `Should have majority normal deliveries, got ${normalPct}%`);
  assert(extraPct > 5, `Should have some extras, got ${extraPct}%`);
  assert(wicketPct > 5, `Should have some wickets, got ${wicketPct}%`);

  console.log(`  Normal: ${normalPct.toFixed(1)}%, Extra: ${extraPct.toFixed(1)}%, Wicket: ${wicketPct.toFixed(1)}%`);
  console.log('✓ Passed\n');
}

// Test 10: Run rate calculation with high wickets
console.log('Test 10: Run rate calculation with high wickets...');
{
  const engine = new SimulatorEngine(42);

  // Even at high wickets, delivery should be valid
  const context = {
    inningsNumber: 1,
    legalBalls: 50,
    wickets: 8,
    teamA: 'India',
    teamB: 'Australia',
    currentInnings: 1,
  };

  const delivery = engine.generateDelivery(context);
  assert(delivery.bowler, 'Should generate delivery even with many wickets');
  console.log('✓ Passed\n');
}

console.log('✅ All Simulator Engine Tests Passed!\n');
