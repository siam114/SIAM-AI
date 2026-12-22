'use client';

import { AlertCircle, Check, ChevronDown, Cpu } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AI_MODELS } from '@/config/aiModels';
import { AiModelInfo } from '@/services/ai.service';
import { useModelsStore } from '@/stores/useModelsStore';

interface ModelSelectorProps {
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
}

const PROVIDER_GROUPS: Array<{ key: 'openai' | 'gemini'; label: string }> = [
  { key: 'openai', label: 'OpenAI' },
  { key: 'gemini', label: 'Google' },
];

export function ModelSelector({ selectedModelId, onSelectModel }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const { models, isLoading, hasLoaded, error, loadModels } = useModelsStore();

  useEffect(() => {
    void loadModels();
  }, [loadModels]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const displayModels: AiModelInfo[] =
    models.length > 0
      ? models
      : AI_MODELS.map((m) => ({
          id: m.id,
          provider: m.provider === 'OpenAI' ? 'openai' : 'gemini',
          displayName: m.name,
          capabilities: { chat: true, streaming: true },
          available: !hasLoaded,
        }));

  useEffect(() => {
    if (!hasLoaded || models.length === 0) {
      return;
    }
    const current = models.find((m) => m.id === selectedModelId);
    if (!current || !current.available) {
      const fallback = models.find((m) => m.available);
      if (fallback && fallback.id !== selectedModelId) {
        onSelectModel(fallback.id);
      }
    }
  }, [hasLoaded, models, selectedModelId, onSelectModel]);

  const selectedModel = displayModels.find((m) => m.id === selectedModelId) ?? displayModels[0];
  const hasAnyAvailable = displayModels.some((m) => m.available);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label="Select AI model"
        className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
      >
        <Cpu className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span className="max-w-[120px] truncate sm:max-w-none">
          {selectedModel?.displayName ?? 'Select model'}
        </span>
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
          className="surface-elevated absolute right-0 z-30 mt-2 w-64 p-1.5"
        >
          {isLoading && (
            <p className="px-2.5 py-1.5 text-xs text-muted-foreground">Loading models...</p>
          )}
          {error && (
            <p className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-destructive">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </p>
          )}
          {hasLoaded && !hasAnyAvailable && (
            <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
              No AI models are currently available. Configure an API key on the backend.
            </p>
          )}
          {PROVIDER_GROUPS.map(({ key, label }) => {
            const groupModels = displayModels.filter((m) => m.provider === key);
            if (groupModels.length === 0) {
              return null;
            }
            return (
              <div key={key} className="py-1">
                <p className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {label}
                </p>
                {groupModels.map((model) => {
                  const isSelected = model.id === selectedModel?.id;
                  const isDisabled = !model.available;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={isDisabled}
                      disabled={isDisabled}
                      title={
                        isDisabled ? `${label} API key is not configured on the backend` : undefined
                      }
                      onClick={() => {
                        if (isDisabled) return;
                        onSelectModel(model.id);
                        setIsOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                        isDisabled
                          ? 'cursor-not-allowed text-muted-foreground/50'
                          : isSelected
                            ? 'bg-accent font-medium text-foreground'
                            : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                      }`}
                    >
                      <span>{model.displayName}</span>
                      {isDisabled ? (
                        <span className="text-[10px] text-muted-foreground/70">Unavailable</span>
                      ) : (
                        isSelected && <Check className="h-3.5 w-3.5 text-primary" />
                      )}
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
