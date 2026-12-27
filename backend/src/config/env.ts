import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
  CLIENT_URL: z.string().min(1).default('http://localhost:5173'),
  SERVE_FRONTEND: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev-messenger-access-secret-key-please-change-in-prod-98234'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-messenger-refresh-secret-key-please-change-in-prod-45109'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),
});

export type EnvConfig = z.infer<typeof envSchema>;

export const env: EnvConfig = envSchema.parse(process.env);
