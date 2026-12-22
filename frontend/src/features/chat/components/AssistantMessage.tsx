'use client';

import { Check, Copy, RotateCcw } from 'lucide-react';
import { NeuralAICore } from '@/features/ai/components/NeuralAICore';
import { useEffect, useRef, useState } from 'react';
import { ChatMessage } from '@/types/chat';

interface AssistantMessageProps {
  message: ChatMessage;
  isThinking?: boolean;
  onRegenerate?: (messageId: string) => void;
}

export function AssistantMessage({ message, isThinking, onRegenerate }: AssistantMessageProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!message.content || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2000);
    } catch {
      // Ignore clipboard permission errors gracefully
    }
  };

  return (
    <div className="group flex items-start gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
        <NeuralAICore size={22} state="idle" />
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-foreground">SIAM AI</span>
          {message.modelName && (
            <span className="text-[11px] text-muted-foreground">{message.modelName}</span>
          )}
        </div>
        <div className="prose-ai text-sm break-words whitespace-pre-wrap text-foreground/90">
          {message.content}
        </div>
        {message.content.length > 0 && (
          <div className="flex items-center gap-1 pt-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? 'Copied response' : 'Copy response'}
              title={copied ? 'Copied' : 'Copy response'}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-primary" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {onRegenerate && (
              <button
                type="button"
                disabled={isThinking}
                onClick={() => onRegenerate(message.id)}
                aria-label="Regenerate response"
                title="Regenerate response"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
