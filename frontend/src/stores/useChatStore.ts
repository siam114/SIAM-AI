import { create } from 'zustand';
import { NeuralAICoreState } from '@/features/ai/components/NeuralAICore';
import { generateMockAssistantReply, MOCK_MODELS } from '@/features/chat/mockChat';
import { ChatMessage } from '@/types/chat';

interface ChatState {
  messages: ChatMessage[];
  selectedModelId: string;
  isThinking: boolean;
  coreState: NeuralAICoreState;
  setSelectedModelId: (modelId: string) => void;
  sendMessage: (content: string) => void;
  clearMessages: () => void;
}

let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let respondingTimer: ReturnType<typeof setTimeout> | null = null;

const clearTimers = () => {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  if (respondingTimer) {
    clearTimeout(respondingTimer);
    respondingTimer = null;
  }
};

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  selectedModelId: MOCK_MODELS[0].id,
  isThinking: false,
  coreState: 'idle',
  setSelectedModelId: (modelId) => set({ selectedModelId: modelId }),
  sendMessage: (content) => {
    const trimmed = content.trim();
    if (!trimmed || get().isThinking) {
      return;
    }

    clearTimers();

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const selectedModel = MOCK_MODELS.find((m) => m.id === get().selectedModelId) ?? MOCK_MODELS[0];

    set((state) => ({
      messages: [...state.messages, userMessage],
      isThinking: true,
      coreState: 'thinking',
    }));

    pendingTimer = setTimeout(() => {
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: generateMockAssistantReply(trimmed, selectedModel.name),
        timestamp: new Date().toISOString(),
        modelName: selectedModel.name,
      };

      set((state) => ({
        messages: [...state.messages, assistantMessage],
        isThinking: false,
        coreState: 'responding',
      }));
      pendingTimer = null;

      respondingTimer = setTimeout(() => {
        set({ coreState: 'idle' });
        respondingTimer = null;
      }, 1200);
    }, 650);
  },
  clearMessages: () => {
    clearTimers();
    set({ messages: [], isThinking: false, coreState: 'idle' });
  },
}));
