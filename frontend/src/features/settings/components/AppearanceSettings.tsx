'use client';

import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { ThemePreference, useThemeStore } from '@/stores/useThemeStore';

interface ThemeOption {
  id: ThemePreference;
  label: string;
  description: string;
  icon: typeof Moon;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dark',
    label: 'Dark',
    description: 'Deep charcoal workspace optimized for low-light focus.',
    icon: Moon,
  },
  {
    id: 'light',
    label: 'Light',
    description: 'Crisp high-contrast surface for bright environments.',
    icon: Sun,
  },
  {
    id: 'system',
    label: 'System',
    description: 'Automatically matches your operating system preference.',
    icon: Monitor,
  },
];

function ThemePreview({ id }: { id: ThemePreference }) {
  if (id === 'dark') {
    return (
      <div className="mb-3 h-16 w-full overflow-hidden rounded-md border border-[#232b3a] bg-[#0b0d12] p-2">
        <div className="flex h-full gap-2">
          <div className="w-6 rounded bg-[#11151d]" />
          <div className="flex flex-1 flex-col justify-between rounded bg-[#11151d] p-1.5">
            <div className="h-1.5 w-10 rounded bg-[#22d3ee]" />
            <div className="h-1.5 w-14 rounded bg-[#232b3a]" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'light') {
    return (
      <div className="mb-3 h-16 w-full overflow-hidden rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-2">
        <div className="flex h-full gap-2">
          <div className="w-6 rounded bg-[#ffffff]" />
          <div className="flex flex-1 flex-col justify-between rounded border border-[#e2e8f0] bg-[#ffffff] p-1.5">
            <div className="h-1.5 w-10 rounded bg-[#0891b2]" />
            <div className="h-1.5 w-14 rounded bg-[#e2e8f0]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-3 flex h-16 w-full overflow-hidden rounded-md border border-border">
      <div className="flex-1 bg-[#0b0d12] p-2">
        <div className="h-full rounded bg-[#11151d] p-1.5">
          <div className="h-1.5 w-6 rounded bg-[#22d3ee]" />
        </div>
      </div>
      <div className="flex-1 bg-[#f8fafc] p-2">
        <div className="h-full rounded border border-[#e2e8f0] bg-[#ffffff] p-1.5">
          <div className="h-1.5 w-6 rounded bg-[#0891b2]" />
        </div>
      </div>
    </div>
  );
}

export function AppearanceSettings() {
  const { theme, resolvedTheme, setTheme } = useThemeStore();

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/60 px-4 py-3">
        <div>
          <p className="text-xs font-medium text-foreground">Active Theme</p>
          <p className="text-[11px] text-muted-foreground">
            {theme === 'system'
              ? `Following system preference (currently ${resolvedTheme})`
              : `Using ${theme} theme`}
          </p>
        </div>
        <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-primary capitalize">
          {theme}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Theme preference"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon;
          const isSelected = theme === option.id;

          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setTheme(option.id)}
              className={`flex flex-col rounded-lg border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-primary bg-accent/60'
                  : 'border-border bg-background/40 hover:bg-accent/40'
              }`}
            >
              <ThemePreview id={option.id} />

              <div className="flex w-full items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      isSelected ? 'text-primary' : 'text-muted-foreground'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-foreground">{option.label}</span>
                </div>
                {isSelected && <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
              </div>

              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
