import axios, { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiClientError, normalizeApiError } from '@/lib/apiClient';

const makeAxiosError = (status?: number, data?: unknown, code?: string): AxiosError => {
  const err = new AxiosError('Request failed', code);
  if (status !== undefined) {
    err.response = {
      status,
      statusText: 'Error',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data,
    };
  }
  return err;
};

describe('apiClient normalizeApiError', () => {
  it('returns existing ApiClientError instances unchanged', () => {
    const existing = new ApiClientError('Already normalized', { statusCode: 400 });
    expect(normalizeApiError(existing)).toBe(existing);
  });

  it('normalizes Axios cancellation', () => {
    const cancelErr = new axios.Cancel('Cancelled by user');
    const normalized = normalizeApiError(cancelErr);
    expect(normalized.isCancelled).toBe(true);
    expect(normalized.message).toBe('Request was cancelled.');
  });

  it('normalizes timeout and network errors', () => {
    const timeoutErr = normalizeApiError(makeAxiosError(undefined, undefined, 'ECONNABORTED'));
    expect(timeoutErr.isTimeout).toBe(true);
    expect(timeoutErr.statusCode).toBe(504);

    const networkErr = normalizeApiError(makeAxiosError(undefined));
    expect(networkErr.isNetworkError).toBe(true);
    expect(networkErr.message).toContain('Unable to reach the SIAM AI backend');
  });

  it('normalizes 429, 503, 400, and 500 responses without leaking raw details', () => {
    const r429 = normalizeApiError(makeAxiosError(429, { message: 'raw rate limit' }));
    expect(r429.statusCode).toBe(429);
    expect(r429.message).toBe('Too many requests. Please wait a moment and try again.');

    const r503 = normalizeApiError(
      makeAxiosError(503, { message: 'OpenAI provider is not configured' })
    );
    expect(r503.statusCode).toBe(503);
    expect(r503.message).toBe('OpenAI provider is not configured');

    const r400 = normalizeApiError(makeAxiosError(400, { message: 'Validation failed' }));
    expect(r400.statusCode).toBe(400);
    expect(r400.message).toBe('Validation failed');

    const r500 = normalizeApiError(makeAxiosError(500, { message: 'secret stack trace detail' }));
    expect(r500.statusCode).toBe(500);
    expect(r500.message).toBe('Something went wrong on the server. Please try again.');
    expect(r500.message).not.toContain('secret stack trace');
  });
});
