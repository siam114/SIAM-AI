import { GoogleGenAI } from '@google/genai';
import { env } from '../../../config/env.config.js';
import { ApiError } from '../../../utils/ApiError.js';
import { AiProvider, AiProviderRequestOptions } from '../ai.provider.js';
import { getModelConfig } from '../ai.registry.js';
import { AiCompletionRequest, AiCompletionResponse } from '../ai.types.js';
import { createProviderAbortContext, normalizeProviderError } from './provider.utils.js';

export interface GeminiClientLike {
  models: {
    generateContent: (params: {
      model: string;
      contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
      config?: {
        systemInstruction?: string;
        temperature?: number;
        maxOutputTokens?: number;
        abortSignal?: AbortSignal;
      };
    }) => Promise<{
      text?: string;
      candidates?: Array<{ finishReason?: string }>;
    }>;
  };
}

export class GeminiProvider implements AiProvider {
  public readonly provider = 'gemini' as const;
  public readonly supportedModels = ['gemini-2.5-flash', 'gemini-2.5-pro'] as const;

  private client: GeminiClientLike | null;

  constructor(injectedClient?: GeminiClientLike) {
    this.client = injectedClient ?? null;
  }

  private getClient(): GeminiClientLike {
    if (this.client) {
      return this.client;
    }
    if (!env.GEMINI_API_KEY) {
      throw new ApiError(503, 'Gemini provider is not configured');
    }
    this.client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }) as unknown as GeminiClientLike;
    return this.client;
  }

  public async generateCompletion(
    request: AiCompletionRequest,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse> {
    const modelConfig = getModelConfig(request.model);
    if (!modelConfig || modelConfig.provider !== 'gemini') {
      throw new ApiError(400, `Unsupported Gemini model: ${request.model}`);
    }

    const client = this.getClient();
    const timeoutMs = options?.timeoutMs ?? env.AI_REQUEST_TIMEOUT_MS;
    const abortContext = createProviderAbortContext(timeoutMs, options?.signal);

    const systemInstructions = request.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');

    const contents = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
        parts: [{ text: m.content }],
      }));

    try {
      const response = await client.models.generateContent({
        model: modelConfig.providerModelId,
        contents,
        config: {
          ...(systemInstructions ? { systemInstruction: systemInstructions } : {}),
          ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
          ...(request.maxTokens !== undefined ? { maxOutputTokens: request.maxTokens } : {}),
          abortSignal: abortContext.signal,
        },
      });

      return {
        provider: 'gemini',
        model: modelConfig.id,
        content: response.text ?? '',
        finishReason: response.candidates?.[0]?.finishReason,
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
