import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../app.js';
import { getAllRegisteredModels } from '../modules/ai/ai.registry.js';
import { createGetModelsController } from '../modules/ai/ai.controller.js';

describe('GET /api/v1/ai/models', () => {
  it('returns all registered models with safe public fields', async () => {
    const res = await request(app).get('/api/v1/ai/models');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('AI models retrieved');
    expect(Array.isArray(res.body.data.models)).toBe(true);
    expect(res.body.data.models).toHaveLength(4);

    for (const model of res.body.data.models) {
      expect(model).toHaveProperty('id');
      expect(model).toHaveProperty('provider');
      expect(model).toHaveProperty('displayName');
      expect(model).toHaveProperty('capabilities');
      expect(typeof model.available).toBe('boolean');
      expect(model).not.toHaveProperty('providerModelId');
      expect(model).not.toHaveProperty('apiKey');
    }
  });

  it('reflects provider availability from configured API keys without exposing secrets', () => {
    const models = getAllRegisteredModels({
      OPENAI_API_KEY: 'sk-test-secret-key',
      GEMINI_API_KEY: undefined,
    });

    const controller = createGetModelsController(() => models);
    let jsonPayload: unknown;
    const mockRes = {
      status: () => mockRes,
      json: (body: unknown) => {
        jsonPayload = body;
        return mockRes;
      },
    } as never;

    controller({} as never, mockRes);

    const serialized = JSON.stringify(jsonPayload);
    expect(serialized).not.toContain('sk-test-secret-key');

    const body = jsonPayload as {
      success: boolean;
      data: { models: Array<{ id: string; provider: string; available: boolean }> };
    };
    expect(body.success).toBe(true);

    const gpt = body.data.models.find((m) => m.id === 'gpt-4.1');
    const gemini = body.data.models.find((m) => m.id === 'gemini-2.5-flash');
    expect(gpt?.available).toBe(true);
    expect(gemini?.available).toBe(false);
  });
});
