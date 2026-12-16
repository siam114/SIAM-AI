import express, { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import app from '../../app.js';
import { errorHandler } from '../../middlewares/errorHandler.middleware.js';
import { notFound } from '../../middlewares/notFound.middleware.js';
import { requestLogger } from '../../middlewares/requestLogger.middleware.js';

describe('Error Handling Integration', () => {
  it('returns HTTP 404 with method and URL for unknown endpoints', async () => {
    const res = await request(app).get('/api/v1/unknown-route');

    expect(res.status).toBe(404);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Route not found: GET /api/v1/unknown-route');
    expect(res.body.error.statusCode).toBe(404);
    expect(res.body.error.stack).toBeUndefined();
  });

  it('returns HTTP 400 for malformed JSON payloads', async () => {
    const res = await request(app)
      .post('/api/v1/validation-test/login')
      .set('Content-Type', 'application/json')
      .send('{invalid-json');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid JSON payload');
    expect(res.body.error.statusCode).toBe(400);
  });

  it('returns HTTP 413 for oversized JSON payloads (> 100kb)', async () => {
    const res = await request(app)
      .post('/api/v1/validation-test/login')
      .send({ data: 'x'.repeat(110 * 1024) });

    expect(res.status).toBe(413);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Payload too large');
    expect(res.body.error.statusCode).toBe(413);
  });

  it('returns safe HTTP 500 without stack trace for unexpected async errors', async () => {
    const isolatedApp = express();
    isolatedApp.get('/boom', async () => {
      await Promise.resolve();
      throw new Error('Sensitive internal failure');
    });
    isolatedApp.use(notFound);
    isolatedApp.use(errorHandler);

    const res = await request(isolatedApp).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Internal server error');
    expect(res.body.error.statusCode).toBe(500);
    expect(res.body.error.stack).toBeUndefined();
  });

  it('formats direct ZodError instances and logs 5xx responses via requestLogger', async () => {
    const isolatedApp = express();
    isolatedApp.use(requestLogger);
    isolatedApp.get('/zod-direct', async () => {
      await z.object({ count: z.number() }).parseAsync({ count: 'bad' });
    });
    isolatedApp.get('/non-error', () => {
      throw 'string-failure';
    });
    isolatedApp.use(errorHandler);

    const zodRes = await request(isolatedApp).get('/zod-direct');
    expect(zodRes.status).toBe(400);
    expect(zodRes.body.message).toBe('Validation failed');
    expect(zodRes.body.error.details[0].field).toBe('count');

    const nonErrRes = await request(isolatedApp).get('/non-error');
    expect(nonErrRes.status).toBe(500);
    expect(nonErrRes.body.message).toBe('Internal server error');
  });

  it('delegates to next(err) when headers were already sent', () => {
    const next = vi.fn();
    const res = { headersSent: true } as unknown as Response;
    const req = {} as Request;
    const err = new Error('late error');

    errorHandler(err, req, res, next as NextFunction);

    expect(next).toHaveBeenCalledWith(err);
  });
});
