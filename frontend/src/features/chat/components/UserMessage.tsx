'use client';

import { Check, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import { ChatMessage } from '@/types/chat';

interface UserMessageProps {
  message: ChatMessage;
  isThinking?: boolean;
  onEditAndResend?: (messageId: string, newContent: string) => void;
}

export function UserMessage({ message, isThinking, onEditAndResend }: UserMessageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);

  const handleSave = () => {
    const trimmed = draft.trim();
    if (!trimmed || isThinking || !onEditAndResend) {
      return;
    }
    setIsEditing(false);
    onEditAndResend(message.id, trimmed);
  };

  const handleCancel = () => {
    setDraft(message.content);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex justify-end">
        <div className="w-full max-w-[85%] space-y-2 rounded-2xl border border-border bg-card p-3 sm:max-w-[70%]">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                handleCancel();
              } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSave();
              }
            }}
            rows={3}
            aria-label="Edit message"
            className="w-full resize-none bg-transparent text-sm leading-relaxed text-foreground focus:outline-none"
          />
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Cancel edit"
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              disabled={!draft.trim() || isThinking}
              onClick={handleSave}
              aria-label="Save and resend message"
              className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save &amp; Send</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col items-end gap-1">
      <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-border bg-accent px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground sm:max-w-[70%]">
        {message.content}
      </div>
      {onEditAndResend && (
        <button
          type="button"
          disabled={isThinking}
          onClick={() => {
            setDraft(message.content);
            setIsEditing(true);
          }}
          aria-label="Edit message"
          title="Edit message"
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-muted-foreground opacity-100 transition-opacity hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
          <span>Edit</span>
        </button>
      )}
    </div>
  );
}
