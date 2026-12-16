import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.config.js';
import { ApiError, ErrorDetail } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import { getSanitizedRequestPath } from './requestLogger.middleware.js';
import { formatZodError } from './validate.middleware.js';

interface ErrorResponseBody {
  success: false;
  message: string;
  error: {
    statusCode: number;
    details?: ErrorDetail[];
    stack?: string;
  };
  timestamp: string;
}

const isJsonSyntaxError = (err: unknown): err is SyntaxError => {
  return (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: unknown }).status === 400 &&
    'body' in err
  );
};

const isPayloadTooLargeError = (err: unknown): boolean => {
  return (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: unknown }).type === 'entity.too.large'
  );
};

/**
 * Centralized Express error-handling middleware.
 * Distinguishes operational ApiError instances from unexpected errors
 * and omits stack traces and internal details outside development mode.
 */
export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const isDevelopment = env.NODE_ENV === 'development';

  let statusCode = 500;
  let message = 'Internal server error';
  let isOperational = false;
  let details: ErrorDetail[] | undefined;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    isOperational = err.isOperational;
    message = err.isOperational || isDevelopment ? err.message : 'Internal server error';
    details = err.isOperational ? err.details : undefined;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    isOperational = true;
    message = 'Validation failed';
    details = formatZodError(err);
  } else if (isJsonSyntaxError(err)) {
    statusCode = 400;
    isOperational = true;
    message = 'Invalid JSON payload';
  } else if (isPayloadTooLargeError(err)) {
    statusCode = 413;
    isOperational = true;
    message = 'Payload too large';
  } else if (isDevelopment && err instanceof Error && err.message) {
    message = err.message;
  }

  const errorLogContext = {
    requestId: req.requestId,
    method: req.method,
    url: getSanitizedRequestPath(req),
    statusCode,
    isOperational,
  };

  if (!isOperational || statusCode >= 500) {
    logger.error(
      {
        ...errorLogContext,
        err:
          err instanceof Error
            ? { name: err.name, message: err.message, stack: err.stack }
            : { message: String(err) },
      },
      'Server error handled'
    );
  } else {
    logger.warn(
      {
        ...errorLogContext,
        message,
      },
      'Operational request error handled'
    );
  }

  const responseBody: ErrorResponseBody = {
    success: false,
    message,
    error: {
      statusCode,
      ...(details && details.length > 0 ? { details } : {}),
      ...(isDevelopment && err instanceof Error && err.stack ? { stack: err.stack } : {}),
    },
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json(responseBody);
};
