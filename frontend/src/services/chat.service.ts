import { frontendEnv } from '@/config/env';
import { apiClient, ApiClientError, ApiSuccessEnvelope } from '@/lib/apiClient';
import { createSseParser } from '@/lib/sseParser';
import { MessageRole } from '@/types/chat';

export interface ChatCompletionRequestPayload {
  model: string;
  messages: Array<{
    role: MessageRole;
    content: string;
  }>;
  temperature?: number;
}

export interface ChatCompletionResponseData {
  provider: 'openai' | 'gemini';
  model: string;
  content: string;
  finishReason?: string;
}

export interface ChatStreamCallbacks {
  onStart?: (data: { model?: string }) => void;
  onChunk?: (content: string) => void;
  onDone?: (data: { finishReason?: string }) => void;
  onError?: (error: ApiClientError) => void;
}

export const sendChatCompletion = async (
  payload: ChatCompletionRequestPayload,
  signal?: AbortSignal
): Promise<ChatCompletionResponseData> => {
  const response = await apiClient.post<ApiSuccessEnvelope<ChatCompletionResponseData>>(
    '/chat',
    payload,
    { signal }
  );

  return response.data.data;
};

export const streamChatCompletion = async (
  payload: ChatCompletionRequestPayload,
  callbacks: ChatStreamCallbacks,
  signal?: AbortSignal
): Promise<void> => {
  let response: Response;
  try {
    response = await fetch(`${frontendEnv.apiBaseUrl}/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
      throw new ApiClientError('Request was cancelled.', { isCancelled: true });
    }
    throw new ApiClientError(
      'Unable to reach the SIAM AI backend. Please ensure the server is running.',
      { isNetworkError: true }
    );
  }

  if (!response.ok) {
    let message = 'Streaming request failed.';
    try {
      const errorBody = (await response.json()) as { message?: unknown };
      if (typeof errorBody?.message === 'string' && response.status < 500) {
        message = errorBody.message;
      } else if (response.status === 429) {
        message = 'Too many requests. Please wait a moment and try again.';
      } else if (response.status === 503) {
        message =
          typeof errorBody?.message === 'string'
            ? errorBody.message
            : 'AI service is temporarily unavailable.';
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new ApiClientError(message, { statusCode: response.status });
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream') || !response.body) {
    throw new ApiClientError('Invalid streaming response from server.', { statusCode: 502 });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let receivedDone = false;
  let streamError: ApiClientError | null = null;

  const parser = createSseParser((sseEvent) => {
    const dataObj =
      typeof sseEvent.data === 'object' && sseEvent.data !== null
        ? (sseEvent.data as Record<string, unknown>)
        : {};

    if (sseEvent.event === 'start') {
      callbacks.onStart?.({
        model: typeof dataObj.model === 'string' ? dataObj.model : undefined,
      });
    } else if (sseEvent.event === 'chunk') {
      if (typeof dataObj.content === 'string' && dataObj.content.length > 0) {
        callbacks.onChunk?.(dataObj.content);
      }
    } else if (sseEvent.event === 'done') {
      receivedDone = true;
      callbacks.onDone?.({
        finishReason: typeof dataObj.finishReason === 'string' ? dataObj.finishReason : undefined,
      });
    } else if (sseEvent.event === 'error') {
      const msg =
        typeof dataObj.message === 'string'
          ? dataObj.message
          : 'AI provider temporarily unavailable.';
      streamError = new ApiClientError(msg, { statusCode: 502 });
    }
  });

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      parser.feed(decoder.decode(value, { stream: true }));
      if (streamError) {
        break;
      }
    }
    const remaining = decoder.decode();
    if (remaining) {
      parser.feed(remaining);
    }
    parser.flush();
  } catch (err) {
    if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
      throw new ApiClientError('Request was cancelled.', { isCancelled: true });
    }
    throw new ApiClientError('Stream connection interrupted.', { isNetworkError: true });
  } finally {
    reader.releaseLock();
  }

  if (streamError) {
    callbacks.onError?.(streamError);
    throw streamError;
  }

  if (!receivedDone && !signal?.aborted) {
    const unexpectedErr = new ApiClientError('Stream terminated unexpectedly.', {
      statusCode: 502,
    });
    callbacks.onError?.(unexpectedErr);
    throw unexpectedErr;
  }
};
