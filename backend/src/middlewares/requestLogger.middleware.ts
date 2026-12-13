import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger.js';

/**
 * Extracts the URL pathname without query parameters so sensitive query values are never logged.
 */
export const getSanitizedRequestPath = (req: Request): string => {
  const rawUrl = req.originalUrl || req.url || '/';
  return rawUrl.split('?')[0] || '/';
};

/**
 * Attaches a unique X-Request-ID to every request/response and logs HTTP completion metrics.
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const requestId = randomUUID();
  const startTime = process.hrtime.bigint();
  const requestPath = getSanitizedRequestPath(req);

  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  res.on('finish', () => {
    const durationMs = Math.round((Number(process.hrtime.bigint() - startTime) / 1e6) * 100) / 100;
    const statusCode = res.statusCode;

    const logPayload = {
      requestId,
      method: req.method,
      url: requestPath,
      statusCode,
      durationMs,
      timestamp: new Date().toISOString(),
    };

    if (statusCode >= 500) {
      logger.error(logPayload, 'HTTP request failed');
    } else if (statusCode >= 400) {
      logger.warn(logPayload, 'HTTP request completed with client error');
    } else {
      logger.info(logPayload, 'HTTP request completed');
    }
  });

  next();
};
