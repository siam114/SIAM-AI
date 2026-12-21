'use client';

import { X } from 'lucide-react';
import { MOCK_CONVERSATIONS } from '@/features/chat/mockConversations';
import { useChatStore } from '@/stores/useChatStore';
import { useLayoutStore } from '@/stores/useLayoutStore';
import { ChatHeader } from './ChatHeader';
import { MessageComposer } from './MessageComposer';
import { MessageList } from './MessageList';
import { WelcomeScreen } from './WelcomeScreen';

export function ChatWorkspace() {
  const activeConversationId = useLayoutStore((state) => state.activeConversationId);
  const {
    messages,
    selectedModelId,
    isThinking,
    coreState,
    error,
    setSelectedModelId,
    clearError,
    cancelActiveRequest,
    sendMessage,
  } = useChatStore();

  const activeConversation = MOCK_CONVERSATIONS.find((c) => c.id === activeConversationId);
  const headerTitle = activeConversation ? activeConversation.title : 'New Chat';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ChatHeader
        title={headerTitle}
        coreState={coreState}
        selectedModelId={selectedModelId}
        onSelectModel={setSelectedModelId}
      />

      {messages.length === 0 && !isThinking ? (
        <WelcomeScreen onSelectPrompt={sendMessage} />
      ) : (
        <MessageList messages={messages} isThinking={isThinking} />
      )}

      {error && (
        <div className="px-4 sm:px-6">
          <div
            role="alert"
            className="mx-auto mb-2 flex w-full max-w-3xl items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
          >
            <span className="min-w-0 break-words">{error}</span>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="shrink-0 rounded p-0.5 transition-colors hover:bg-destructive/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <MessageComposer
        disabled={isThinking}
        isGenerating={isThinking}
        onSend={sendMessage}
        onStop={cancelActiveRequest}
      />
    </div>
  );
}
