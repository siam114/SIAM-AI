import { AIModel } from '@/types/chat';

export interface AIModelConfig extends AIModel {
  description: string;
}

export const AI_MODELS: AIModelConfig[] = [
  {
    id: 'gpt-4.1',
    name: 'GPT-4.1',
    provider: 'OpenAI',
    description: 'General-purpose OpenAI model option for structured tasks.',
  },
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    provider: 'OpenAI',
    description: 'Versatile OpenAI model option for everyday chat workflows.',
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'Google',
    description: 'Lightweight Google model option suited for quick iterations.',
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'Google',
    description: 'Google model option suited for deeper multi-step reasoning.',
  },
];

export const DEFAULT_AI_MODEL_ID = AI_MODELS[0].id;
