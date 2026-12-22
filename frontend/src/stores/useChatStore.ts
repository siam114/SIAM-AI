import { create } from 'zustand';
import { MOCK_MODELS } from '@/features/chat/mockChat';
import { NeuralAICoreState } from '@/features/ai/components/NeuralAICore';
import { ApiClientError } from '@/lib/apiClient';
import {
  generateConversationTitle,
  loadConversationsFromStorage,
  saveConversationsToStorage,
} from '@/lib/conversationStorage';
import { sendChatCompletion, streamChatCompletion } from '@/services/chat.service';
import { useAIPreferencesStore } from '@/stores/useAIPreferencesStore';
import { useModelsStore } from '@/stores/useModelsStore';
import { ChatMessage } from '@/types/chat';
import { Conversation } from '@/types/conversation';

interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: ChatMessage[];
  selectedModelId: string;
  isThinking: boolean;
  coreState: NeuralAICoreState;
  error: string | null;
  initConversations: () => void;
  createNewConversation: () => void;
  selectConversation: (conversationId: string) => void;
  renameConversation: (conversationId: string, title: string) => void;
  deleteConversation: (conversationId: string) => void;
  importConversations: (conversationsToImport: Conversation[]) => boolean;
  setSelectedModelId: (modelId: string) => void;
  clearError: () => void;
  cancelActiveRequest: () => void;
  sendMessage: (content: string) => Promise<void>;
  regenerateResponse: (assistantMessageId: string) => Promise<void>;
  retryLastRequest: () => Promise<void>;
  editAndResendMessage: (userMessageId: string, newContent: string) => Promise<void>;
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

const removeEmptyPlaceholder = (messages: ChatMessage[], assistantId: string): ChatMessage[] =>
  messages.filter((m) => !(m.id === assistantId && m.content.length === 0));

const checkModelAvailability = (
  modelId: string,
  set: (partial: Partial<ChatState>) => void
): boolean => {
  const modelsState = useModelsStore.getState();
  if (modelsState.status === 'idle' || modelsState.status === 'loading') {
    set({
      error: 'AI model availability is still loading. Please wait a moment and try again.',
    });
    return false;
  }
  if (modelsState.status === 'error') {
    set({
      error: 'Unable to verify AI model availability. Please retry loading models.',
    });
    return false;
  }
  if (!modelsState.isModelAvailable(modelId)) {
    set({
      error: 'Selected AI model is currently unavailable. Please choose an available model.',
    });
    return false;
  }
  return true;
};

export const useChatStore = create<ChatState>((set, get) => {
  const syncConversation = (messages: ChatMessage[], modelId: string): void => {
    const { conversations, activeConversationId } = get();
    const now = new Date().toISOString();
    const firstUserMsg = messages.find((m) => m.role === 'user')?.content ?? '';

    let nextConversations: Conversation[];
    let nextActiveId = activeConversationId;

    if (activeConversationId && conversations.some((c) => c.id === activeConversationId)) {
      nextConversations = conversations.map((c) => {
        if (c.id !== activeConversationId) {
          return c;
        }
        const shouldAutoTitle =
          !c.isTitleManual && c.title === 'New Chat' && firstUserMsg.length > 0;
        return {
          ...c,
          title: shouldAutoTitle ? generateConversationTitle(firstUserMsg) : c.title,
          messages,
          modelId,
          updatedAt: now,
        };
      });
    } else {
      const newId = `conv-${Date.now()}`;
      nextActiveId = newId;
      const newConv: Conversation = {
        id: newId,
        title: firstUserMsg ? generateConversationTitle(firstUserMsg) : 'New Chat',
        isTitleManual: false,
        messages,
        modelId,
        createdAt: now,
        updatedAt: now,
      };
      nextConversations = [newConv, ...conversations];
    }

    set({ conversations: nextConversations, activeConversationId: nextActiveId });
    saveConversationsToStorage({
      conversations: nextConversations,
      activeConversationId: nextActiveId,
    });
  };

  const runCompletion = async (
    baseMessages: ChatMessage[],
    existingAssistantId?: string
  ): Promise<void> => {
    const selectedModel = MOCK_MODELS.find((m) => m.id === get().selectedModelId) ?? MOCK_MODELS[0];
    if (!checkModelAvailability(selectedModel.id, set)) {
      return;
    }

    clearTimersAndRequests();

    const { temperature, streamingEnabled } = useAIPreferencesStore.getState();
    const conversationHistory = baseMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const controller = new AbortController();
    activeAbortController = controller;

    if (!streamingEnabled) {
      set({
        messages: baseMessages,
        isThinking: true,
        coreState: 'thinking',
        error: null,
      });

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
          id: existingAssistantId ?? `assistant-${Date.now()}`,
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
        syncConversation(get().messages, selectedModel.id);

        respondingTimer = setTimeout(() => {
          set({ coreState: 'idle' });
          respondingTimer = null;
        }, 1200);
      } catch (err) {
        if (activeAbortController === controller) {
          activeAbortController = null;
        }
        const isCancelled = err instanceof ApiClientError && err.isCancelled;
        const errorMessage =
          err instanceof Error ? err.message : 'Unable to complete chat request.';

        set({
          isThinking: false,
          coreState: 'idle',
          error: isCancelled ? null : errorMessage,
        });
      }
      return;
    }

    const assistantId = existingAssistantId ?? `assistant-${Date.now() + 1}`;
    const placeholderMessage: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      modelName: selectedModel.name,
    };

    set({
      messages: [...baseMessages, placeholderMessage],
      isThinking: true,
      coreState: 'thinking',
      error: null,
    });

    try {
      await streamChatCompletion(
        {
          model: selectedModel.id,
          messages: conversationHistory,
          temperature,
        },
        {
          onChunk: (chunkText) => {
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + chunkText } : m
              ),
              coreState: 'responding',
            }));
          },
          onDone: () => {
            if (activeAbortController === controller) {
              activeAbortController = null;
            }
            set({
              isThinking: false,
              coreState: 'responding',
            });
            syncConversation(get().messages, selectedModel.id);
            respondingTimer = setTimeout(() => {
              set({ coreState: 'idle' });
              respondingTimer = null;
            }, 1200);
          },
        },
        controller.signal
      );

      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      if (get().isThinking) {
        set({ isThinking: false, coreState: 'responding' });
      }
    } catch (err) {
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      const isCancelled = err instanceof ApiClientError && err.isCancelled;
      const errorMessage = err instanceof Error ? err.message : 'Unable to complete chat request.';

      set((state) => ({
        messages: removeEmptyPlaceholder(state.messages, assistantId),
        isThinking: false,
        coreState: 'idle',
        error: isCancelled ? null : errorMessage,
      }));
      syncConversation(get().messages, selectedModel.id);
    }
  };

  return {
    conversations: [],
    activeConversationId: null,
    messages: [],
    selectedModelId: MOCK_MODELS[0].id,
    isThinking: false,
    coreState: 'idle',
    error: null,
    initConversations: () => {
      const { conversations, activeConversationId } = loadConversationsFromStorage();
      const activeConv = conversations.find((c) => c.id === activeConversationId);
      set({
        conversations,
        activeConversationId,
        messages: activeConv?.messages ?? [],
        selectedModelId: activeConv?.modelId ?? get().selectedModelId,
      });
    },
    createNewConversation: () => {
      clearTimersAndRequests();
      const now = new Date().toISOString();
      const newConv: Conversation = {
        id: `conv-${Date.now()}`,
        title: 'New Chat',
        isTitleManual: false,
        messages: [],
        modelId: get().selectedModelId,
        createdAt: now,
        updatedAt: now,
      };
      const nextConversations = [newConv, ...get().conversations];
      set({
        conversations: nextConversations,
        activeConversationId: newConv.id,
        messages: [],
        isThinking: false,
        coreState: 'idle',
        error: null,
      });
      saveConversationsToStorage({
        conversations: nextConversations,
        activeConversationId: newConv.id,
      });
    },
    selectConversation: (conversationId) => {
      const target = get().conversations.find((c) => c.id === conversationId);
      if (!target) {
        return;
      }
      clearTimersAndRequests();
      set({
        activeConversationId: target.id,
        messages: target.messages,
        selectedModelId: target.modelId || get().selectedModelId,
        isThinking: false,
        coreState: 'idle',
        error: null,
      });
      saveConversationsToStorage({
        conversations: get().conversations,
        activeConversationId: target.id,
      });
    },
    renameConversation: (conversationId, title) => {
      const trimmed = title.trim();
      if (!trimmed) {
        return;
      }
      const now = new Date().toISOString();
      const nextConversations = get().conversations.map((c) =>
        c.id === conversationId ? { ...c, title: trimmed, isTitleManual: true, updatedAt: now } : c
      );
      set({ conversations: nextConversations });
      saveConversationsToStorage({
        conversations: nextConversations,
        activeConversationId: get().activeConversationId,
      });
    },
    deleteConversation: (conversationId) => {
      const remaining = get().conversations.filter((c) => c.id !== conversationId);
      const isDeletingActive = get().activeConversationId === conversationId;
      if (isDeletingActive) {
        clearTimersAndRequests();
        const nextActive = remaining[0] ?? null;
        set({
          conversations: remaining,
          activeConversationId: nextActive?.id ?? null,
          messages: nextActive?.messages ?? [],
          isThinking: false,
          coreState: 'idle',
          error: null,
        });
        saveConversationsToStorage({
          conversations: remaining,
          activeConversationId: nextActive?.id ?? null,
        });
      } else {
        set({ conversations: remaining });
        saveConversationsToStorage({
          conversations: remaining,
          activeConversationId: get().activeConversationId,
        });
      }
    },
    importConversations: (conversationsToImport) => {
      if (conversationsToImport.length === 0) {
        return true;
      }
      const nextConversations = [...conversationsToImport, ...get().conversations];
      const saved = saveConversationsToStorage({
        conversations: nextConversations,
        activeConversationId: get().activeConversationId,
      });
      if (!saved) {
        return false;
      }
      set({ conversations: nextConversations });
      return true;
    },
    setSelectedModelId: (modelId) => set({ selectedModelId: modelId }),
    clearError: () => set({ error: null }),
    cancelActiveRequest: () => {
      if (activeAbortController) {
        activeAbortController.abort();
        activeAbortController = null;
      }
      set((state) => ({
        messages: state.messages.filter((m) => !(m.role === 'assistant' && m.content.length === 0)),
        isThinking: false,
        coreState: 'idle',
      }));
    },
    sendMessage: async (content) => {
      const trimmed = content.trim();
      if (!trimmed || get().isThinking) {
        return;
      }

      const now = Date.now();
      const userMessage: ChatMessage = {
        id: `user-${now}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date(now).toISOString(),
      };

      await runCompletion([...get().messages, userMessage]);
    },
    regenerateResponse: async (assistantMessageId) => {
      if (get().isThinking) {
        return;
      }

      const { messages } = get();
      const targetIndex = messages.findIndex(
        (m) => m.id === assistantMessageId && m.role === 'assistant'
      );
      if (targetIndex === -1) {
        return;
      }

      const baseMessages = messages.slice(0, targetIndex);
      if (!baseMessages.some((m) => m.role === 'user')) {
        return;
      }

      await runCompletion(baseMessages, assistantMessageId);
    },
    retryLastRequest: async () => {
      if (get().isThinking) {
        return;
      }

      const { messages } = get();
      let lastUserIndex = -1;
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        if (messages[i].role === 'user') {
          lastUserIndex = i;
          break;
        }
      }

      if (lastUserIndex === -1) {
        return;
      }

      const baseMessages = messages.slice(0, lastUserIndex + 1);
      await runCompletion(baseMessages);
    },
    editAndResendMessage: async (userMessageId, newContent) => {
      const trimmed = newContent.trim();
      if (!trimmed || get().isThinking) {
        return;
      }

      const { messages } = get();
      const targetIndex = messages.findIndex((m) => m.id === userMessageId && m.role === 'user');
      if (targetIndex === -1) {
        return;
      }

      const updatedMessages = messages
        .slice(0, targetIndex + 1)
        .map((m, idx) => (idx === targetIndex ? { ...m, content: trimmed } : m));

      await runCompletion(updatedMessages);
    },
    clearMessages: () => {
      clearTimersAndRequests();
      set({
        messages: [],
        isThinking: false,
        coreState: 'idle',
        error: null,
      });
    },
  };
});
