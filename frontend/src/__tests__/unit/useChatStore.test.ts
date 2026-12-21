import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/lib/apiClient';
import * as chatService from '@/services/chat.service';
import { useAIPreferencesStore } from '@/stores/useAIPreferencesStore';
import { useChatStore } from '@/stores/useChatStore';
import { useModelsStore } from '@/stores/useModelsStore';

describe('useChatStore', () => {
  beforeEach(() => {
    useChatStore.getState().clearMessages();
    useChatStore.getState().setSelectedModelId('gpt-4.1');
    useAIPreferencesStore.setState({ temperature: 0.7, streamingEnabled: false });
    useModelsStore.setState({
      models: [
        {
          id: 'gpt-4.1',
          provider: 'openai',
          displayName: 'GPT-4.1',
          capabilities: { chat: true, streaming: true },
          available: true,
        },
      ],
      status: 'success',
      isLoading: false,
      hasLoaded: true,
      error: null,
    });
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

  it('blocks chat request when selected model is unavailable', async () => {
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
      status: 'success',
      hasLoaded: true,
    });

    const streamSpy = vi.spyOn(chatService, 'streamChatCompletion');
    const sendSpy = vi.spyOn(chatService, 'sendChatCompletion');

    await useChatStore.getState().sendMessage('Should be blocked');

    expect(streamSpy).not.toHaveBeenCalled();
    expect(sendSpy).not.toHaveBeenCalled();
    expect(useChatStore.getState().error).toBe(
      'Selected AI model is currently unavailable. Please choose an available model.'
    );
  });

  it('blocks chat request before model availability is loaded (idle)', async () => {
    useModelsStore.setState({ models: [], status: 'idle', hasLoaded: false });

    const streamSpy = vi.spyOn(chatService, 'streamChatCompletion');
    await useChatStore.getState().sendMessage('Idle block');

    expect(streamSpy).not.toHaveBeenCalled();
    expect(useChatStore.getState().error).toBe(
      'AI model availability is still loading. Please wait a moment and try again.'
    );
  });

  it('blocks chat request while model availability is loading', async () => {
    useModelsStore.setState({ models: [], status: 'loading', isLoading: true, hasLoaded: false });

    const streamSpy = vi.spyOn(chatService, 'streamChatCompletion');
    await useChatStore.getState().sendMessage('Loading block');

    expect(streamSpy).not.toHaveBeenCalled();
    expect(useChatStore.getState().error).toBe(
      'AI model availability is still loading. Please wait a moment and try again.'
    );
  });

  it('blocks chat request when model availability loading failed', async () => {
    useModelsStore.setState({
      models: [],
      status: 'error',
      isLoading: false,
      hasLoaded: false,
      error: 'Network error',
    });

    const sendSpy = vi.spyOn(chatService, 'sendChatCompletion');
    useAIPreferencesStore.setState({ streamingEnabled: false });
    await useChatStore.getState().sendMessage('Error block');

    expect(sendSpy).not.toHaveBeenCalled();
    expect(useChatStore.getState().error).toBe(
      'Unable to verify AI model availability. Please retry loading models.'
    );
  });

  it('blocks chat request for an unknown model not in loaded list', async () => {
    useModelsStore.setState({
      models: [
        {
          id: 'gpt-4o',
          provider: 'openai',
          displayName: 'GPT-4o',
          capabilities: { chat: true, streaming: true },
          available: true,
        },
      ],
      status: 'success',
      hasLoaded: true,
    });

    const streamSpy = vi.spyOn(chatService, 'streamChatCompletion');
    await useChatStore.getState().sendMessage('Unknown model');

    expect(streamSpy).not.toHaveBeenCalled();
    expect(useChatStore.getState().error).toBe(
      'Selected AI model is currently unavailable. Please choose an available model.'
    );
  });
});

describe('useChatStore streaming', () => {
  beforeEach(() => {
    useChatStore.getState().clearMessages();
    useChatStore.getState().setSelectedModelId('gpt-4.1');
    useAIPreferencesStore.setState({ temperature: 0.7, streamingEnabled: true });
    useModelsStore.setState({
      models: [
        {
          id: 'gpt-4.1',
          provider: 'openai',
          displayName: 'GPT-4.1',
          capabilities: { chat: true, streaming: true },
          available: true,
        },
      ],
      status: 'success',
      isLoading: false,
      hasLoaded: true,
      error: null,
    });
  });

  it('creates one assistant placeholder and appends chunks incrementally', async () => {
    vi.spyOn(chatService, 'streamChatCompletion').mockImplementationOnce(
      async (_payload, callbacks) => {
        callbacks.onStart?.({ model: 'gpt-4.1' });
        callbacks.onChunk?.('Hello ');
        callbacks.onChunk?.('SIAM!');
        callbacks.onDone?.({ finishReason: 'stop' });
      }
    );

    await useChatStore.getState().sendMessage('Stream test');

    const { messages, isThinking, coreState, error } = useChatStore.getState();
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe('user');
    expect(messages[1].role).toBe('assistant');
    expect(messages[1].content).toBe('Hello SIAM!');
    expect(isThinking).toBe(false);
    expect(coreState).toBe('responding');
    expect(error).toBeNull();
  });

  it('removes empty assistant placeholder if stream fails before any chunks', async () => {
    vi.spyOn(chatService, 'streamChatCompletion').mockRejectedValueOnce(
      new ApiClientError('Stream failed', { statusCode: 500 })
    );

    await useChatStore.getState().sendMessage('Fail stream');

    const { messages, isThinking, coreState, error } = useChatStore.getState();
    expect(messages).toHaveLength(1);
    expect(isThinking).toBe(false);
    expect(coreState).toBe('idle');
    expect(error).toBe('Stream failed');
  });

  it('preserves partial assistant content when stream is cancelled', async () => {
    vi.spyOn(chatService, 'streamChatCompletion').mockImplementationOnce(
      async (_payload, callbacks, signal) => {
        callbacks.onChunk?.('Partial ');
        await new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(new ApiClientError('Request was cancelled.', { isCancelled: true }));
          });
        });
      }
    );

    const pending = useChatStore.getState().sendMessage('Cancel stream');
    useChatStore.getState().cancelActiveRequest();
    await pending;

    const { messages, isThinking, coreState, error } = useChatStore.getState();
    expect(messages).toHaveLength(2);
    expect(messages[1].content).toBe('Partial ');
    expect(isThinking).toBe(false);
    expect(coreState).toBe('idle');
    expect(error).toBeNull();
  });

  it('regenerates assistant response without duplicating user message', async () => {
    useChatStore.setState({
      messages: [
        { id: 'user-1', role: 'user', content: 'Hi', timestamp: '2026-12-21T00:00:00Z' },
        {
          id: 'assistant-1',
          role: 'assistant',
          content: 'Old reply',
          timestamp: '2026-12-21T00:00:01Z',
        },
      ],
    });

    vi.spyOn(chatService, 'streamChatCompletion').mockImplementationOnce(
      async (_payload, callbacks) => {
        callbacks.onChunk?.('New reply');
        callbacks.onDone?.({ finishReason: 'stop' });
      }
    );

    await useChatStore.getState().regenerateResponse('assistant-1');

    const { messages } = useChatStore.getState();
    expect(messages).toHaveLength(2);
    expect(messages[0].content).toBe('Hi');
    expect(messages[1].content).toBe('New reply');
  });

  it('retries last request without duplicating user message', async () => {
    useChatStore.setState({
      messages: [
        { id: 'user-1', role: 'user', content: 'Retry me', timestamp: '2026-12-21T00:00:00Z' },
      ],
      error: 'Previous error',
    });

    vi.spyOn(chatService, 'streamChatCompletion').mockImplementationOnce(
      async (_payload, callbacks) => {
        callbacks.onChunk?.('Recovered');
        callbacks.onDone?.({ finishReason: 'stop' });
      }
    );

    await useChatStore.getState().retryLastRequest();

    const { messages, error } = useChatStore.getState();
    expect(messages).toHaveLength(2);
    expect(messages[0].content).toBe('Retry me');
    expect(messages[1].content).toBe('Recovered');
    expect(error).toBeNull();
  });

  it('edits user message, removes obsolete messages, and resends', async () => {
    useChatStore.setState({
      messages: [
        { id: 'user-1', role: 'user', content: 'First', timestamp: '2026-12-21T00:00:00Z' },
        {
          id: 'assistant-1',
          role: 'assistant',
          content: 'Old 1',
          timestamp: '2026-12-21T00:00:01Z',
        },
        { id: 'user-2', role: 'user', content: 'Second', timestamp: '2026-12-21T00:00:02Z' },
      ],
    });

    vi.spyOn(chatService, 'streamChatCompletion').mockImplementationOnce(
      async (_payload, callbacks) => {
        callbacks.onChunk?.('Updated reply');
        callbacks.onDone?.({ finishReason: 'stop' });
      }
    );

    await useChatStore.getState().editAndResendMessage('user-1', 'Edited first');

    const { messages } = useChatStore.getState();
    expect(messages).toHaveLength(2);
    expect(messages[0].content).toBe('Edited first');
    expect(messages[1].content).toBe('Updated reply');
  });
});
