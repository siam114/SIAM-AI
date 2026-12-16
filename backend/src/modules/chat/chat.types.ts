import { AiProviderName } from '../ai/ai.types.js';

export type ChatClientPlatform = 'web' | 'desktop' | 'mobile';

export interface ChatRequest {
  sessionId?: string;
  message: string;
  provider?: AiProviderName;
  model?: string;
  platform?: ChatClientPlatform;
}

export interface ChatResponse {
  sessionId: string;
  reply: string;
  provider: AiProviderName;
  model: string;
  timestamp: string;
}
