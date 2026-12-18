'use client';

import { Check, Cpu } from 'lucide-react';
import { useEffect } from 'react';
import { AI_MODELS } from '@/config/aiModels';
import { ResponseStyle, useAIPreferencesStore } from '@/stores/useAIPreferencesStore';

const RESPONSE_STYLES: Array<{ id: ResponseStyle; label: string; description: string }> = [
  {
    id: 'concise',
    label: 'Concise',
    description: 'Short and direct responses.',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    description: 'A balance of clarity and detail.',
  },
  {
    id: 'detailed',
    label: 'Detailed',
    description: 'More comprehensive explanations.',
  },
];

export function AIPreferencesSettings() {
  const {
    defaultModel,
    responseStyle,
    temperature,
    streamingEnabled,
    initPreferences,
    setDefaultModel,
    setResponseStyle,
    setTemperature,
    setStreamingEnabled,
  } = useAIPreferencesStore();

  useEffect(() => {
    initPreferences();
  }, [initPreferences]);

  const activeModel = AI_MODELS.find((m) => m.id === defaultModel) ?? AI_MODELS[0];

  return (
    <div className="mt-6 space-y-6">
      {/* Default AI Model */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-foreground">Default AI Model</h3>
            <p className="text-[11px] text-muted-foreground">
              Selected default: <span className="font-medium text-primary">{activeModel.name}</span>
            </p>
          </div>
          <span className="rounded-full border border-border bg-background/60 px-2.5 py-0.5 text-[11px] text-muted-foreground">
            Saved locally
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Default AI model"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        >
          {AI_MODELS.map((model) => {
            const isSelected = model.id === activeModel.id;
            return (
              <button
                key={model.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setDefaultModel(model.id)}
                className={`flex flex-col rounded-lg border p-3 text-left transition-colors ${
                  isSelected
                    ? 'border-primary bg-accent/60'
                    : 'border-border bg-background/40 hover:bg-accent/40'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cpu
                      className={`h-3.5 w-3.5 ${
                        isSelected ? 'text-primary' : 'text-muted-foreground'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-foreground">{model.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground">{model.provider}</span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    )}
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  {model.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Response Style */}
      <div className="space-y-3 border-t border-border pt-5">
        <div>
          <h3 className="text-xs font-semibold text-foreground">Response Style</h3>
          <p className="text-[11px] text-muted-foreground">
            Choose how detailed assistant responses should be.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Response style"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
        >
          {RESPONSE_STYLES.map((style) => {
            const isSelected = responseStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setResponseStyle(style.id)}
                className={`flex flex-col rounded-lg border p-3 text-left transition-colors ${
                  isSelected
                    ? 'border-primary bg-accent/60'
                    : 'border-border bg-background/40 hover:bg-accent/40'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">{style.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{style.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Response Behavior */}
      <div className="space-y-4 border-t border-border pt-5">
        <h3 className="text-xs font-semibold text-foreground">Response Behavior</h3>

        {/* Temperature */}
        <div className="rounded-lg border border-border bg-background/40 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="ai-temperature" className="text-xs font-medium text-foreground">
              Temperature
            </label>
            <span className="rounded bg-accent px-2 py-0.5 font-mono text-xs font-medium text-primary">
              {temperature.toFixed(1)}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Controls response randomness (0.0 is more focused, 1.0 is more creative).
          </p>
          <input
            id="ai-temperature"
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={temperature}
            onChange={(e) => setTemperature(Number(e.target.value))}
            className="mt-3 w-full accent-[var(--primary)]"
          />
        </div>

        {/* Streaming Responses */}
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background/40 p-3.5">
          <div>
            <p className="text-xs font-medium text-foreground">Streaming Responses</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Displays assistant responses progressively as they are generated.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={streamingEnabled}
            aria-label="Toggle streaming responses"
            onClick={() => setStreamingEnabled(!streamingEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
              streamingEnabled ? 'border-primary bg-primary' : 'border-border bg-muted'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-background transition-transform ${
                streamingEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
