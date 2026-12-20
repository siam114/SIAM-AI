import { describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.config.js';
import { AiProvider } from '../../modules/ai/ai.provider.js';
import { AiService } from '../../modules/ai/ai.service.js';
import { ApiError } from '../../utils/ApiError.js';

describe('AiService', () => {
  it('delegates completion to the resolved OpenAI provider when configured', async () => {
    const prevKey = env.OPENAI_API_KEY;
    (env as { OPENAI_API_KEY: string | undefined }).OPENAI_API_KEY = 'mock-openai-key';

    const generateCompletion = vi.fn().mockResolvedValue({
      provider: 'openai',
      model: 'gpt-4.1',
      content: 'OpenAI reply',
      finishReason: 'stop',
    });
    const fakeProvider: AiProvider = {
      provider: 'openai',
      supportedModels: ['gpt-4.1', 'gpt-4o'],
      generateCompletion,
      streamCompletion: vi.fn(),
    };

    const service = new AiService(() => fakeProvider);
    const result = await service.generateCompletion({
      model: 'gpt-4.1',
      messages: [{ role: 'user', content: 'Hello' }],
      temperature: 0.4,
    });

    expect(result).toEqual({
      provider: 'openai',
      model: 'gpt-4.1',
      content: 'OpenAI reply',
      finishReason: 'stop',
    });
    expect(generateCompletion).toHaveBeenCalledWith(
      {
        provider: 'openai',
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hello' }],
        temperature: 0.4,
        maxTokens: undefined,
      },
      undefined
    );

    (env as { OPENAI_API_KEY: string | undefined }).OPENAI_API_KEY = prevKey;
  });

  it('throws 400 for unsupported models and 503 when provider credentials are missing', async () => {
    const service = new AiService();

    await expect(
      service.generateCompletion({
        model: 'unsupported-model',
        messages: [{ role: 'user', content: 'Hi' }],
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      service.generateCompletion({
        model: 'gemini-2.5-flash',
        messages: [{ role: 'user', content: 'Hi' }],
      })
    ).rejects.toMatchObject({ statusCode: 503, message: 'Gemini provider is not configured' });

    expect(ApiError).toBeDefined();
  });
});
