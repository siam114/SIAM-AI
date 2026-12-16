import { describe, expect, it } from 'vitest';
import { ApiError } from '../../utils/ApiError.js';

describe('ApiError', () => {
  it('sets statusCode, message, and defaults isOperational to true', () => {
    const err = new ApiError(404, 'Resource not found');

    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.name).toBe('ApiError');
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe('Resource not found');
    expect(err.isOperational).toBe(true);
    expect(err.details).toBeUndefined();
  });

  it('supports explicit non-operational flag and optional details', () => {
    const details = [{ field: 'email', message: 'Invalid email address' }];
    const err = new ApiError(400, 'Validation failed', false, details);

    expect(err.statusCode).toBe(400);
    expect(err.isOperational).toBe(false);
    expect(err.details).toEqual(details);
  });
});
