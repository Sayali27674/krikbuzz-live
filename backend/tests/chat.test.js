/**
 * Chat Tests
 * Rate limiting, moderation, persistence, and API endpoints
 */

import { chatService } from '../src/modules/chat/chatService.js';
import { chatRateLimiter } from '../src/modules/chat/chatRateLimiter.js';
import { moderationProvider } from '../src/modules/chat/moderationProvider.js';
import { chatRepository } from '../src/modules/chat/chatRepository.js';
import { validateChatMessage } from '../src/modules/chat/chatValidator.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Test utilities
let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✓ ${message}`);
    testsPassed++;
  } else {
    console.log(`✗ ${message}`);
    testsFailed++;
  }
}

async function runTests() {
  console.log('≡ƒº¬ Running Chat Module Tests\n');

  const testMatchId = 'chat-test-match-' + Date.now();
  const testUserId = 'chat-test-user-' + Date.now();

  try {
    // Clean up any existing service test users from previous test runs
    await prisma.user.deleteMany({
      where: {
        OR: [
          { id: 'service-user-001' },
          { id: 'service-user-002' },
          { id: 'service-user-003' },
          { id: 'rl-test-user' },
        ]
      }
    });
    
    // Test 1: Message Validation
    console.log('=== Message Validation Tests ===');
    let result = validateChatMessage({ text: 'Hello world' });
    assert(result.valid === true, 'Valid message passes validation');
    assert(result.data.text === 'Hello world', 'Message text preserved');

    result = validateChatMessage({ text: '' });
    assert(result.valid === false, 'Empty message rejected');

    result = validateChatMessage({ text: '   ' });
    assert(result.valid === false, 'Whitespace-only message rejected');

    result = validateChatMessage({ text: 'a'.repeat(1000) });
    assert(result.valid === true && result.data.text.length <= 500, 'Long message truncated');

    result = validateChatMessage({ text: '  hello   world  ' });
    assert(result.data.text === 'hello world', 'Whitespace normalized');

    // Test 2: Rate Limiter
    console.log('\n=== Rate Limiter Tests ===');
    chatRateLimiter.resetAll();

    result = chatRateLimiter.checkLimit('rate-test-user');
    assert(result.allowed === true && result.remaining === 4, 'First message allowed (4 remaining)');

    for (let i = 0; i < 4; i++) {
      chatRateLimiter.checkLimit('rate-test-user');
    }
    result = chatRateLimiter.checkLimit('rate-test-user');
    assert(result.allowed === false, 'Message rejected after 5 messages');

    result = chatRateLimiter.checkLimit('different-user');
    assert(result.allowed === true, 'Different user has independent limit');

    // Test 3: Moderation Provider
    console.log('\n=== Moderation Provider Tests ===');
    result = await moderationProvider.checkMessage('This is a great match!');
    assert(result.approved === true, 'Clean message approved');

    result = await moderationProvider.checkMessage('You are stupid');
    assert(result.approved === false, 'Abusive content rejected');

    result = await moderationProvider.checkMessage('CLICK HERE BUY NOW!!!');
    assert(result.approved === false, 'Spam content rejected');

    result = await moderationProvider.checkMessage('Great shot!');
    assert(result.approved === true, 'Positive message approved');

    // Test 4: Chat Repository
    console.log('\n=== Chat Repository Tests ===');
    
    // Clean up any existing test data first
    await prisma.chatMessage.deleteMany({
      where: { matchId: testMatchId },
    });
    await prisma.match.deleteMany({
      where: { id: testMatchId },
    });
    await prisma.user.deleteMany({
      where: { id: testUserId },
    });

    // Create test user
    const testUser = await prisma.user.create({
      data: {
        id: testUserId,
        email: `test-${Date.now()}@example.com`,
        password: 'hashed_password',
        name: 'Test User',
      },
    });

    // Create test match
    const match = await prisma.match.create({
      data: {
        id: testMatchId,
        title: 'Test Match',
        status: 'LIVE',
        teamA: 'Team A',
        teamB: 'Team B',
        venue: 'Test Venue',
      },
    });

    const msg = await chatRepository.createMessage(testMatchId, testUserId, 'Test message');
    assert(msg.id !== undefined, 'Message created with ID');
    assert(msg.text === 'Test message', 'Message text stored correctly');
    assert(msg.status === 'APPROVED', 'Message status is approved');

    // Create multiple messages
    for (let i = 0; i < 4; i++) {
      await chatRepository.createMessage(testMatchId, testUserId, `Message ${i}`);
    }

    result = await chatRepository.getChatHistory(testMatchId, 50);
    assert(result.messages.length === 5, '5 messages retrieved');
    assert(result.hasMore === false, 'No more messages available');

    result = await chatRepository.getChatHistory(testMatchId, 2);
    assert(result.messages.length === 2, 'Limit respected (2 messages)');
    assert(result.hasMore === true, 'Has more flag set');

    // Test 5: Chat Service Full Workflow
    console.log('\n=== Chat Service Tests ===');
    chatRateLimiter.resetAll();

    // Create service test users
    const serviceUser1 = await prisma.user.create({
      data: {
        id: 'service-user-001',
        email: `service-user-001-${Date.now()}@example.com`,
        password: 'hashed_password',
        name: 'Service User 1',
      },
    });

    const serviceUser2 = await prisma.user.create({
      data: {
        id: 'service-user-002',
        email: `service-user-002-${Date.now()}@example.com`,
        password: 'hashed_password',
        name: 'Service User 2',
      },
    });

    const serviceUser3 = await prisma.user.create({
      data: {
        id: 'service-user-003',
        email: `service-user-003-${Date.now()}@example.com`,
        password: 'hashed_password',
        name: 'Service User 3',
      },
    });

    result = await chatService.submitMessage(testMatchId, 'service-user-001', 'Valid message');
    assert(result.success === true, 'Valid message submitted successfully');
    assert(result.message.text === 'Valid message', 'Message persisted correctly');

    result = await chatService.submitMessage(testMatchId, 'service-user-002', '');
    assert(result.success === false && result.error.code === 'INVALID_MESSAGE', 'Empty message rejected');

    result = await chatService.submitMessage('invalid-match', testUserId, 'Test message');
    assert(result.success === false && result.error.code === 'INVALID_MATCH', 'Non-existent match rejected');

    result = await chatService.submitMessage(testMatchId, 'service-user-003', 'You are stupid');
    assert(result.success === false && result.error.code === 'MESSAGE_REJECTED', 'Abusive message rejected');
    assert(result.statusCode === 422, 'Returns 422 status code');

    // Test 6: Rate Limiting in Service
    console.log('\n=== Rate Limit Integration Tests ===');
    chatRateLimiter.resetAll();

    // Create rate limit test user
    const rlTestUser = await prisma.user.create({
      data: {
        id: 'rl-test-user',
        email: `rl-test-user-${Date.now()}@example.com`,
        password: 'hashed_password',
        name: 'RL Test User',
      },
    });

    for (let i = 0; i < 5; i++) {
      result = await chatService.submitMessage(testMatchId, 'rl-test-user', `Message ${i}`);
      assert(result.success === true, `Message ${i} sent successfully`);
    }

    result = await chatService.submitMessage(testMatchId, 'rl-test-user', 'Message 6');
    assert(result.success === false && result.error.code === 'RATE_LIMITED', 'Rate limit enforced');
    assert(result.statusCode === 429, 'Returns 429 status code');

    // Test 7: Message Persistence
    console.log('\n=== Message Persistence Tests ===');
    const persistedMessages = await prisma.chatMessage.findMany({
      where: { matchId: testMatchId },
    });
    assert(persistedMessages.length > 0, 'Messages persisted in database');

    const rejectedMessages = persistedMessages.filter((m) => m.status === 'REJECTED');
    assert(rejectedMessages.length === 0, 'No rejected messages persisted');

    // Cleanup
    await prisma.chatMessage.deleteMany({
      where: { matchId: testMatchId },
    });
    await prisma.match.delete({
      where: { id: testMatchId },
    });
    await prisma.user.deleteMany({
      where: { id: testUserId },
    });
    // Also clean up service test users
    await prisma.user.deleteMany({
      where: {
        email: {
          startsWith: 'service-user-',
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: {
          startsWith: 'rl-test-user',
        },
      },
    });

    console.log('\n=== Test Summary ===');
    console.log(`Total Tests: ${testsPassed + testsFailed}`);
    console.log(`Γ£ô Passed: ${testsPassed}`);
    console.log(`Γ¥î Failed: ${testsFailed}`);

    if (testsFailed === 0) {
      console.log(`Γ£à All Chat tests passed!`);
      process.exit(0);
    } else {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
