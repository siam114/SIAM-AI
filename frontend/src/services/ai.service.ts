import { apiClient, ApiSuccessEnvelope } from '@/lib/apiClient';

export interface AiModelInfo {
  id: string;
  provider: 'openai' | 'gemini';
  displayName: string;
  capabilities: {
    chat: boolean;
    streaming: boolean;
  };
  available: boolean;
}

export interface AiModelsResponseData {
  models: AiModelInfo[];
}

export const fetchAiModels = async (signal?: AbortSignal): Promise<AiModelInfo[]> => {
  const response = await apiClient.get<ApiSuccessEnvelope<AiModelsResponseData>>('/ai/models', {
    signal,
  });

  return response.data.data.models;
};
