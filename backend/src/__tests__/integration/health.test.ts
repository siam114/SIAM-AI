import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../../app.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('GET /api/v1/health', () => {
  it('returns HTTP 200 with healthy status, database not_connected, and X-Request-ID', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toMatch(UUID_V4_REGEX);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('SIAM AI Backend is running');
    expect(res.body.data.status).toBe('healthy');
    expect(res.body.data.database).toBe('not_connected');
    expect(typeof res.body.data.timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(res.body.data.timestamp))).toBe(false);
  });
});
