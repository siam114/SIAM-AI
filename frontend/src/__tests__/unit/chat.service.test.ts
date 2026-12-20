import { describe, expect, it, vi } from 'vitest';
import { apiClient, ApiClientError } from '@/lib/apiClient';
import { sendChatCompletion } from '@/services/chat.service';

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
