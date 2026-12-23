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
  console.warn('Warning: JWT_SECRET should be at least 32 characters for production');
}

// Warn if Groq API key is not configured
if (!env.GROQ_API_KEY) {
  console.warn('Warning: GROQ_API_KEY not configured - chat moderation will use fallback policy');
}

export default env;
