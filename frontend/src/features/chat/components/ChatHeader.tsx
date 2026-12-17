'use client';

import { ModelSelector } from './ModelSelector';

interface ChatHeaderProps {
  title: string;
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
}

export function ChatHeader({ title, selectedModelId, onSelectModel }: ChatHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <h1 className="truncate text-sm font-semibold text-foreground">{title}</h1>
        <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          AI Ready
        </span>
      </div>

      <ModelSelector selectedModelId={selectedModelId} onSelectModel={onSelectModel} />
    </header>
  );
}
