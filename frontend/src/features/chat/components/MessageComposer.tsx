'use client';

import { ArrowUp, Mic, Paperclip, Square } from 'lucide-react';
import { FormEvent, KeyboardEvent, useState } from 'react';

interface MessageComposerProps {
  disabled?: boolean;
  isGenerating?: boolean;
  onSend: (content: string) => void;
  onStop?: () => void;
}

export function MessageComposer({
  disabled = false,
  isGenerating = false,
  onSend,
  onStop,
}: MessageComposerProps) {
  const [value, setValue] = useState('');
  const canSend = value.trim().length > 0 && !disabled;

  const submitMessage = () => {
    if (!canSend) {
      return;
    }
    onSend(value);
    setValue('');
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (((e.ctrlKey || e.metaKey) && e.key === 'Enter') || (e.key === 'Enter' && !e.shiftKey)) {
      e.preventDefault();
      submitMessage();
    }
  };

  return (
    <div className="shrink-0 border-t border-border/60 bg-background px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl">
        <div className="surface-card flex flex-col gap-2 p-3 transition-colors focus-within:border-ring sm:p-3.5">
          <textarea
            rows={2}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message SIAM AI..."
            aria-label="Message SIAM AI"
            className="max-h-40 w-full resize-none bg-transparent px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Attach file (UI only)"
                title="Attach file (coming soon)"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Paperclip className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Voice input (UI only)"
                title="Voice input (coming soon)"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-[11px] text-muted-foreground sm:inline">
                Enter to send · Shift + Enter for new line
              </span>
              {isGenerating && onStop ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop generation"
                  title="Stop generation"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-accent text-foreground transition-colors hover:bg-destructive/20 hover:text-destructive"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!canSend}
                  aria-label="Send message"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
