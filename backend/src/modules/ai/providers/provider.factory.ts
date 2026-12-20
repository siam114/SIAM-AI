import { ApiError } from '../../../utils/ApiError.js';
import { AiProvider } from '../ai.provider.js';
import { getModelConfig } from '../ai.registry.js';
import { AiProviderName } from '../ai.types.js';
import { GeminiProvider } from './gemini.provider.js';
import { OpenAiProvider } from './openai.provider.js';

const providerInstances: Partial<Record<AiProviderName, AiProvider>> = {};

export const getProvider = (providerName: AiProviderName): AiProvider => {
  if (!providerInstances[providerName]) {
    providerInstances[providerName] =
      providerName === 'openai' ? new OpenAiProvider() : new GeminiProvider();
  }
  return providerInstances[providerName];
};

export const getProviderForModel = (modelId: string): AiProvider => {
  const modelConfig = getModelConfig(modelId);
  if (!modelConfig) {
    throw new ApiError(400, `Unsupported AI model: ${modelId}`);
  }
  return getProvider(modelConfig.provider);
};
