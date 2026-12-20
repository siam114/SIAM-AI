import { AppEnv, env } from '../../config/env.config.js';
import { AiProviderName } from './ai.types.js';

export type SupportedModelId = 'gpt-4.1' | 'gpt-4o' | 'gemini-2.5-flash' | 'gemini-2.5-pro';

export interface ModelCapabilities {
  chat: boolean;
  streaming: boolean;
}

export interface ModelRegistryEntry {
  id: SupportedModelId;
  provider: AiProviderName;
  providerModelId: string;
  displayName: string;
  capabilities: ModelCapabilities;
}

export interface RegisteredModelConfig extends ModelRegistryEntry {
  available: boolean;
}

const MODEL_REGISTRY: Record<SupportedModelId, ModelRegistryEntry> = {
  'gpt-4.1': {
    id: 'gpt-4.1',
    provider: 'openai',
    providerModelId: 'gpt-4.1',
    displayName: 'GPT-4.1',
    capabilities: { chat: true, streaming: true },
  },
  'gpt-4o': {
    id: 'gpt-4o',
    provider: 'openai',
    providerModelId: 'gpt-4o',
    displayName: 'GPT-4o',
    capabilities: { chat: true, streaming: true },
  },
  'gemini-2.5-flash': {
    id: 'gemini-2.5-flash',
    provider: 'gemini',
    providerModelId: 'gemini-2.5-flash',
    displayName: 'Gemini 2.5 Flash',
    capabilities: { chat: true, streaming: true },
  },
  'gemini-2.5-pro': {
    id: 'gemini-2.5-pro',
    provider: 'gemini',
    providerModelId: 'gemini-2.5-pro',
    displayName: 'Gemini 2.5 Pro',
    capabilities: { chat: true, streaming: true },
  },
};

/**
 * Checks whether credentials for the given AI provider are configured without exposing key values.
 */
export const isProviderConfigured = (
  provider: AiProviderName,
  currentEnv: Pick<AppEnv, 'OPENAI_API_KEY' | 'GEMINI_API_KEY'> = env
): boolean => {
  if (provider === 'openai') {
    return Boolean(currentEnv.OPENAI_API_KEY);
  }
  return Boolean(currentEnv.GEMINI_API_KEY);
};

export const isSupportedModel = (modelId: string): modelId is SupportedModelId => {
  return Object.prototype.hasOwnProperty.call(MODEL_REGISTRY, modelId);
};

export const getModelConfig = (
  modelId: string,
  currentEnv: Pick<AppEnv, 'OPENAI_API_KEY' | 'GEMINI_API_KEY'> = env
): RegisteredModelConfig | undefined => {
  if (!isSupportedModel(modelId)) {
    return undefined;
  }

  const entry = MODEL_REGISTRY[modelId];
  return {
    ...entry,
    available: isProviderConfigured(entry.provider, currentEnv),
  };
};

export const getAvailableModels = (
  currentEnv: Pick<AppEnv, 'OPENAI_API_KEY' | 'GEMINI_API_KEY'> = env
): RegisteredModelConfig[] => {
  return (Object.keys(MODEL_REGISTRY) as SupportedModelId[])
    .map((id) => getModelConfig(id, currentEnv))
    .filter((model): model is RegisteredModelConfig => Boolean(model && model.available));
};

export const getAllRegisteredModels = (
  currentEnv: Pick<AppEnv, 'OPENAI_API_KEY' | 'GEMINI_API_KEY'> = env
): RegisteredModelConfig[] => {
  return (Object.keys(MODEL_REGISTRY) as SupportedModelId[]).map((id) => ({
    ...MODEL_REGISTRY[id],
    available: isProviderConfigured(MODEL_REGISTRY[id].provider, currentEnv),
  }));
};
