import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import app from '../../app.js';
import { createRateLimiter } from '../../middlewares/rateLimit.middleware.js';
import { logger } from '../../utils/logger.js';

describe('Security Integration (CORS, Rate Limiting, Log Redaction)', () => {
  it('allows configured CORS origin and sets Access-Control-Allow-Origin', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', 'http://localhost:3000');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('rejects unauthorized browser CORS origin with HTTP 403', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://unauthorized.example.com');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('CORS policy: Origin not allowed');
  });

  it('allows requests without an Origin header (non-browser clients)', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('enforces general and strict rate limiters independently in isolated apps', async () => {
    const isolatedApp = express();
    const general = createRateLimiter({ windowMs: 60_000, max: 3 });
    const strict = createRateLimiter({ windowMs: 60_000, max: 1 });

    isolatedApp.use('/api', general);
    isolatedApp.get('/api/health', (_req, res) => res.json({ ok: true }));
    isolatedApp.post('/api/strict', strict, (_req, res) => res.json({ ok: true }));

    // Strict endpoint: 1st passes, 2nd returns 429
    const strict1 = await request(isolatedApp).post('/api/strict');
    expect(strict1.status).toBe(200);
    expect(strict1.headers['ratelimit-limit']).toBe('1');
    expect(strict1.headers['x-ratelimit-limit']).toBeUndefined();

    const strict2 = await request(isolatedApp).post('/api/strict');
    expect(strict2.status).toBe(429);
    expect(strict2.body).toEqual({
      success: false,
      message: 'Too many requests. Please try again later.',
    });

    // General endpoint still has 1 remaining (2 used by strict1 & strict2) -> 3rd passes, 4th returns 429
    const gen1 = await request(isolatedApp).get('/api/health');
    expect(gen1.status).toBe(200);

    const gen2 = await request(isolatedApp).get('/api/health');
    expect(gen2.status).toBe(429);
  });

  it('never logs passwords, authorization tokens, cookies, or query secrets', async () => {
    const infoSpy = vi.spyOn(logger, 'info');
    const warnSpy = vi.spyOn(logger, 'warn');

    await request(app)
      .post('/api/v1/validation-test/register?token=querySecret123')
      .set('Authorization', 'Bearer headerSecretToken123')
      .set('Cookie', 'session=cookieSecret123')
      .send({
        name: 'Siam',
        email: 'siam@example.com',
        password: 'BodySecretPassword123!',
      });

    const serializedCalls = JSON.stringify([...infoSpy.mock.calls, ...warnSpy.mock.calls]);

    expect(serializedCalls).not.toContain('BodySecretPassword123!');
    expect(serializedCalls).not.toContain('headerSecretToken123');
    expect(serializedCalls).not.toContain('cookieSecret123');
    expect(serializedCalls).not.toContain('querySecret123');
  });
});
