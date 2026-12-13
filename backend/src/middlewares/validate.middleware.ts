import { NextFunction, Request, Response } from 'express';
import { z, ZodError } from 'zod';
import { ApiError, ErrorDetail } from '../utils/ApiError.js';

export interface ValidationSchemas {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

/**
 * Maps Zod validation issues to field-specific error detail objects.
 */
export const formatZodError = (error: ZodError): ErrorDetail[] => {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'body',
    message: issue.message,
  }));
};

/**
 * Reusable Express middleware for validating request body (and future params/query) with Zod.
 */
export const validate = (schemas: ValidationSchemas) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const details: ErrorDetail[] = [];

    const targets = [
      { schema: schemas.body, value: req.body ?? {}, assignToBody: true },
      { schema: schemas.params, value: req.params, assignToBody: false },
      { schema: schemas.query, value: req.query, assignToBody: false },
    ] as const;

    for (const target of targets) {
      if (!target.schema) {
        continue;
      }

      const result = await target.schema.safeParseAsync(target.value);
      if (!result.success) {
        details.push(...formatZodError(result.error));
      } else if (target.assignToBody) {
        req.body = result.data;
      }
    }

    if (details.length > 0) {
      next(new ApiError(400, 'Validation failed', true, details));
      return;
    }

    next();
  };
};
