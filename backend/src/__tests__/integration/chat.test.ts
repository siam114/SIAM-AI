import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import app from '../../app.js';
import { errorHandler } from '../../middlewares/errorHandler.middleware.js';
import { notFound } from '../../middlewares/notFound.middleware.js';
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
});
