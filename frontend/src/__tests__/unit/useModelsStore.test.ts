import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiService from '@/services/ai.service';
import { useModelsStore } from '@/stores/useModelsStore';

describe('useModelsStore', () => {
  beforeEach(() => {
    useModelsStore.setState({
      models: [],
      status: 'idle',
      isLoading: false,
      hasLoaded: false,
      error: null,
    });
  });

  it('loads models from /ai/models and exposes availability helpers', async () => {
    const mockModels: aiService.AiModelInfo[] = [
      {
        id: 'gpt-4.1',
        provider: 'openai',
        displayName: 'GPT-4.1',
        capabilities: { chat: true, streaming: true },
        available: true,
      },
      {
        id: 'gemini-2.5-flash',
        provider: 'gemini',
        displayName: 'Gemini 2.5 Flash',
        capabilities: { chat: true, streaming: true },
        available: false,
      },
    ];

    const spy = vi.spyOn(aiService, 'fetchAiModels').mockResolvedValueOnce(mockModels);

    await useModelsStore.getState().loadModels();

    expect(spy).toHaveBeenCalledTimes(1);
    expect(useModelsStore.getState().models).toEqual(mockModels);
    expect(useModelsStore.getState().hasLoaded).toBe(true);
    expect(useModelsStore.getState().isLoading).toBe(false);
    expect(useModelsStore.getState().error).toBeNull();
    expect(useModelsStore.getState().isModelAvailable('gpt-4.1')).toBe(true);
    expect(useModelsStore.getState().isModelAvailable('gemini-2.5-flash')).toBe(false);
    expect(useModelsStore.getState().getFirstAvailableModel()?.id).toBe('gpt-4.1');

    // Subsequent call without force does not duplicate request
    await useModelsStore.getState().loadModels();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('handles error state when loading models fails', async () => {
    vi.spyOn(aiService, 'fetchAiModels').mockRejectedValueOnce(new Error('Network error'));

    await useModelsStore.getState().loadModels();

    expect(useModelsStore.getState().status).toBe('error');
    expect(useModelsStore.getState().isLoading).toBe(false);
    expect(useModelsStore.getState().hasLoaded).toBe(false);
    expect(useModelsStore.getState().error).toBe('Network error');

    // Retry after failure succeeds
    vi.spyOn(aiService, 'fetchAiModels').mockResolvedValueOnce([
      {
        id: 'gpt-4.1',
        provider: 'openai',
        displayName: 'GPT-4.1',
        capabilities: { chat: true, streaming: true },
        available: true,
      },
    ]);
    await useModelsStore.getState().loadModels();
    expect(useModelsStore.getState().status).toBe('success');
    expect(useModelsStore.getState().hasLoaded).toBe(true);
    expect(useModelsStore.getState().error).toBeNull();
  });

  it('returns undefined when no models are available', () => {
    useModelsStore.setState({
      models: [
        {
          id: 'gpt-4.1',
          provider: 'openai',
          displayName: 'GPT-4.1',
          capabilities: { chat: true, streaming: true },
          available: false,
        },
      ],
      hasLoaded: true,
    });

    expect(useModelsStore.getState().getFirstAvailableModel()).toBeUndefined();
  });
});
