import { Conversation, ConversationGroup } from '@/types/conversation';

export const CONVERSATIONS_STORAGE_KEY = 'siam-ai-conversations';

export interface PersistedConversationsState {
  conversations: Conversation[];
  activeConversationId: string | null;
}

const isValidConversation = (value: unknown): value is Conversation => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    typeof record.title === 'string' &&
    Array.isArray(record.messages) &&
    typeof record.modelId === 'string' &&
    typeof record.createdAt === 'string' &&
    typeof record.updatedAt === 'string'
  );
};

export const loadConversationsFromStorage = (): PersistedConversationsState => {
  if (typeof window === 'undefined') {
    return { conversations: [], activeConversationId: null };
  }

  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (!raw) {
      return { conversations: [], activeConversationId: null };
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { conversations: [], activeConversationId: null };
    }

    const record = parsed as Record<string, unknown>;
    const conversations = Array.isArray(record.conversations)
      ? record.conversations.filter(isValidConversation)
      : [];

    const activeId =
      typeof record.activeConversationId === 'string' &&
      conversations.some((c) => c.id === record.activeConversationId)
        ? record.activeConversationId
        : (conversations[0]?.id ?? null);

    return { conversations, activeConversationId: activeId };
  } catch {
    return { conversations: [], activeConversationId: null };
  }
};

export const saveConversationsToStorage = (state: PersistedConversationsState): void => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or access errors gracefully
  }
};

export const generateConversationTitle = (firstMessage: string): string => {
  const normalized = firstMessage.trim().replace(/\s+/g, ' ');
  if (!normalized) {
    return 'New Chat';
  }
  if (normalized.length <= 48) {
    return normalized;
  }
  return `${normalized.slice(0, 45).trimEnd()}...`;
};

export const getConversationGroup = (updatedAt: string): ConversationGroup => {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) {
    return 'Today';
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.floor((startOfToday - startOfDate) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return 'Today';
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  if (diffDays <= 7) {
    return 'Previous 7 Days';
  }
  return 'Older';
};
