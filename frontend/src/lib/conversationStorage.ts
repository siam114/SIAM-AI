import { ChatMessage } from '@/types/chat';
import { Conversation, ConversationGroup } from '@/types/conversation';

export const CONVERSATIONS_STORAGE_KEY = 'siam-ai-conversations';
export const CONVERSATIONS_STORAGE_VERSION = 1;

export interface PersistedConversationsState {
  version?: number;
  conversations: Conversation[];
  activeConversationId: string | null;
}

const isValidIsoTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(new Date(value).getTime());

const isValidMessage = (value: unknown): value is ChatMessage => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    (record.role === 'user' || record.role === 'assistant') &&
    typeof record.content === 'string' &&
    typeof record.timestamp === 'string'
  );
};

export const sanitizeConversation = (value: unknown): Conversation | null => {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== 'string' ||
    record.id.length === 0 ||
    typeof record.title !== 'string' ||
    !Array.isArray(record.messages) ||
    typeof record.modelId !== 'string'
  ) {
    return null;
  }

  const now = new Date().toISOString();
  const createdAt = isValidIsoTimestamp(record.createdAt) ? record.createdAt : now;
  const updatedAt = isValidIsoTimestamp(record.updatedAt) ? record.updatedAt : createdAt;

  return {
    id: record.id,
    title: record.title.trim() || 'New Chat',
    isTitleManual: typeof record.isTitleManual === 'boolean' ? record.isTitleManual : undefined,
    messages: record.messages.filter(isValidMessage),
    modelId: record.modelId,
    createdAt,
    updatedAt,
  };
};

export const loadConversationsFromStorage = (): PersistedConversationsState => {
  if (typeof window === 'undefined') {
    return {
      version: CONVERSATIONS_STORAGE_VERSION,
      conversations: [],
      activeConversationId: null,
    };
  }

  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (!raw) {
      return {
        version: CONVERSATIONS_STORAGE_VERSION,
        conversations: [],
        activeConversationId: null,
      };
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return {
        version: CONVERSATIONS_STORAGE_VERSION,
        conversations: [],
        activeConversationId: null,
      };
    }

    const record = parsed as Record<string, unknown>;
    const rawConversations = Array.isArray(record.conversations) ? record.conversations : [];
    const seenIds = new Set<string>();
    const conversations: Conversation[] = [];

    for (const item of rawConversations) {
      const sanitized = sanitizeConversation(item);
      if (sanitized && !seenIds.has(sanitized.id)) {
        seenIds.add(sanitized.id);
        conversations.push(sanitized);
      }
    }

    const activeId =
      typeof record.activeConversationId === 'string' &&
      conversations.some((c) => c.id === record.activeConversationId)
        ? record.activeConversationId
        : (conversations[0]?.id ?? null);

    return {
      version: CONVERSATIONS_STORAGE_VERSION,
      conversations,
      activeConversationId: activeId,
    };
  } catch {
    return {
      version: CONVERSATIONS_STORAGE_VERSION,
      conversations: [],
      activeConversationId: null,
    };
  }
};

export const saveConversationsToStorage = (state: PersistedConversationsState): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    const payload: PersistedConversationsState = {
      version: CONVERSATIONS_STORAGE_VERSION,
      conversations: state.conversations,
      activeConversationId: state.activeConversationId,
    };
    window.localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    // Ignore storage quota or access errors gracefully without overwriting existing data
    return false;
  }
};

export const searchConversations = (
  conversations: Conversation[],
  query: string
): Conversation[] => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return conversations;
  }

  return conversations.filter((conv) => {
    if (conv.title.toLowerCase().includes(normalized)) {
      return true;
    }
    return conv.messages.some((msg) => msg.content.toLowerCase().includes(normalized));
  });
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
