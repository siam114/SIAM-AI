import { ChatMessage } from '@/types/chat';

interface UserMessageProps {
  message: ChatMessage;
}

export function UserMessage({ message }: UserMessageProps) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-border bg-accent px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground sm:max-w-[70%]">
        {message.content}
      </div>
    </div>
  );
}
