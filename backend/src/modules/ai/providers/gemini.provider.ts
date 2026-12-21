import { GoogleGenAI } from '@google/genai';
import { env } from '../../../config/env.config.js';
import { ApiError } from '../../../utils/ApiError.js';
import { AiProvider, AiProviderRequestOptions, AiStreamChunk } from '../ai.provider.js';
import { getModelConfig } from '../ai.registry.js';
import { AiCompletionRequest, AiCompletionResponse } from '../ai.types.js';
import { createProviderAbortContext, normalizeProviderError } from './provider.utils.js';

export interface GeminiGenerateParams {
  model: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  config?: {
    systemInstruction?: string;
    temperature?: number;
    maxOutputTokens?: number;
    abortSignal?: AbortSignal;
  };
}

export interface GeminiResponseChunk {
  text?: string;
  candidates?: Array<{ finishReason?: string }>;
}

export interface GeminiClientLike {
  models: {
    generateContent: (params: GeminiGenerateParams) => Promise<GeminiResponseChunk>;
    generateContentStream?: (
      params: GeminiGenerateParams
    ) => Promise<AsyncIterable<GeminiResponseChunk>>;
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

  private buildGenerateParams(
    request: AiCompletionRequest,
    providerModelId: string,
    signal: AbortSignal
  ): GeminiGenerateParams {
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

    return {
      model: providerModelId,
      contents,
      config: {
        ...(systemInstructions ? { systemInstruction: systemInstructions } : {}),
        ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
        ...(request.maxTokens !== undefined ? { maxOutputTokens: request.maxTokens } : {}),
        abortSignal: signal,
      },
    };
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

    try {
      const params = this.buildGenerateParams(
        request,
        modelConfig.providerModelId,
        abortContext.signal
      );
      const response = await client.models.generateContent(params);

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

  public async streamCompletion(
    request: AiCompletionRequest,
    onChunk: (chunk: AiStreamChunk) => void | Promise<void>,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse> {
    const modelConfig = getModelConfig(request.model);
    if (!modelConfig || modelConfig.provider !== 'gemini') {
      throw new ApiError(400, `Unsupported Gemini model: ${request.model}`);
    }

    const client = this.getClient();
    if (!client.models.generateContentStream) {
      throw new ApiError(501, 'Gemini streaming is not supported by this client');
    }

    const timeoutMs = options?.timeoutMs ?? env.AI_REQUEST_TIMEOUT_MS;
    const abortContext = createProviderAbortContext(timeoutMs, options?.signal);

    try {
      const params = this.buildGenerateParams(
        request,
        modelConfig.providerModelId,
        abortContext.signal
      );
      const stream = await client.models.generateContentStream(params);

      let fullContent = '';
      let finishReason: string | undefined;

      for await (const part of stream) {
        const text = part.text ?? '';
        const candidateFinish = part.candidates?.[0]?.finishReason;
        if (candidateFinish) {
          finishReason = candidateFinish;
        }
        if (text) {
          fullContent += text;
          await onChunk({ content: text, done: false });
        }
      }

      await onChunk({ content: '', done: true });

      return {
        provider: 'gemini',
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
