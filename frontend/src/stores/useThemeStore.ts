import { create } from 'zustand';

export type ThemePreference = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'siam-ai-theme';

const isValidTheme = (value: string | null): value is ThemePreference =>
  value === 'dark' || value === 'light' || value === 'system';

export const resolveTheme = (preference: ThemePreference): ResolvedTheme => {
  if (preference === 'dark' || preference === 'light') {
    return preference;
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  return 'dark';
};

export const applyThemeToDocument = (resolved: ResolvedTheme): void => {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  root.setAttribute('data-theme', resolved);
  root.classList.toggle('light', resolved === 'light');
};

export const getStoredThemePreference = (): ThemePreference => {
  if (typeof window === 'undefined') {
    return 'dark';
  }

  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(stored) ? stored : 'dark';
  } catch {
    return 'dark';
  }
};

interface ThemeState {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (preference: ThemePreference) => void;
  initTheme: () => () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'dark',
  resolvedTheme: 'dark',
  setTheme: (preference) => {
    const resolved = resolveTheme(preference);

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, preference);
      } catch {
        // Ignore storage write errors in restricted browser contexts
      }
    }

    applyThemeToDocument(resolved);
    set({ theme: preference, resolvedTheme: resolved });
  },
  initTheme: () => {
    const stored = getStoredThemePreference();
    const resolved = resolveTheme(stored);
    applyThemeToDocument(resolved);
    set({ theme: stored, resolvedTheme: resolved });

    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return () => undefined;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (get().theme === 'system') {
        const nextResolved = resolveTheme('system');
        applyThemeToDocument(nextResolved);
        set({ resolvedTheme: nextResolved });
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  },
}));
