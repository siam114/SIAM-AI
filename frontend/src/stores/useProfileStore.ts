import { create } from 'zustand';

export const PROFILE_STORAGE_KEY = 'siam-ai-profile';

export interface UserProfileData {
  fullName: string;
  email: string;
  avatarUrl: string | null;
  accountType: 'Free';
  memberSince: string;
}

const DEFAULT_PROFILE: UserProfileData = {
  fullName: 'Siam',
  email: 'siam@example.com',
  avatarUrl: null,
  accountType: 'Free',
  memberSince: 'Demo Account',
};

const isValidAvatarUrl = (value: unknown): value is string | null => {
  if (value === null) {
    return true;
  }
  return typeof value === 'string' && value.startsWith('data:image/') && value.length <= 500_000;
};

export const getStoredProfile = (): UserProfileData => {
  if (typeof window === 'undefined') {
    return DEFAULT_PROFILE;
  }

  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PROFILE;
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_PROFILE;
    }

    const record = parsed as Record<string, unknown>;
    const fullName =
      typeof record.fullName === 'string' && record.fullName.trim().length > 0
        ? record.fullName.trim().slice(0, 60)
        : DEFAULT_PROFILE.fullName;

    return {
      ...DEFAULT_PROFILE,
      fullName,
      avatarUrl: isValidAvatarUrl(record.avatarUrl) ? record.avatarUrl : null,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
};

interface ProfileState extends UserProfileData {
  initProfile: () => void;
  updateProfile: (updates: { fullName: string; avatarUrl: string | null }) => void;
}

export const useProfileStore = create<ProfileState>((set) => ({
  ...DEFAULT_PROFILE,
  initProfile: () => {
    set(getStoredProfile());
  },
  updateProfile: ({ fullName, avatarUrl }) => {
    const cleanName = fullName.trim().slice(0, 60);
    if (!cleanName) {
      return;
    }

    if (typeof window !== 'undefined') {
      try {
        const toStore = {
          fullName: cleanName,
          avatarUrl: isValidAvatarUrl(avatarUrl) ? avatarUrl : null,
        };
        window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(toStore));
      } catch {
        // Ignore storage quota errors gracefully
      }
    }

    set({ fullName: cleanName, avatarUrl });
  },
}));
