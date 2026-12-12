import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError.js';

interface ErrorResponseBody {
  success: false;
  message: string;
  error: {
    statusCode: number;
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

/**
 * Centralized Express error-handling middleware.
 * Distinguishes operational ApiError instances from unexpected errors
 * and omits stack traces and internal details outside development mode.
 */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const isDevelopment = process.env.NODE_ENV === 'development';

  let statusCode = 500;
  let message = 'Internal server error';
  let isOperational = false;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    isOperational = err.isOperational;
    message = err.isOperational || isDevelopment ? err.message : 'Internal server error';
  } else if (isJsonSyntaxError(err)) {
    statusCode = 400;
    isOperational = true;
    message = 'Invalid JSON payload';
  } else if (isDevelopment && err instanceof Error && err.message) {
    message = err.message;
  }

  if (!isOperational) {
    console.error('[Unhandled Error]', err);
  }

  const responseBody: ErrorResponseBody = {
    success: false,
    message,
    error: {
      statusCode,
      ...(isDevelopment && err instanceof Error && err.stack ? { stack: err.stack } : {}),
    },
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json(responseBody);
};
