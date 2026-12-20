import { rateLimit, RateLimitRequestHandler } from 'express-rate-limit';

interface RateLimiterOptions {
  windowMs: number;
  max: number;
  message?: string;
}

const DEFAULT_LIMIT_MESSAGE = 'Too many requests. Please try again later.';

/**
 * Factory for creating standardized express-rate-limit middlewares.
 */
export const createRateLimiter = ({
  windowMs,
  max,
  message = DEFAULT_LIMIT_MESSAGE,
}: RateLimiterOptions): RateLimitRequestHandler => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: 429,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
      });
    },
  });
};

/**
 * General API rate limiter: 100 requests per 15 minutes per IP.
 */
export const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
});

/**
 * Strict rate limiter for sensitive endpoints: 10 requests per 15 minutes per IP.
 */
export const strictLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
});

/**
 * Dedicated chat rate limiter: 30 requests per 15 minutes per IP.
 */
export const chatLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
});
