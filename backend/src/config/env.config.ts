import 'dotenv/config';
import { z } from 'zod';

const NODE_ENV_VALUES = ['development', 'test', 'production'] as const;
const LOG_LEVEL_VALUES = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

const parseCorsOrigins = (raw: string): string[] =>
  raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

const isValidHttpOrigin = (origin: string): boolean => {
  try {
    const parsed = new URL(origin);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const parseTrustProxy = (raw: string): boolean | number | string | null => {
  const trimmed = raw.trim();
  if (trimmed.toLowerCase() === 'false') {
    return false;
  }
  if (trimmed === 'loopback' || trimmed === 'uniquelocal') {
    return trimmed;
  }
  if (/^\d+$/.test(trimmed)) {
    const hops = Number(trimmed);
    if (Number.isSafeInteger(hops) && hops >= 0) {
      return hops;
    }
  }
  return null;
};

const envSchema = z.object({
  NODE_ENV: z.enum(NODE_ENV_VALUES).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:3000')
    .transform((raw, ctx) => {
      const origins = parseCorsOrigins(raw);
      if (origins.length === 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'CORS_ORIGIN must contain at least one valid origin',
        });
        return z.NEVER;
      }
      if (origins.some((origin) => origin === '*' || !isValidHttpOrigin(origin))) {
        ctx.addIssue({
          code: 'custom',
          message: 'CORS_ORIGIN must contain valid http(s) origins and cannot include "*"',
        });
        return z.NEVER;
      }
      return origins;
    }),
  TRUST_PROXY: z
    .string()
    .default('false')
    .transform((raw, ctx) => {
      const parsed = parseTrustProxy(raw);
      if (parsed === null) {
        ctx.addIssue({
          code: 'custom',
          message:
            'TRUST_PROXY must be "false", "loopback", "uniquelocal", or a non-negative integer',
        });
        return z.NEVER;
      }
      return parsed;
    }),
  LOG_LEVEL: z.enum(LOG_LEVEL_VALUES).optional(),
  DATABASE_URL: z.string().min(1).optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(30_000),
});

export interface AppEnv {
  NODE_ENV: (typeof NODE_ENV_VALUES)[number];
  PORT: number;
  CORS_ORIGIN: string[];
  TRUST_PROXY: boolean | number | string;
  LOG_LEVEL: (typeof LOG_LEVEL_VALUES)[number];
  DATABASE_URL: string | undefined;
  OPENAI_API_KEY: string | undefined;
  GEMINI_API_KEY: string | undefined;
  AI_REQUEST_TIMEOUT_MS: number;
}

/**
 * Parses and validates environment variables without mutating process state.
 * Throws a descriptive error containing only field names and safe messages on failure.
 */
export const parseEnv = (rawEnv: Record<string, string | undefined>): AppEnv => {
  const parsedEnv = envSchema.safeParse(rawEnv);

  if (!parsedEnv.success) {
    const safeIssues = parsedEnv.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid environment configuration:\n${safeIssues}`);
  }

  return {
    NODE_ENV: parsedEnv.data.NODE_ENV,
    PORT: parsedEnv.data.PORT,
    CORS_ORIGIN: parsedEnv.data.CORS_ORIGIN,
    TRUST_PROXY: parsedEnv.data.TRUST_PROXY,
    LOG_LEVEL:
      parsedEnv.data.LOG_LEVEL ?? (parsedEnv.data.NODE_ENV === 'development' ? 'debug' : 'info'),
    DATABASE_URL: parsedEnv.data.DATABASE_URL,
    OPENAI_API_KEY: parsedEnv.data.OPENAI_API_KEY,
    GEMINI_API_KEY: parsedEnv.data.GEMINI_API_KEY,
    AI_REQUEST_TIMEOUT_MS: parsedEnv.data.AI_REQUEST_TIMEOUT_MS,
  };
};

const loadEnv = (): AppEnv => {
  try {
    return parseEnv(process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Invalid environment configuration');
    process.exit(1);
  }
};

export const env: AppEnv = loadEnv();
