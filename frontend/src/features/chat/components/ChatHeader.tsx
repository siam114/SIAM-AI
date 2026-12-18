'use client';

import { NeuralAICore, NeuralAICoreState } from '@/features/ai/components/NeuralAICore';
import { ModelSelector } from './ModelSelector';

interface ChatHeaderProps {
  title: string;
  coreState: NeuralAICoreState;
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
}

const STATE_LABELS: Record<NeuralAICoreState, string> = {
  idle: 'AI Ready',
  thinking: 'Thinking...',
  listening: 'Listening...',
  responding: 'Responding...',
};

export function ChatHeader({ title, coreState, selectedModelId, onSelectModel }: ChatHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <h1 className="truncate text-sm font-semibold text-foreground">{title}</h1>
        <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground sm:inline-flex">
          <NeuralAICore state={coreState} size={18} />
          <span>{STATE_LABELS[coreState]}</span>
        </span>
      </div>

      <ModelSelector selectedModelId={selectedModelId} onSelectModel={onSelectModel} />
    </header>
  );
}
