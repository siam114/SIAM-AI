'use client';

import { Check, ChevronDown, Cpu } from 'lucide-react';
import { useState } from 'react';
import { MOCK_MODELS } from '@/features/chat/mockChat';
import { AIProvider } from '@/types/chat';

interface ModelSelectorProps {
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
}

const PROVIDERS: AIProvider[] = ['OpenAI', 'Google'];

export function ModelSelector({ selectedModelId, onSelectModel }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedModel = MOCK_MODELS.find((m) => m.id === selectedModelId) ?? MOCK_MODELS[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label="Select AI model"
        className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
      >
        <Cpu className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span className="max-w-[120px] truncate sm:max-w-none">{selectedModel.name}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Available AI models"
          className="surface-elevated absolute right-0 z-30 mt-2 w-56 p-1.5"
        >
          {PROVIDERS.map((provider) => {
            const models = MOCK_MODELS.filter((m) => m.provider === provider);
            return (
              <div key={provider} className="py-1">
                <p className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {provider}
                </p>
                {models.map((model) => {
                  const isSelected = model.id === selectedModel.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSelectModel(model.id);
                        setIsOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                        isSelected
                          ? 'bg-accent font-medium text-foreground'
                          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                      }`}
                    >
                      <span>{model.name}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
