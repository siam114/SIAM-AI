import { ChatMessage as ChatMessageType } from '@/types/chat';
import { AssistantMessage } from './AssistantMessage';
import { UserMessage } from './UserMessage';

interface ChatMessageProps {
  message: ChatMessageType;
  isThinking?: boolean;
  onRegenerate?: (messageId: string) => void;
  onEditAndResend?: (messageId: string, newContent: string) => void;
}

export function ChatMessage({
  message,
  isThinking,
  onRegenerate,
  onEditAndResend,
}: ChatMessageProps) {
  if (message.role === 'user') {
    return (
      <UserMessage message={message} isThinking={isThinking} onEditAndResend={onEditAndResend} />
    );
  }

  return <AssistantMessage message={message} isThinking={isThinking} onRegenerate={onRegenerate} />;
}
