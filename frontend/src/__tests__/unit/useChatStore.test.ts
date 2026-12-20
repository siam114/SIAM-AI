import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/lib/apiClient';
import * as chatService from '@/services/chat.service';
import { useAIPreferencesStore } from '@/stores/useAIPreferencesStore';
import { useChatStore } from '@/stores/useChatStore';

describe('useChatStore', () => {
  beforeEach(() => {
    useChatStore.getState().clearMessages();
    useChatStore.getState().setSelectedModelId('gpt-4.1');
    useAIPreferencesStore.setState({ temperature: 0.7 });
  });

  it('appends user message immediately, transitions thinking -> responding, and appends assistant reply', async () => {
    const spy = vi.spyOn(chatService, 'sendChatCompletion').mockResolvedValueOnce({
      provider: 'openai',
      model: 'gpt-4.1',
      content: 'Real backend response',
      finishReason: 'stop',
    });

    const pending = useChatStore.getState().sendMessage('Hello SIAM');

    expect(useChatStore.getState().messages).toHaveLength(1);
    expect(useChatStore.getState().messages[0].role).toBe('user');
    expect(useChatStore.getState().isThinking).toBe(true);
    expect(useChatStore.getState().coreState).toBe('thinking');

    await pending;

    expect(spy).toHaveBeenCalledWith(
      {
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hello SIAM' }],
        temperature: 0.7,
      },
      expect.any(AbortSignal)
    );
    expect(useChatStore.getState().messages).toHaveLength(2);
    expect(useChatStore.getState().messages[1].role).toBe('assistant');
    expect(useChatStore.getState().messages[1].content).toBe('Real backend response');
    expect(useChatStore.getState().isThinking).toBe(false);
    expect(useChatStore.getState().coreState).toBe('responding');
    expect(useChatStore.getState().error).toBeNull();
  });

  it('does not create a fake assistant message on failure and sets error', async () => {
    vi.spyOn(chatService, 'sendChatCompletion').mockRejectedValueOnce(
      new ApiClientError('OpenAI provider is not configured', { statusCode: 503 })
    );

    await useChatStore.getState().sendMessage('Test failure');

    expect(useChatStore.getState().messages).toHaveLength(1);
    expect(useChatStore.getState().isThinking).toBe(false);
    expect(useChatStore.getState().coreState).toBe('idle');
    expect(useChatStore.getState().error).toBe('OpenAI provider is not configured');
  });

  it('ignores duplicate submissions while a request is already in flight', async () => {
    let resolveFirst: ((value: chatService.ChatCompletionResponseData) => void) | undefined;
    const spy = vi.spyOn(chatService, 'sendChatCompletion').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        })
    );

    const first = useChatStore.getState().sendMessage('First');
    const duplicate = useChatStore.getState().sendMessage('Duplicate');

    expect(spy).toHaveBeenCalledTimes(1);
    resolveFirst?.({ provider: 'openai', model: 'gpt-4.1', content: 'Done' });
    await Promise.all([first, duplicate]);
  });

  it('cancels an active request cleanly without setting an error', async () => {
    vi.spyOn(chatService, 'sendChatCompletion').mockImplementationOnce(
      (_payload, signal) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(new ApiClientError('Request was cancelled.', { isCancelled: true }));
          });
        })
    );

    const pending = useChatStore.getState().sendMessage('Cancel me');
    useChatStore.getState().cancelActiveRequest();
    await pending;

    expect(useChatStore.getState().isThinking).toBe(false);
    expect(useChatStore.getState().coreState).toBe('idle');
    expect(useChatStore.getState().error).toBeNull();
  });
});
