import { describe, expect, it } from 'vitest';
import {
  getAllRegisteredModels,
  getAvailableModels,
  getModelConfig,
  isProviderConfigured,
  isSupportedModel,
} from '../../modules/ai/ai.registry.js';

describe('ai.registry', () => {
  it('recognizes all four supported models and rejects unknown model IDs', () => {
    expect(isSupportedModel('gpt-4.1')).toBe(true);
    expect(isSupportedModel('gpt-4o')).toBe(true);
    expect(isSupportedModel('gemini-2.5-flash')).toBe(true);
    expect(isSupportedModel('gemini-2.5-pro')).toBe(true);
    expect(isSupportedModel('unknown-model')).toBe(false);
    expect(isSupportedModel('__proto__')).toBe(false);
  });

  it('returns model config for valid models and undefined for unknown models', () => {
    const gpt = getModelConfig('gpt-4.1', {
      OPENAI_API_KEY: 'mock-openai-key',
      GEMINI_API_KEY: undefined,
    });
    expect(gpt).toEqual({
      id: 'gpt-4.1',
      provider: 'openai',
      providerModelId: 'gpt-4.1',
      displayName: 'GPT-4.1',
      capabilities: { chat: true, streaming: true },
      available: true,
    });

    const gemini = getModelConfig('gemini-2.5-flash', {
      OPENAI_API_KEY: 'mock-openai-key',
      GEMINI_API_KEY: undefined,
    });
    expect(gemini?.available).toBe(false);

    expect(getModelConfig('non-existent')).toBeUndefined();
  });

  it('filters available models based on configured provider credentials', () => {
    const none = getAvailableModels({ OPENAI_API_KEY: undefined, GEMINI_API_KEY: undefined });
    expect(none).toHaveLength(0);

    const onlyOpenAi = getAvailableModels({
      OPENAI_API_KEY: 'mock-openai',
      GEMINI_API_KEY: undefined,
    });
    expect(onlyOpenAi.map((m) => m.id)).toEqual(['gpt-4.1', 'gpt-4o']);

    const all = getAvailableModels({
      OPENAI_API_KEY: 'mock-openai',
      GEMINI_API_KEY: 'mock-gemini',
    });
    expect(all).toHaveLength(4);
  });

  it('checks provider availability safely without exposing key values', () => {
    expect(
      isProviderConfigured('openai', { OPENAI_API_KEY: undefined, GEMINI_API_KEY: undefined })
    ).toBe(false);
    expect(
      isProviderConfigured('gemini', { OPENAI_API_KEY: undefined, GEMINI_API_KEY: 'mock-gemini' })
    ).toBe(true);

    const allRegistered = getAllRegisteredModels({
      OPENAI_API_KEY: undefined,
      GEMINI_API_KEY: undefined,
    });
    expect(allRegistered).toHaveLength(4);
    expect(allRegistered.every((m) => m.available === false)).toBe(true);
  });
});
