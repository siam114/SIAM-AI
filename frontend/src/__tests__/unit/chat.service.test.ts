import { describe, expect, it, vi } from 'vitest';
import { apiClient, ApiClientError } from '@/lib/apiClient';
import { sendChatCompletion, streamChatCompletion } from '@/services/chat.service';

describe('chat.service sendChatCompletion', () => {
  it('posts to /chat with model, messages, temperature, and AbortSignal', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        message: 'Chat completion generated',
        data: {
          provider: 'openai',
          model: 'gpt-4.1',
          content: 'Hello from backend',
          finishReason: 'stop',
        },
      },
    });

    const controller = new AbortController();
    const result = await sendChatCompletion(
      {
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hello' }],
        temperature: 0.7,
      },
      controller.signal
    );

    expect(postSpy).toHaveBeenCalledWith(
      '/chat',
      {
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hello' }],
        temperature: 0.7,
      },
      { signal: controller.signal }
    );
    expect(result).toEqual({
      provider: 'openai',
      model: 'gpt-4.1',
      content: 'Hello from backend',
      finishReason: 'stop',
    });
  });

  it('propagates normalized API errors', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValueOnce(
      new ApiClientError('Too many requests. Please wait a moment and try again.', {
        statusCode: 429,
      })
    );

    await expect(
      sendChatCompletion({
        model: 'gemini-2.5-flash',
        messages: [{ role: 'user', content: 'Hi' }],
      })
    ).rejects.toMatchObject({
      statusCode: 429,
      message: 'Too many requests. Please wait a moment and try again.',
    });
  });
});

function createSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

describe('chat.service streamChatCompletion', () => {
  it('streams start, chunk, and done events from /chat/stream', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        createSseStream([
          'event: start\ndata: {"model":"gpt-4.1"}\n\n',
          'event: chunk\ndata: {"content":"Hello "}\n\n',
          'event: chunk\ndata: {"content":"world"}\n\n',
          'event: done\ndata: {"model":"gpt-4.1","finishReason":"stop"}\n\n',
        ]),
        {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        }
      )
    );

    const onStart = vi.fn();
    const onChunk = vi.fn();
    const onDone = vi.fn();
    const onError = vi.fn();

    await streamChatCompletion(
      {
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hi' }],
        temperature: 0.7,
      },
      { onStart, onChunk, onDone, onError }
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/chat\/stream$/),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      })
    );
    expect(onStart).toHaveBeenCalledWith({ model: 'gpt-4.1' });
    expect(onChunk).toHaveBeenNthCalledWith(1, 'Hello ');
    expect(onChunk).toHaveBeenNthCalledWith(2, 'world');
    expect(onDone).toHaveBeenCalledWith({ finishReason: 'stop' });
    expect(onError).not.toHaveBeenCalled();
  });

  it('throws ApiClientError on non-2xx HTTP responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          message: 'Too many requests',
        }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    );

    await expect(
      streamChatCompletion(
        {
          model: 'gpt-4.1',
          messages: [{ role: 'user', content: 'Hi' }],
        },
        {}
      )
    ).rejects.toMatchObject({
      statusCode: 429,
      message: 'Too many requests',
    });
  });

  it('handles SSE error events', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(createSseStream(['event: error\ndata: {"message":"Provider timeout"}\n\n']), {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })
    );

    const onError = vi.fn();
    await expect(
      streamChatCompletion(
        {
          model: 'gpt-4.1',
          messages: [{ role: 'user', content: 'Hi' }],
        },
        { onError }
      )
    ).rejects.toMatchObject({
      message: 'Provider timeout',
    });
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Provider timeout',
      })
    );
  });

  it('rejects with isCancelled when aborted via AbortSignal', async () => {
    const controller = new AbortController();
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(
      new DOMException('The operation was aborted.', 'AbortError')
    );

    controller.abort();

    await expect(
      streamChatCompletion(
        {
          model: 'gpt-4.1',
          messages: [{ role: 'user', content: 'Hi' }],
        },
        {},
        controller.signal
      )
    ).rejects.toMatchObject({
      isCancelled: true,
    });
  });
});
