import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../config/env.config.js';

describe('env.config parseEnv', () => {
  it('applies safe defaults when optional variables are omitted', () => {
    const parsed = parseEnv({});

    expect(parsed.NODE_ENV).toBe('development');
    expect(parsed.PORT).toBe(5000);
    expect(parsed.CORS_ORIGIN).toEqual(['http://localhost:3000']);
    expect(parsed.TRUST_PROXY).toBe(false);
    expect(parsed.LOG_LEVEL).toBe('debug');
    expect(parsed.DATABASE_URL).toBeUndefined();
    expect(parsed.OPENAI_API_KEY).toBeUndefined();
    expect(parsed.GEMINI_API_KEY).toBeUndefined();
    expect(parsed.AI_REQUEST_TIMEOUT_MS).toBe(30_000);
  });

  it('parses valid production configuration with multiple CORS origins and proxy hops', () => {
    const parsed = parseEnv({
      NODE_ENV: 'production',
      PORT: '8080',
      CORS_ORIGIN: 'https://web.siamai.dev, https://admin.siamai.dev',
      TRUST_PROXY: '1',
      LOG_LEVEL: 'warn',
    });

    expect(parsed.NODE_ENV).toBe('production');
    expect(parsed.PORT).toBe(8080);
    expect(parsed.CORS_ORIGIN).toEqual(['https://web.siamai.dev', 'https://admin.siamai.dev']);
    expect(parsed.TRUST_PROXY).toBe(1);
    expect(parsed.LOG_LEVEL).toBe('warn');
  });

  it('supports loopback and uniquelocal TRUST_PROXY values', () => {
    expect(parseEnv({ TRUST_PROXY: 'loopback' }).TRUST_PROXY).toBe('loopback');
    expect(parseEnv({ TRUST_PROXY: 'uniquelocal' }).TRUST_PROXY).toBe('uniquelocal');
  });

  it('rejects invalid PORT, NODE_ENV, TRUST_PROXY, CORS_ORIGIN, and LOG_LEVEL', () => {
    expect(() => parseEnv({ PORT: '99999' })).toThrow(/PORT/);
    expect(() => parseEnv({ PORT: 'abc' })).toThrow(/PORT/);
    expect(() => parseEnv({ NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
    expect(() => parseEnv({ TRUST_PROXY: 'true' })).toThrow(/TRUST_PROXY/);
    expect(() => parseEnv({ CORS_ORIGIN: '*' })).toThrow(/CORS_ORIGIN/);
    expect(() => parseEnv({ CORS_ORIGIN: ' , ' })).toThrow(/CORS_ORIGIN/);
    expect(() => parseEnv({ CORS_ORIGIN: 'not-a-url' })).toThrow(/CORS_ORIGIN/);
    expect(() => parseEnv({ LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
    expect(() => parseEnv({ AI_REQUEST_TIMEOUT_MS: '500' })).toThrow(/AI_REQUEST_TIMEOUT_MS/);
    expect(() => parseEnv({ AI_REQUEST_TIMEOUT_MS: 'abc' })).toThrow(/AI_REQUEST_TIMEOUT_MS/);
  });

  it('does not expose secret values in validation error messages', () => {
    const secretLike = 'super-secret-value-123';
    try {
      parseEnv({ CORS_ORIGIN: secretLike });
      expect.unreachable('Expected parseEnv to throw');
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      expect(msg).not.toContain(secretLike);
    }
  });
});
