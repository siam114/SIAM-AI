import { ApiError } from '../../utils/ApiError.js';
import { AiProvider, AiProviderRequestOptions } from './ai.provider.js';
import { getModelConfig } from './ai.registry.js';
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

  public async generateCompletion(
    input: GenerateChatCompletionInput,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse> {
    const modelConfig = getModelConfig(input.model);
    if (!modelConfig) {
      throw new ApiError(400, `Unsupported AI model: ${input.model}`);
    }

    if (!modelConfig.available) {
      const label = modelConfig.provider === 'openai' ? 'OpenAI' : 'Gemini';
      throw new ApiError(503, `${label} provider is not configured`);
    }

    const provider = this.resolveProvider(modelConfig.provider);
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
}

export const aiService = new AiService();
