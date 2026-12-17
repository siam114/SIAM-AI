import { create } from 'zustand';
import { generateMockAssistantReply, MOCK_MODELS } from '@/features/chat/mockChat';
import { ChatMessage } from '@/types/chat';

interface ChatState {
  messages: ChatMessage[];
  selectedModelId: string;
  isThinking: boolean;
  setSelectedModelId: (modelId: string) => void;
  sendMessage: (content: string) => void;
  clearMessages: () => void;
}

let pendingTimer: ReturnType<typeof setTimeout> | null = null;

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  selectedModelId: MOCK_MODELS[0].id,
  isThinking: false,
  setSelectedModelId: (modelId) => set({ selectedModelId: modelId }),
  sendMessage: (content) => {
    const trimmed = content.trim();
    if (!trimmed || get().isThinking) {
      return;
    }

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
    }));

    if (pendingTimer) {
      clearTimeout(pendingTimer);
    }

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
      }));
      pendingTimer = null;
    }, 650);
  },
  clearMessages: () => {
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    set({ messages: [], isThinking: false });
  },
}));
