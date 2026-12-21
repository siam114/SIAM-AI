import { describe, expect, it, vi } from 'vitest';
import { GeminiClientLike, GeminiProvider } from '../../modules/ai/providers/gemini.provider.js';
import { OpenAiClientLike, OpenAiProvider } from '../../modules/ai/providers/openai.provider.js';
import { getProvider, getProviderForModel } from '../../modules/ai/providers/provider.factory.js';
import { ApiError } from '../../utils/ApiError.js';

describe('AI Providers (OpenAI & Gemini)', () => {
  it('completes a request via OpenAiProvider with normalized response', async () => {
    const createMock = vi.fn().mockResolvedValue({
      choices: [{ message: { content: 'Hello from GPT' }, finish_reason: 'stop' }],
    });
    const provider = new OpenAiProvider({
      chat: { completions: { create: createMock } },
    });

    const result = await provider.generateCompletion({
      provider: 'openai',
      model: 'gpt-4.1',
      messages: [{ role: 'user', content: 'Hi' }],
      temperature: 0.5,
      maxTokens: 200,
    });

    expect(createMock).toHaveBeenCalledWith(
      {
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hi' }],
        temperature: 0.5,
        max_completion_tokens: 200,
      },
      { signal: expect.any(AbortSignal) }
    );
    expect(result).toEqual({
      provider: 'openai',
      model: 'gpt-4.1',
      content: 'Hello from GPT',
      finishReason: 'stop',
    });

    await provider.generateCompletion({
      provider: 'openai',
      model: 'gpt-4o',
      messages: [{ role: 'user', content: 'No limit' }],
    });
    const secondCallBody = createMock.mock.calls[1][0];
    expect('max_completion_tokens' in secondCallBody).toBe(false);
    expect('max_tokens' in secondCallBody).toBe(false);
  });

  it('completes a request via GeminiProvider and maps system/user/assistant roles', async () => {
    const generateContentMock = vi.fn().mockResolvedValue({
      text: 'Hello from Gemini',
      candidates: [{ finishReason: 'STOP' }],
    });
    const provider = new GeminiProvider({
      models: { generateContent: generateContentMock },
    });

    const result = await provider.generateCompletion({
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      messages: [
        { role: 'system', content: 'Be concise.' },
        { role: 'user', content: 'Hi' },
        { role: 'assistant', content: 'Hello!' },
      ],
      temperature: 0.7,
    });

    expect(generateContentMock).toHaveBeenCalledWith({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [{ text: 'Hi' }] },
        { role: 'model', parts: [{ text: 'Hello!' }] },
      ],
      config: {
        systemInstruction: 'Be concise.',
        temperature: 0.7,
        abortSignal: expect.any(AbortSignal),
      },
    });
    expect(result).toEqual({
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      content: 'Hello from Gemini',
      finishReason: 'STOP',
    });
  });

  it('fails safely when credentials are missing', async () => {
    const openai = new OpenAiProvider();
    await expect(
      openai.generateCompletion({
        provider: 'openai',
        model: 'gpt-4o',
        messages: [{ role: 'user', content: 'Hi' }],
      })
    ).rejects.toMatchObject({ statusCode: 503, message: 'OpenAI provider is not configured' });

    const gemini = new GeminiProvider();
    await expect(
      gemini.generateCompletion({
        provider: 'gemini',
        model: 'gemini-2.5-pro',
        messages: [{ role: 'user', content: 'Hi' }],
      })
    ).rejects.toMatchObject({ statusCode: 503, message: 'Gemini provider is not configured' });
  });

  it('rejects unsupported models safely', async () => {
    const openai = new OpenAiProvider({
      chat: { completions: { create: vi.fn() } },
    });
    await expect(
      openai.generateCompletion({
        provider: 'openai',
        model: 'gemini-2.5-flash',
        messages: [{ role: 'user', content: 'Hi' }],
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    expect(() => getProviderForModel('unknown-model')).toThrow(ApiError);
  });

  it('normalizes invalid credentials, rate limits, and unexpected errors without leaking secrets', async () => {
    const secretLeak = 'sk-mock-secret-should-not-leak';
    const makeFailingOpenAi = (err: unknown) =>
      new OpenAiProvider({
        chat: { completions: { create: vi.fn().mockRejectedValue(err) } },
      } as OpenAiClientLike);

    await expect(
      makeFailingOpenAi({ status: 401, message: `Invalid key ${secretLeak}` }).generateCompletion({
        provider: 'openai',
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hi' }],
      })
    ).rejects.toMatchObject({ statusCode: 502, message: 'AI provider authentication failed' });

    await expect(
      makeFailingOpenAi({ status: 429, message: 'Too many requests' }).generateCompletion({
        provider: 'openai',
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hi' }],
      })
    ).rejects.toMatchObject({ statusCode: 429, message: 'AI provider rate limit exceeded' });

    try {
      await makeFailingOpenAi(new Error(`Boom ${secretLeak}`)).generateCompletion({
        provider: 'openai',
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hi' }],
      });
      expect.unreachable('Expected error');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).statusCode).toBe(502);
      expect((err as ApiError).message).not.toContain(secretLeak);
    }
  });

  it('distinguishes timeout from external AbortSignal cancellation', async () => {
    const slowClient: GeminiClientLike = {
      models: {
        generateContent: ({ config }) =>
          new Promise((_resolve, reject) => {
            const rejectAbort = () => {
              const abortErr = new Error('Aborted');
              abortErr.name = 'AbortError';
              reject(abortErr);
            };
            if (config?.abortSignal?.aborted) {
              rejectAbort();
              return;
            }
            config?.abortSignal?.addEventListener('abort', rejectAbort);
          }),
      },
    };
    const gemini = new GeminiProvider(slowClient);

    await expect(
      gemini.generateCompletion(
        {
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          messages: [{ role: 'user', content: 'Hi' }],
        },
        { timeoutMs: 15 }
      )
    ).rejects.toMatchObject({ statusCode: 504, message: 'AI provider request timed out' });

    const externalController = new AbortController();
    externalController.abort();

    await expect(
      gemini.generateCompletion(
        {
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          messages: [{ role: 'user', content: 'Hi' }],
        },
        { signal: externalController.signal, timeoutMs: 5000 }
      )
    ).rejects.toMatchObject({ statusCode: 499, message: 'AI request was cancelled' });
  });

  it('reuses provider instances via provider.factory', () => {
    expect(getProvider('openai')).toBe(getProviderForModel('gpt-4.1'));
    expect(getProvider('gemini')).toBe(getProviderForModel('gemini-2.5-pro'));
  });

  it('streams chunks via OpenAiProvider and GeminiProvider', async () => {
    async function* openAiStream() {
      yield { choices: [{ delta: { content: 'Hello ' }, finish_reason: null }] };
      yield { choices: [{ delta: { content: 'world' }, finish_reason: 'stop' }] };
    }

    const openai = new OpenAiProvider({
      chat: { completions: { create: vi.fn().mockResolvedValue(openAiStream()) } },
    });

    const openAiChunks: Array<{ content: string; done: boolean }> = [];
    const openAiResult = await openai.streamCompletion(
      {
        provider: 'openai',
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hi' }],
      },
      (chunk) => openAiChunks.push(chunk)
    );

    expect(openAiChunks).toEqual([
      { content: 'Hello ', done: false },
      { content: 'world', done: false },
      { content: '', done: true },
    ]);
    expect(openAiResult).toEqual({
      provider: 'openai',
      model: 'gpt-4.1',
      content: 'Hello world',
      finishReason: 'stop',
    });

    async function* geminiStream() {
      yield { text: 'Hi ', candidates: [] };
      yield { text: 'Siam', candidates: [{ finishReason: 'STOP' }] };
    }

    const gemini = new GeminiProvider({
      models: {
        generateContent: vi.fn(),
        generateContentStream: vi.fn().mockResolvedValue(geminiStream()),
      },
    });

    const geminiChunks: Array<{ content: string; done: boolean }> = [];
    const geminiResult = await gemini.streamCompletion(
      {
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        messages: [{ role: 'user', content: 'Hi' }],
      },
      (chunk) => geminiChunks.push(chunk)
    );

    expect(geminiChunks).toEqual([
      { content: 'Hi ', done: false },
      { content: 'Siam', done: false },
      { content: '', done: true },
    ]);
    expect(geminiResult).toEqual({
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      content: 'Hi Siam',
      finishReason: 'STOP',
    });
  });

  it('enforces timeout during streaming', async () => {
    const slowOpenAi = new OpenAiProvider({
      chat: {
        completions: {
          create: (_body, opts) =>
            new Promise((_resolve, reject) => {
              opts?.signal?.addEventListener('abort', () => {
                const err = new Error('Aborted');
                err.name = 'AbortError';
                reject(err);
              });
            }),
        },
      },
    });

    await expect(
      slowOpenAi.streamCompletion(
        {
          provider: 'openai',
          model: 'gpt-4.1',
          messages: [{ role: 'user', content: 'Hi' }],
        },
        vi.fn(),
        { timeoutMs: 15 }
      )
    ).rejects.toMatchObject({ statusCode: 504, message: 'AI provider request timed out' });
  });
});
