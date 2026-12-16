import { describe, expect, it } from 'vitest';
import { createCorsOptions, getTrustProxySetting } from '../../config/security.config.js';
import { ApiError } from '../../utils/ApiError.js';

describe('security.config', () => {
  it('allows missing Origin header for non-browser clients', () => {
    const corsOptions = createCorsOptions();
    const originFn = corsOptions.origin as (
      origin: string | undefined,
      cb: (err: Error | null, allow?: boolean) => void
    ) => void;

    originFn(undefined, (err, allow) => {
      expect(err).toBeNull();
      expect(allow).toBe(true);
    });
  });

  it('allows configured origin and rejects unauthorized browser origin', () => {
    const corsOptions = createCorsOptions();
    const originFn = corsOptions.origin as (
      origin: string | undefined,
      cb: (err: Error | null, allow?: boolean) => void
    ) => void;

    originFn('http://localhost:3000', (err, allow) => {
      expect(err).toBeNull();
      expect(allow).toBe(true);
    });

    originFn('https://unauthorized.example.com', (err, allow) => {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).statusCode).toBe(403);
      expect(allow).toBeUndefined();
    });
  });

  it('returns the validated TRUST_PROXY setting', () => {
    expect(getTrustProxySetting()).toBe(false);
  });
});
