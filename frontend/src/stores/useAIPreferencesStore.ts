import { create } from 'zustand';
import { AI_MODELS, DEFAULT_AI_MODEL_ID } from '@/config/aiModels';

export type ResponseStyle = 'concise' | 'balanced' | 'detailed';

export const AI_PREFERENCES_STORAGE_KEY = 'siam-ai-preferences';

export interface AIPreferencesData {
  defaultModel: string;
  responseStyle: ResponseStyle;
  temperature: number;
  streamingEnabled: boolean;
}

const DEFAULT_PREFERENCES: AIPreferencesData = {
  defaultModel: DEFAULT_AI_MODEL_ID,
  responseStyle: 'balanced',
  temperature: 0.7,
  streamingEnabled: true,
};

const isValidModel = (value: unknown): value is string =>
  typeof value === 'string' && AI_MODELS.some((m) => m.id === value);

const isValidResponseStyle = (value: unknown): value is ResponseStyle =>
  value === 'concise' || value === 'balanced' || value === 'detailed';

const clampTemperature = (value: unknown): number => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_PREFERENCES.temperature;
  }
  const clamped = Math.min(1, Math.max(0, value));
  return Math.round(clamped * 10) / 10;
};

export const getStoredAIPreferences = (): AIPreferencesData => {
  if (typeof window === 'undefined') {
    return DEFAULT_PREFERENCES;
  }

  try {
    const raw = window.localStorage.getItem(AI_PREFERENCES_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PREFERENCES;
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_PREFERENCES;
    }

    const record = parsed as Record<string, unknown>;
    return {
      defaultModel: isValidModel(record.defaultModel)
        ? record.defaultModel
        : DEFAULT_PREFERENCES.defaultModel,
      responseStyle: isValidResponseStyle(record.responseStyle)
        ? record.responseStyle
        : DEFAULT_PREFERENCES.responseStyle,
      temperature: clampTemperature(record.temperature),
      streamingEnabled:
        typeof record.streamingEnabled === 'boolean'
          ? record.streamingEnabled
          : DEFAULT_PREFERENCES.streamingEnabled,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
};

const persistPreferences = (data: AIPreferencesData): void => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(AI_PREFERENCES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage write errors in restricted contexts
  }
};

interface AIPreferencesState extends AIPreferencesData {
  initPreferences: () => void;
  setDefaultModel: (modelId: string) => void;
  setResponseStyle: (style: ResponseStyle) => void;
  setTemperature: (temperature: number) => void;
  setStreamingEnabled: (enabled: boolean) => void;
}

export const useAIPreferencesStore = create<AIPreferencesState>((set, get) => ({
  ...DEFAULT_PREFERENCES,
  initPreferences: () => {
    const stored = getStoredAIPreferences();
    set(stored);
  },
  setDefaultModel: (modelId) => {
    if (!isValidModel(modelId)) {
      return;
    }
    const next: AIPreferencesData = {
      defaultModel: modelId,
      responseStyle: get().responseStyle,
      temperature: get().temperature,
      streamingEnabled: get().streamingEnabled,
    };
    persistPreferences(next);
    set({ defaultModel: modelId });
  },
  setResponseStyle: (responseStyle) => {
    const next: AIPreferencesData = {
      defaultModel: get().defaultModel,
      responseStyle,
      temperature: get().temperature,
      streamingEnabled: get().streamingEnabled,
    };
    persistPreferences(next);
    set({ responseStyle });
  },
  setTemperature: (rawTemp) => {
    const temperature = clampTemperature(rawTemp);
    const next: AIPreferencesData = {
      defaultModel: get().defaultModel,
      responseStyle: get().responseStyle,
      temperature,
      streamingEnabled: get().streamingEnabled,
    };
    persistPreferences(next);
    set({ temperature });
  },
  setStreamingEnabled: (streamingEnabled) => {
    const next: AIPreferencesData = {
      defaultModel: get().defaultModel,
      responseStyle: get().responseStyle,
      temperature: get().temperature,
      streamingEnabled,
    };
    persistPreferences(next);
    set({ streamingEnabled });
  },
}));
