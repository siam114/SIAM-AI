'use client';

import { BookOpen, Compass, Hammer, Lightbulb, Sparkles } from 'lucide-react';
import { NeuralAICore } from '@/features/ai/components/NeuralAICore';
import { SUGGESTED_PROMPTS } from '@/features/chat/mockChat';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

const PROMPT_ICONS = {
  build: Hammer,
  learn: BookOpen,
  solve: Lightbulb,
  explore: Compass,
} as const;

export function WelcomeScreen({ onSelectPrompt }: WelcomeScreenProps) {
  return (
    <div className="flex min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
      <div className="mx-auto my-auto w-full max-w-2xl text-center">
        <div className="mx-auto mb-2 flex justify-center">
          <NeuralAICore state="idle" size={64} className="sm:hidden" />
          <NeuralAICore state="idle" size={72} className="hidden sm:inline-flex xl:hidden" />
          <NeuralAICore state="idle" size={88} className="hidden xl:inline-flex" />
        </div>

        <p className="text-xs font-medium tracking-wider text-primary uppercase">SIAM AI</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-foreground sm:text-2xl xl:text-3xl">
          Hello, Siam.
        </h2>
        <p className="mt-0.5 text-sm font-medium text-foreground/90 sm:text-base xl:text-lg">
          What can I help you with?
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-muted-foreground sm:text-sm">
          Your personal AI workspace. Choose a prompt below or start typing to test the local
          assistant flow.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2 sm:gap-3">
          {SUGGESTED_PROMPTS.map((item) => {
            const Icon = PROMPT_ICONS[item.id as keyof typeof PROMPT_ICONS] ?? Sparkles;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="surface-card group flex items-start gap-3 p-3 text-left transition-colors hover:border-primary/50 hover:bg-accent/60 xl:p-4"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
