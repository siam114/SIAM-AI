import { apiClient, ApiSuccessEnvelope } from '@/lib/apiClient';
import { MessageRole } from '@/types/chat';

export interface ChatCompletionRequestPayload {
  model: string;
  messages: Array<{
    role: MessageRole;
    content: string;
  }>;
  temperature?: number;
}

export interface ChatCompletionResponseData {
  provider: 'openai' | 'gemini';
  model: string;
  content: string;
  finishReason?: string;
}

export const sendChatCompletion = async (
  payload: ChatCompletionRequestPayload,
  signal?: AbortSignal
): Promise<ChatCompletionResponseData> => {
  const response = await apiClient.post<ApiSuccessEnvelope<ChatCompletionResponseData>>(
    '/chat',
    payload,
    { signal }
  );

  return response.data.data;
};
