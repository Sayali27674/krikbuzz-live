/**
 * AI Module Tests
 * Tests for commentary, Ask the Match, and summaries
 */

import { groqProvider } from '../src/modules/ai/groqProvider.js';
import { responseValidator } from '../src/modules/ai/responseValidator.js';
import { contextBuilder } from '../src/modules/ai/contextBuilder.js';
import { commentaryService } from '../src/modules/ai/commentaryService.js';
import { askMatchService } from '../src/modules/ai/askMatchService.js';
import { prompts } from '../src/modules/ai/prompts.js';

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
  console.log('≡ƒº¬ Running AI Module Tests\n');

  // Test response validator
  console.log('=== Response Validator Tests ===');
  const validCommentary = 'A beautiful shot through the covers for four!';
  assert(
    responseValidator.validateCommentary(validCommentary),
    'Valid commentary passes validation'
  );

  const invalidCommentary = 'I cannot access this information';
  assert(
    !responseValidator.validateCommentary(invalidCommentary),
    'Invalid commentary rejected'
  );

  const shortCommentary = 'Hi';
  assert(
    !responseValidator.validateCommentary(shortCommentary),
    'Too-short commentary rejected'
  );

  const longCommentary = 'a'.repeat(1001);
  assert(
    !responseValidator.validateCommentary(longCommentary),
    'Too-long commentary rejected'
  );

  console.log('');

  // Test answer validation
  console.log('=== Answer Validation Tests ===');
  const validAnswer = 'Team A has scored 145 runs in 20 overs with 3 wickets fallen.';
  assert(
    responseValidator.validateAnswer(validAnswer),
    'Valid answer passes validation'
  );

  const shortAnswer = 'Yes';
  assert(
    !responseValidator.validateAnswer(shortAnswer),
    'Too-short answer rejected'
  );

  console.log('');

  // Test response sanitization
  console.log('=== Response Sanitization Tests ===');
  const dirtyResponse = '  Some text  ';
  const sanitized1 = responseValidator.sanitize(dirtyResponse);
  assert(sanitized1.includes('Some text'), 'Response contains expected text');

  const responseWithMarkdown = '# Header\nSome text';
  const sanitized2 = responseValidator.sanitize(responseWithMarkdown);
  assert(
    !sanitized2.includes('#'),
    'Markdown headers removed'
  );

  const responseWithCode = 'Code: ```js\nalert();\n```\nEnd';
  const sanitized3 = responseValidator.sanitize(responseWithCode);
  assert(
    !sanitized3.includes('```'),
    'Code blocks removed'
  );

  console.log('');

  // Test prompt generation
  console.log('=== Prompt Generation Tests ===');
  const ballContext = {
    ball: {
      overNumber: 5,
      ballInOver: 3,
      batter: 'Player A',
      bowler: 'Bowler B',
      totalRuns: 4,
      isWicket: false,
      extraType: null,
    },
    innings: {
      number: 1,
      battingTeam: 'Team A',
      totalRuns: 50,
      wickets: 1,
      runRate: 8.5,
      overs: '5.3',
    },
  };

  const commentaryPrompt = prompts.commentary(ballContext);
  assert(
    commentaryPrompt && commentaryPrompt.system && commentaryPrompt.userMessage,
    'Commentary prompt generated'
  );

  const matchContext = {
    match: {
      title: 'Test Match',
      teamA: 'Team A',
      teamB: 'Team B',
      venue: 'Stadium',
      status: 'LIVE',
    },
    innings: [
      {
        number: 1,
        battingTeam: 'Team A',
        totalRuns: 145,
        wickets: 2,
        overs: '20.0',
        runRate: 7.25,
      },
    ],
    statistics: {
      byInnings: {
        innings_1: {
          totalRuns: 145,
          wickets: 2,
          overs: '20.0',
          runRate: 7.25,
        },
      },
    },
  };

  const askPrompt = prompts.askMatch('Who scored the most runs?', matchContext);
  assert(
    askPrompt && askPrompt.system && askPrompt.userMessage,
    'Ask the Match prompt generated'
  );

  const summaryPrompt = prompts.summary(matchContext);
  assert(
    summaryPrompt && summaryPrompt.system && summaryPrompt.userMessage,
    'Summary prompt generated'
  );

  console.log('');

  // Test Groq provider status
  console.log('=== Groq Provider Tests ===');
  const isReady = groqProvider.isReady();
  assert(
    typeof isReady === 'boolean',
    'Groq provider status check works'
  );

  if (!isReady) {
    console.log('  (Groq API key not configured - this is normal for development)');
  }

  console.log('');

  // Test Ask the Match fallback
  console.log('=== Ask the Match Fallback Tests ===');
  const wicketQuestion = 'How many wickets have fallen?';
  const result = await askMatchService.answerQuestion('nonexistent', wicketQuestion);
  assert(
    result && result.answer,
    'Ask the Match returns a response (fallback or AI)'
  );

  assert(
    result.source,
    'Response includes source information'
  );

  console.log('');

  // Print summary
  console.log('=== Test Summary ===');
  console.log(`Total Tests: ${testsPassed + testsFailed}`);
  console.log(`✓ Passed: ${testsPassed}`);
  console.log(`✗ Failed: ${testsFailed}`);

  if (testsFailed === 0) {
    console.log('✓ All AI tests passed!');
  } else {
    console.log(`✗ ${testsFailed} tests failed`);
  }

  process.exit(testsFailed > 0 ? 1 : 0);
}

runTests().catch(error => {
  console.error('Test suite error:', error);
  process.exit(1);
});
