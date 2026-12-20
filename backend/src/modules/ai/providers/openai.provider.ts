import OpenAI from 'openai';
import { env } from '../../../config/env.config.js';
import { ApiError } from '../../../utils/ApiError.js';
import { AiProvider, AiProviderRequestOptions } from '../ai.provider.js';
import { getModelConfig } from '../ai.registry.js';
import { AiCompletionRequest, AiCompletionResponse } from '../ai.types.js';
import { createProviderAbortContext, normalizeProviderError } from './provider.utils.js';

export interface OpenAiClientLike {
  chat: {
    completions: {
      create: (
        body: {
          model: string;
          messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
          temperature?: number;
          max_completion_tokens?: number;
        },
        options?: { signal?: AbortSignal }
      ) => Promise<{
        choices: Array<{
          message?: { content?: string | null };
          finish_reason?: string | null;
        }>;
      }>;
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
      const response = await client.chat.completions.create(
        {
          model: modelConfig.providerModelId,
          messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
          ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
          ...(request.maxTokens !== undefined ? { max_completion_tokens: request.maxTokens } : {}),
        },
        { signal: abortContext.signal }
      );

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

  public async streamCompletion(): Promise<AiCompletionResponse> {
    throw new ApiError(501, 'Streaming is not implemented yet');
  }
}
