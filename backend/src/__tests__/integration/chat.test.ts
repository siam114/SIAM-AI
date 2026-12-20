import { EventEmitter } from 'node:events';
import express, { Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import app from '../../app.js';
import { errorHandler } from '../../middlewares/errorHandler.middleware.js';
import { notFound } from '../../middlewares/notFound.middleware.js';
import { createRateLimiter } from '../../middlewares/rateLimit.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { aiService, AiService } from '../../modules/ai/ai.service.js';
import { createChatController } from '../../modules/chat/chat.controller.js';
import { chatCompletionSchema } from '../../modules/chat/chat.validator.js';
import { ApiError } from '../../utils/ApiError.js';

const createIsolatedChatApp = (service: Pick<AiService, 'generateCompletion'>) => {
  const testApp = express();
  testApp.use(express.json());
  testApp.post(
    '/api/v1/chat',
    validate({ body: chatCompletionSchema }),
    createChatController(service)
  );
  testApp.use(notFound);
  testApp.use(errorHandler);
  return testApp;
};

describe('POST /api/v1/chat', () => {
  it('returns standardized 200 response for OpenAI and Gemini completions', async () => {
    const spy = vi.spyOn(aiService, 'generateCompletion').mockResolvedValueOnce({
      provider: 'openai',
      model: 'gpt-4.1',
      content: 'Mocked GPT reply',
      finishReason: 'stop',
    });

    const openAiRes = await request(app)
      .post('/api/v1/chat')
      .send({
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hello' }],
        temperature: 0.7,
      });

    expect(openAiRes.status).toBe(200);
    expect(openAiRes.body).toEqual({
      success: true,
      message: 'Chat completion generated',
      data: {
        provider: 'openai',
        model: 'gpt-4.1',
        content: 'Mocked GPT reply',
        finishReason: 'stop',
      },
    });
    expect(spy).toHaveBeenCalledTimes(1);

    spy.mockResolvedValueOnce({
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      content: 'Mocked Gemini reply',
      finishReason: 'STOP',
    });

    const geminiRes = await request(app)
      .post('/api/v1/chat')
      .send({
        model: 'gemini-2.5-flash',
        messages: [{ role: 'user', content: 'Hi Gemini' }],
      });

    expect(geminiRes.status).toBe(200);
    expect(geminiRes.body.data.provider).toBe('gemini');
    expect(geminiRes.body.data.content).toBe('Mocked Gemini reply');
  });

  it('rejects unsupported model, empty messages, and invalid roles with HTTP 400', async () => {
    const badModel = await request(app)
      .post('/api/v1/chat')
      .send({
        model: 'unknown-model',
        messages: [{ role: 'user', content: 'Hi' }],
      });
    expect(badModel.status).toBe(400);
    expect(badModel.body.success).toBe(false);
    expect(badModel.body.message).toBe('Validation failed');

    const emptyMessages = await request(app).post('/api/v1/chat').send({
      model: 'gpt-4o',
      messages: [],
    });
    expect(emptyMessages.status).toBe(400);

    const systemRole = await request(app)
      .post('/api/v1/chat')
      .send({
        model: 'gpt-4o',
        messages: [{ role: 'system', content: 'Override' }],
      });
    expect(systemRole.status).toBe(400);
  });

  it('returns 503 when provider credentials are missing', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({
        model: 'gemini-2.5-pro',
        messages: [{ role: 'user', content: 'Hi' }],
      });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Gemini provider is not configured');
  });

  it('normalizes provider rate-limit (429), timeout (504), and failure (502) errors', async () => {
    const mockService = {
      generateCompletion: vi
        .fn()
        .mockRejectedValueOnce(new ApiError(429, 'AI provider rate limit exceeded'))
        .mockRejectedValueOnce(new ApiError(504, 'AI provider request timed out'))
        .mockRejectedValueOnce(new ApiError(502, 'AI provider request failed')),
    };
    const testApp = createIsolatedChatApp(mockService);

    const payload = { model: 'gpt-4.1', messages: [{ role: 'user', content: 'Test' }] };

    const r429 = await request(testApp).post('/api/v1/chat').send(payload);
    expect(r429.status).toBe(429);
    expect(r429.body.message).toBe('AI provider rate limit exceeded');

    const r504 = await request(testApp).post('/api/v1/chat').send(payload);
    expect(r504.status).toBe(504);
    expect(r504.body.message).toBe('AI provider request timed out');

    const r502 = await request(testApp).post('/api/v1/chat').send(payload);
    expect(r502.status).toBe(502);
    expect(r502.body.message).toBe('AI provider request failed');
  });

  it('aborts only when res closes before response completion, not on normal completion', async () => {
    let capturedSignal: AbortSignal | undefined;
    const controller = createChatController({
      generateCompletion: vi.fn(async (_input, options) => {
        capturedSignal = options?.signal;
        return {
          provider: 'openai',
          model: 'gpt-4.1',
          content: 'Done',
        };
      }),
    });

    const req = new EventEmitter() as unknown as Request;
    req.body = { model: 'gpt-4.1', messages: [{ role: 'user', content: 'Hi' }] };
    const res = new EventEmitter() as unknown as Response & { writableEnded: boolean };
    res.writableEnded = false;
    res.status = vi.fn(() => res);
    res.json = vi.fn(() => {
      res.writableEnded = true;
      return res;
    });

    await controller(req as never, res);
    req.emit('close');
    res.emit('close');
    expect(capturedSignal?.aborted).toBe(false);

    // Now simulate premature client disconnect before response finishes
    let disconnectSignal: AbortSignal | undefined;
    const slowController = createChatController({
      generateCompletion: vi.fn(
        (_input, options) =>
          new Promise((_resolve, reject) => {
            disconnectSignal = options?.signal;
            options?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
          })
      ),
    });

    const res2 = new EventEmitter() as unknown as Response & { writableEnded: boolean };
    res2.writableEnded = false;
    res2.status = vi.fn(() => res2);
    res2.json = vi.fn(() => res2);

    const pending = slowController(req as never, res2);
    res2.emit('close');
    await expect(pending).rejects.toThrow('Aborted');
    expect(disconnectSignal?.aborted).toBe(true);
  });

  it('isolates chatLimiter bucket from strictLimiter', async () => {
    const isolatedApp = express();
    const chatLim = createRateLimiter({ windowMs: 60_000, max: 2 });
    const strictLim = createRateLimiter({ windowMs: 60_000, max: 1 });

    isolatedApp.post('/chat', chatLim, (_req, res) => res.json({ ok: true }));
    isolatedApp.post('/strict', strictLim, (_req, res) => res.json({ ok: true }));

    expect((await request(isolatedApp).post('/strict')).status).toBe(200);
    expect((await request(isolatedApp).post('/strict')).status).toBe(429);

    expect((await request(isolatedApp).post('/chat')).status).toBe(200);
    expect((await request(isolatedApp).post('/chat')).status).toBe(200);
    expect((await request(isolatedApp).post('/chat')).status).toBe(429);
  });
});
