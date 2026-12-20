import { create } from 'zustand';
import { MOCK_MODELS } from '@/features/chat/mockChat';
import { NeuralAICoreState } from '@/features/ai/components/NeuralAICore';
import { ApiClientError } from '@/lib/apiClient';
import { sendChatCompletion } from '@/services/chat.service';
import { useAIPreferencesStore } from '@/stores/useAIPreferencesStore';
import { ChatMessage } from '@/types/chat';

interface ChatState {
  messages: ChatMessage[];
  selectedModelId: string;
  isThinking: boolean;
  coreState: NeuralAICoreState;
  error: string | null;
  setSelectedModelId: (modelId: string) => void;
  clearError: () => void;
  cancelActiveRequest: () => void;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
}

let activeAbortController: AbortController | null = null;
let respondingTimer: ReturnType<typeof setTimeout> | null = null;

const clearTimersAndRequests = () => {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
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
  error: null,
  setSelectedModelId: (modelId) => set({ selectedModelId: modelId }),
  clearError: () => set({ error: null }),
  cancelActiveRequest: () => {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    set({ isThinking: false, coreState: 'idle' });
  },
  sendMessage: async (content) => {
    const trimmed = content.trim();
    if (!trimmed || get().isThinking) {
      return;
    }

    clearTimersAndRequests();

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const selectedModel = MOCK_MODELS.find((m) => m.id === get().selectedModelId) ?? MOCK_MODELS[0];
    const temperature = useAIPreferencesStore.getState().temperature;
    const conversationHistory = [...get().messages, userMessage].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const controller = new AbortController();
    activeAbortController = controller;

    set((state) => ({
      messages: [...state.messages, userMessage],
      isThinking: true,
      coreState: 'thinking',
      error: null,
    }));

    try {
      const result = await sendChatCompletion(
        {
          model: selectedModel.id,
          messages: conversationHistory,
          temperature,
        },
        controller.signal
      );

      if (activeAbortController === controller) {
        activeAbortController = null;
      }

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: result.content,
        timestamp: new Date().toISOString(),
        modelName: selectedModel.name,
      };

      set((state) => ({
        messages: [...state.messages, assistantMessage],
        isThinking: false,
        coreState: 'responding',
      }));

      respondingTimer = setTimeout(() => {
        set({ coreState: 'idle' });
        respondingTimer = null;
      }, 1200);
    } catch (err) {
      if (activeAbortController === controller) {
        activeAbortController = null;
      }

      const isCancelled = err instanceof ApiClientError && err.isCancelled;
      const errorMessage = err instanceof Error ? err.message : 'Unable to complete chat request.';

      set({
        isThinking: false,
        coreState: 'idle',
        error: isCancelled ? null : errorMessage,
      });
    }
  },
  clearMessages: () => {
    clearTimersAndRequests();
    set({ messages: [], isThinking: false, coreState: 'idle', error: null });
  },
}));
