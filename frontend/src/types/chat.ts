export type AIProvider = 'OpenAI' | 'Google';

export interface AIModel {
  id: string;
  name: string;
  provider: AIProvider;
}

export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  modelName?: string;
}
