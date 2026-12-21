import { ApiError } from '../../utils/ApiError.js';
import { AiProvider, AiProviderRequestOptions, AiStreamChunk } from './ai.provider.js';
import { getModelConfig, RegisteredModelConfig } from './ai.registry.js';
import { AiCompletionResponse, AiMessage, AiProviderName } from './ai.types.js';
import { getProvider } from './providers/provider.factory.js';

export interface GenerateChatCompletionInput {
  model: string;
  messages: AiMessage[];
  temperature?: number;
  maxTokens?: number;
}

export type ProviderResolver = (providerName: AiProviderName) => AiProvider;

/**
 * Central AI orchestration service resolving models, verifying provider availability,
 * and delegating completion requests to the appropriate provider adapter.
 */
export class AiService {
  private readonly resolveProvider: ProviderResolver;

  constructor(resolveProvider: ProviderResolver = getProvider) {
    this.resolveProvider = resolveProvider;
  }

  private resolveModelAndProvider(modelId: string): {
    modelConfig: RegisteredModelConfig;
    provider: AiProvider;
  } {
    const modelConfig = getModelConfig(modelId);
    if (!modelConfig) {
      throw new ApiError(400, `Unsupported AI model: ${modelId}`);
    }

    if (!modelConfig.available) {
      const label = modelConfig.provider === 'openai' ? 'OpenAI' : 'Gemini';
      throw new ApiError(503, `${label} provider is not configured`);
    }

    return {
      modelConfig,
      provider: this.resolveProvider(modelConfig.provider),
    };
  }

  public async generateCompletion(
    input: GenerateChatCompletionInput,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse> {
    const { modelConfig, provider } = this.resolveModelAndProvider(input.model);

    return provider.generateCompletion(
      {
        provider: modelConfig.provider,
        model: modelConfig.id,
        messages: input.messages,
        temperature: input.temperature,
        maxTokens: input.maxTokens,
      },
      options
    );
  }

  public async streamCompletion(
    input: GenerateChatCompletionInput,
    onChunk: (chunk: AiStreamChunk) => void | Promise<void>,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse> {
    const { modelConfig, provider } = this.resolveModelAndProvider(input.model);

    return provider.streamCompletion(
      {
        provider: modelConfig.provider,
        model: modelConfig.id,
        messages: input.messages,
        temperature: input.temperature,
        maxTokens: input.maxTokens,
      },
      onChunk,
      options
    );
  }
}

export const aiService = new AiService();
