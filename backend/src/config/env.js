import dotenv from 'dotenv';

dotenv.config();

const env = {
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // Chat Configuration
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODERATION_MODEL: process.env.GROQ_MODERATION_MODEL || 'mixtral-8x7b-32768',
  CHAT_MODERATION_TIMEOUT_MS: parseInt(process.env.CHAT_MODERATION_TIMEOUT_MS || '5000'),
  CHAT_MAX_MESSAGE_LENGTH: parseInt(process.env.CHAT_MAX_MESSAGE_LENGTH || '500'),
  CHAT_RATE_LIMIT_COUNT: parseInt(process.env.CHAT_RATE_LIMIT_COUNT || '5'),
  CHAT_RATE_LIMIT_WINDOW_MS: parseInt(process.env.CHAT_RATE_LIMIT_WINDOW_MS || '10000'),
  
  // AI Configuration (Phase 6)
  GROQ_COMMENTARY_MODEL: process.env.GROQ_COMMENTARY_MODEL || 'mixtral-8x7b-32768',
  GROQ_ASK_MATCH_MODEL: process.env.GROQ_ASK_MATCH_MODEL || 'mixtral-8x7b-32768',
  GROQ_SUMMARY_MODEL: process.env.GROQ_SUMMARY_MODEL || 'mixtral-8x7b-32768',
  GROQ_TIMEOUT_MS: parseInt(process.env.GROQ_TIMEOUT_MS || '10000'),
  AI_COMMENTARY_ENABLED: process.env.AI_COMMENTARY_ENABLED !== 'false',
  AI_COMMENTARY_MAX_RETRIES: parseInt(process.env.AI_COMMENTARY_MAX_RETRIES || '2'),
  AI_COMMENTARY_RETRY_DELAY_MS: parseInt(process.env.AI_COMMENTARY_RETRY_DELAY_MS || '1000'),
  
  // Push Notifications Configuration (Phase 7)
  VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
  VAPID_SUBJECT: process.env.VAPID_SUBJECT || 'mailto:support@krikbuzz.local',
};

// Validate required environment variables
const required = ['DATABASE_URL', 'JWT_SECRET'];
for (const key of required) {
  if (!env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

// Validate JWT_SECRET length
if (env.JWT_SECRET.length < 32) {
  if (env.NODE_ENV === 'production') {
    throw new Error('CRITICAL: JWT_SECRET must be at least 32 characters in production');
  } else {
    console.warn('Warning: JWT_SECRET should be at least 32 characters for production');
  }
}

// Warn if Groq API key is not configured
if (!env.GROQ_API_KEY) {
  console.warn('Warning: GROQ_API_KEY not configured - AI commentary and Ask the Match will use fallback responses');
}

// Warn if VAPID keys not configured
if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
  console.warn('Warning: VAPID keys not configured - Web Push notifications will not be available');
}

export default env;
