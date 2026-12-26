const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseIntEnv = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const env = {
  port: parseIntEnv(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  allowedOrigins: (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'dev-ai-chatbot-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  useInMemoryFallback: process.env.USE_IN_MEMORY_FALLBACK !== 'false',
  aiProvider: (process.env.AI_PROVIDER || 'auto').toLowerCase(),
  aiTimeoutMs: parseIntEnv(process.env.AI_TIMEOUT_MS, 25000),
  openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
  openaiModel: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim(),
  anthropicApiKey: (process.env.ANTHROPIC_API_KEY || '').trim(),
  anthropicModel: (process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest').trim(),
  cacheTtlMs: parseIntEnv(process.env.CACHE_TTL_MS, 300000),
  cacheMaxItems: parseIntEnv(process.env.CACHE_MAX_ITEMS, 200),
  rateLimitWindowMs: parseIntEnv(process.env.RATE_LIMIT_WINDOW_MS, 900000),
  rateLimitMaxRequests: parseIntEnv(process.env.RATE_LIMIT_MAX_REQUESTS, 300),
  chatRateLimitMax: parseIntEnv(process.env.CHAT_RATE_LIMIT_MAX, 60),
  authRateLimitMax: parseIntEnv(process.env.AUTH_RATE_LIMIT_MAX, 30),
};

function resolveActiveProvider() {
  if (env.aiProvider === 'openai' && env.openaiApiKey) return 'openai';
  if (env.aiProvider === 'gemini' && env.geminiApiKey) return 'gemini';
  if (env.aiProvider === 'anthropic' && env.anthropicApiKey) return 'anthropic';
  if (env.aiProvider === 'mock') return 'mock';

  if (env.aiProvider === 'auto') {
    if (env.openaiApiKey) return 'openai';
    if (env.geminiApiKey) return 'gemini';
    if (env.anthropicApiKey) return 'anthropic';
    return 'mock';
  }

  return 'mock';
}

env.resolveActiveProvider = resolveActiveProvider;

module.exports = env;
