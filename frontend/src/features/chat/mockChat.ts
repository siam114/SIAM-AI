import { AIModel } from '@/types/chat';

export const MOCK_MODELS: AIModel[] = [
  { id: 'gpt-4.1', name: 'GPT-4.1', provider: 'OpenAI' },
  { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI' },
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'Google' },
  { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'Google' },
];

export interface SuggestedPrompt {
  id: string;
  title: string;
  description: string;
  prompt: string;
}

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: 'build',
    title: 'Build something',
    description: 'Draft an architecture or scaffold a new feature',
    prompt: 'Help me design a clean modular architecture for a personal AI assistant.',
  },
  {
    id: 'learn',
    title: 'Learn something new',
    description: 'Break down a technical concept step by step',
    prompt: 'Explain how Server-Sent Events work for streaming AI responses.',
  },
  {
    id: 'solve',
    title: 'Solve a problem',
    description: 'Debug an issue or compare trade-offs',
    prompt: 'What are the key trade-offs between REST and WebSockets for chat?',
  },
  {
    id: 'explore',
    title: 'Explore an idea',
    description: 'Brainstorm workflows for SIAM AI',
    prompt: 'Brainstorm three practical daily workflows for a JARVIS-style assistant.',
  },
];

/**
 * Generates an explicit local mock assistant response for frontend demonstration only.
 */
export const generateMockAssistantReply = (prompt: string, modelName: string): string => {
  return [
    `[Local Demo Response — ${modelName} (Mock)]`,
    '',
    `You asked: "${prompt}"`,
    '',
    'This is a simulated frontend-only response. No external AI provider or backend API was called.',
  ].join('\n');
};
