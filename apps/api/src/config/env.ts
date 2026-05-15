import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Load .env from repo root if present (monorepo dev), then local apps/api/.env if present.
for (const candidate of [resolve(__dirname, '../../../../.env'), resolve(__dirname, '../../.env')]) {
  if (existsSync(candidate)) {
    loadDotenv({ path: candidate, override: false });
  }
}

const csv = z
  .string()
  .transform((s) => s.split(',').map((p) => p.trim()).filter(Boolean));

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  API_PORT: z.coerce.number().int().positive().default(4000),
  API_HOST: z.string().default('0.0.0.0'),
  API_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
  WEB_PUBLIC_URL: z.string().url().default('http://localhost:3000'),
  CORS_ORIGINS: csv.default('http://localhost:3000'),

  DATABASE_URL: z.string().min(1),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),

  REDIS_URL: z.string().default('redis://localhost:6379'),
  QUEUE_PREFIX: z.string().default('bonded-care'),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('30d'),

  // 32-byte (64-hex-char) AES-GCM key used to encrypt camera stream URLs and other PII at rest.
  ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'ENCRYPTION_KEY must be 64 hex chars (32 bytes)'),

  KYC_PROVIDER: z.enum(['MOCK', 'VNPT_EKYC', 'FPT_EKYC']).default('MOCK'),
  KYC_WEBHOOK_SECRET: z.string().min(8),

  BG_CHECK_PROVIDER: z.enum(['MOCK', 'LY_LICH_TU_PHAP']).default('MOCK'),

  PAYMENT_PROVIDER: z.enum(['MOCK', 'VNPAY', 'MOMO', 'ZALOPAY']).default('MOCK'),
  VNPAY_TMN_CODE: z.string().optional().default(''),
  VNPAY_HASH_SECRET: z.string().optional().default(''),
  VNPAY_RETURN_URL: z.string().optional().default('http://localhost:3000/thanh-toan/ket-qua'),

  S3_ENDPOINT: z.string().default('http://localhost:9000'),
  S3_BUCKET: z.string().default('bonded-care'),
  S3_ACCESS_KEY: z.string().default('minioadmin'),
  S3_SECRET_KEY: z.string().default('minioadmin'),

  SENTRY_DSN: z.string().optional().default(''),
});

function loadEnv(): z.infer<typeof envSchema> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('dotenv').config({ override: false });
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    // eslint-disable-next-line no-console
    console.error('Invalid environment variables:\n', parsed.error.format());
    throw new Error('Invalid environment variables');
  }
  return parsed.data;
}

export const env = loadEnv();
export type Env = typeof env;
