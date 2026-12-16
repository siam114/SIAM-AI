export type AiProviderName = 'openai' | 'gemini';

export type AiRole = 'system' | 'user' | 'assistant';

export interface AiMessage {
  role: AiRole;
  content: string;
}

export interface AiCompletionRequest {
  provider: AiProviderName;
  model: string;
  messages: AiMessage[];
  temperature?: number;
  maxTokens?: number;
}

export interface AiCompletionResponse {
  provider: AiProviderName;
  model: string;
  content: string;
  finishReason?: string;
}
