import dotenv from 'dotenv';
import { parseClientOrigins } from './clientOrigins';
import { parsePublicUrl } from './publicUrls';
import { parseTrustProxy } from './trustProxy';
import { parseAiMode } from './aiMode';

// A setup script given --env-file already loaded that file instead (config/envFile.ts).
if (!process.env.SISTEM_ENV_FILE) dotenv.config();

const DEFAULT_PORT = 5002;
const DEFAULT_JWT_SECRET = 'JWT_SECRET';
const NODE_ENV = process.env.NODE_ENV || 'development';

export const config = {
  nodeEnv: NODE_ENV,
  port: Number(process.env.PORT) || DEFAULT_PORT,
  // Proxy hops in front of the server (trustProxy.ts) — the client address for the rate limits.
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || DEFAULT_JWT_SECRET,
  voyageApiKey: process.env.VOYAGE_API_KEY || '',
  // CORS allow-list (comma-separated in CLIENT_ORIGINS). Never '*'.
  clientOrigins: parseClientOrigins(process.env.CLIENT_ORIGINS, NODE_ENV),
  // Bases of every link the server hands out (publicUrls.ts). Required in production — the
  // server refuses to start without them. The trainee app: invite /join links, password reset.
  clientUrl: parsePublicUrl('CLIENT_URL', process.env.CLIENT_URL, NODE_ENV),
  // The coach dashboard: the admin's "set password" links.
  dashboardUrl: parsePublicUrl('DASHBOARD_URL', process.env.DASHBOARD_URL, NODE_ENV),
  // Accounts with this email get the admin role at server start (idempotent; empty = none).
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  resendApiKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'Sistem <onboarding@resend.dev>',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  // AI recommendations (Phase 12). Defaults and limits live in features/ai/ai.config.ts.
  ai: {
    // Trimmed: a key pasted with a space / newline would count as set and then fail at Google.
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    model: (process.env.AI_MODEL || '').trim(),
    fallbackModel: (process.env.AI_FALLBACK_MODEL || '').trim(),
    // off | free_anonymized | paid (config/aiMode.ts); AI_PAID_TIER=true is the older alias of paid.
    mode: parseAiMode(process.env.AI_MODE, process.env.AI_PAID_TIER, NODE_ENV),
  },
};

if (config.nodeEnv === 'production' && config.clientOrigins.length === 0) {
  console.warn('[cors] CLIENT_ORIGINS is empty: no website can call this API. Set it to the front end origin(s).');
}

if (config.nodeEnv === 'production' && config.jwtSecret === DEFAULT_JWT_SECRET) {
  throw new Error(
    'JWT_SECRET must be set to a strong, unique value in production — refusing to start with the insecure default.',
  );
}
