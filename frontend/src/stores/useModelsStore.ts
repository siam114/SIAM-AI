import { create } from 'zustand';
import { AiModelInfo, fetchAiModels } from '@/services/ai.service';

interface ModelsState {
  models: AiModelInfo[];
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
  loadModels: (force?: boolean) => Promise<void>;
  isModelAvailable: (modelId: string) => boolean;
  getFirstAvailableModel: () => AiModelInfo | undefined;
}

export const useModelsStore = create<ModelsState>((set, get) => ({
  models: [],
  isLoading: false,
  hasLoaded: false,
  error: null,
  loadModels: async (force = false) => {
    if (get().isLoading || (get().hasLoaded && !force)) {
      return;
    }

    set({ isLoading: true, error: null });

    try {
      const models = await fetchAiModels();
      set({
        models,
        isLoading: false,
        hasLoaded: true,
        error: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load AI models.';
      set({
        isLoading: false,
        error: message,
      });
    }
  },
  isModelAvailable: (modelId) => {
    const model = get().models.find((m) => m.id === modelId);
    return Boolean(model?.available);
  },
  getFirstAvailableModel: () => {
    return get().models.find((m) => m.available);
  },
}));
