import pino from 'pino';
import { env } from '../config/env.config.js';

const isDevelopment = env.NODE_ENV === 'development';

/**
 * Central structured Pino logger.
 * Outputs readable logs via pino-pretty in development and structured JSON in production.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  base: {
    service: 'siam-ai-backend',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      'password',
      '*.password',
      'token',
      '*.token',
      'accessToken',
      '*.accessToken',
      'refreshToken',
      '*.refreshToken',
      'authorization',
      '*.authorization',
      'cookie',
      '*.cookie',
      'apiKey',
      '*.apiKey',
      'req.headers.authorization',
      'req.headers.cookie',
    ],
    censor: '[REDACTED]',
  },
  ...(isDevelopment
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
      }
    : {}),
});
