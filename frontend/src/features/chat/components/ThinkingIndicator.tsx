import { NeuralAICore } from '@/features/ai/components/NeuralAICore';

export function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-3" role="status" aria-live="polite">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
        <NeuralAICore size={22} state="thinking" />
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>SIAM AI is thinking</span>
        <span className="inline-flex gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:150ms]" />
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:300ms]" />
        </span>
      </div>
    </div>
  );
}
