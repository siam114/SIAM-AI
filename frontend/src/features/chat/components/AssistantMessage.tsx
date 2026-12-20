import { Sparkles } from 'lucide-react';
import { ChatMessage } from '@/types/chat';

interface AssistantMessageProps {
  message: ChatMessage;
}

export function AssistantMessage({ message }: AssistantMessageProps) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-foreground">SIAM AI</span>
          {message.modelName && (
            <span className="text-[11px] text-muted-foreground">{message.modelName}</span>
          )}
        </div>
        <div className="prose-ai text-sm break-words whitespace-pre-wrap text-foreground/90">
          {message.content}
        </div>
      </div>
    </div>
  );
}
