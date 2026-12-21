import OpenAI from 'openai';
import { env } from '../../../config/env.config.js';
import { ApiError } from '../../../utils/ApiError.js';
import { AiProvider, AiProviderRequestOptions, AiStreamChunk } from '../ai.provider.js';
import { getModelConfig } from '../ai.registry.js';
import { AiCompletionRequest, AiCompletionResponse } from '../ai.types.js';
import { createProviderAbortContext, normalizeProviderError } from './provider.utils.js';

export interface OpenAiStreamChunk {
  choices: Array<{
    delta?: { content?: string | null };
    finish_reason?: string | null;
  }>;
}

export interface OpenAiClientLike {
  chat: {
    completions: {
      create: (
        body: {
          model: string;
          messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
          temperature?: number;
          max_completion_tokens?: number;
          stream?: boolean;
        },
        options?: { signal?: AbortSignal }
      ) => Promise<
        | {
            choices: Array<{
              message?: { content?: string | null };
              finish_reason?: string | null;
            }>;
          }
        | AsyncIterable<OpenAiStreamChunk>
      >;
    };
  };
}

export class OpenAiProvider implements AiProvider {
  public readonly provider = 'openai' as const;
  public readonly supportedModels = ['gpt-4.1', 'gpt-4o'] as const;

  private client: OpenAiClientLike | null;

  constructor(injectedClient?: OpenAiClientLike) {
    this.client = injectedClient ?? null;
  }

  private getClient(): OpenAiClientLike {
    if (this.client) {
      return this.client;
    }
    if (!env.OPENAI_API_KEY) {
      throw new ApiError(503, 'OpenAI provider is not configured');
    }
    this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY }) as unknown as OpenAiClientLike;
    return this.client;
  }

  public async generateCompletion(
    request: AiCompletionRequest,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse> {
    const modelConfig = getModelConfig(request.model);
    if (!modelConfig || modelConfig.provider !== 'openai') {
      throw new ApiError(400, `Unsupported OpenAI model: ${request.model}`);
    }

    const client = this.getClient();
    const timeoutMs = options?.timeoutMs ?? env.AI_REQUEST_TIMEOUT_MS;
    const abortContext = createProviderAbortContext(timeoutMs, options?.signal);

    try {
      const response = (await client.chat.completions.create(
        {
          model: modelConfig.providerModelId,
          messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
          ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
          ...(request.maxTokens !== undefined ? { max_completion_tokens: request.maxTokens } : {}),
        },
        { signal: abortContext.signal }
      )) as {
        choices: Array<{
          message?: { content?: string | null };
          finish_reason?: string | null;
        }>;
      };

      const firstChoice = response.choices[0];
      return {
        provider: 'openai',
        model: modelConfig.id,
        content: firstChoice?.message?.content ?? '',
        finishReason: firstChoice?.finish_reason ?? undefined,
      };
    } catch (error) {
      throw normalizeProviderError(error, abortContext);
    } finally {
      abortContext.cleanup();
    }
  }

  public async streamCompletion(
    request: AiCompletionRequest,
    onChunk: (chunk: AiStreamChunk) => void | Promise<void>,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse> {
    const modelConfig = getModelConfig(request.model);
    if (!modelConfig || modelConfig.provider !== 'openai') {
      throw new ApiError(400, `Unsupported OpenAI model: ${request.model}`);
    }

    const client = this.getClient();
    const timeoutMs = options?.timeoutMs ?? env.AI_REQUEST_TIMEOUT_MS;
    const abortContext = createProviderAbortContext(timeoutMs, options?.signal);

    try {
      const stream = (await client.chat.completions.create(
        {
          model: modelConfig.providerModelId,
          messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
          ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
          ...(request.maxTokens !== undefined ? { max_completion_tokens: request.maxTokens } : {}),
          stream: true,
        },
        { signal: abortContext.signal }
      )) as AsyncIterable<OpenAiStreamChunk>;

      let fullContent = '';
      let finishReason: string | undefined;

      for await (const part of stream) {
        const choice = part.choices[0];
        const delta = choice?.delta?.content ?? '';
        if (choice?.finish_reason) {
          finishReason = choice.finish_reason;
        }
        if (delta) {
          fullContent += delta;
          await onChunk({ content: delta, done: false });
        }
      }

      await onChunk({ content: '', done: true });

      return {
        provider: 'openai',
        model: modelConfig.id,
        content: fullContent,
        finishReason,
      };
    } catch (error) {
      throw normalizeProviderError(error, abortContext);
    } finally {
      abortContext.cleanup();
    }
  }
}
