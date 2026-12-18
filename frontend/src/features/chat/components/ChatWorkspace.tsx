'use client';

import { MOCK_CONVERSATIONS } from '@/features/chat/mockConversations';
import { useChatStore } from '@/stores/useChatStore';
import { useLayoutStore } from '@/stores/useLayoutStore';
import { ChatHeader } from './ChatHeader';
import { MessageComposer } from './MessageComposer';
import { MessageList } from './MessageList';
import { WelcomeScreen } from './WelcomeScreen';

export function ChatWorkspace() {
  const activeConversationId = useLayoutStore((state) => state.activeConversationId);
  const { messages, selectedModelId, isThinking, coreState, setSelectedModelId, sendMessage } =
    useChatStore();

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

      <MessageComposer disabled={isThinking} onSend={sendMessage} />
    </div>
  );
}
