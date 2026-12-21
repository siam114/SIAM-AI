import { create } from 'zustand';
import { AiModelInfo, fetchAiModels } from '@/services/ai.service';

export type ModelsLoadStatus = 'idle' | 'loading' | 'success' | 'error';

interface ModelsState {
  models: AiModelInfo[];
  status: ModelsLoadStatus;
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
  loadModels: (force?: boolean) => Promise<void>;
  isModelAvailable: (modelId: string) => boolean;
  getFirstAvailableModel: () => AiModelInfo | undefined;
}

export const useModelsStore = create<ModelsState>((set, get) => ({
  models: [],
  status: 'idle',
  isLoading: false,
  hasLoaded: false,
  error: null,
  loadModels: async (force = false) => {
    const { status } = get();
    if (status === 'loading' || (status === 'success' && !force)) {
      return;
    }

    set({ status: 'loading', isLoading: true, error: null });

    try {
      const models = await fetchAiModels();
      set({
        models,
        status: 'success',
        isLoading: false,
        hasLoaded: true,
        error: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load AI models.';
      set({
        status: 'error',
        isLoading: false,
        hasLoaded: false,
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
