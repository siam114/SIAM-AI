import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONVERSATIONS_STORAGE_KEY,
  generateConversationTitle,
  getConversationGroup,
  loadConversationsFromStorage,
  saveConversationsToStorage,
  searchConversations,
} from '@/lib/conversationStorage';
import * as chatService from '@/services/chat.service';
import { useAIPreferencesStore } from '@/stores/useAIPreferencesStore';
import { useChatStore } from '@/stores/useChatStore';
import { useModelsStore } from '@/stores/useModelsStore';

describe('Conversation Management System', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useChatStore.setState({
      conversations: [],
      activeConversationId: null,
      messages: [],
      isThinking: false,
      coreState: 'idle',
      error: null,
    });
    useAIPreferencesStore.setState({ temperature: 0.7, streamingEnabled: true });
    useModelsStore.setState({
      models: [
        {
          id: 'gpt-4.1',
          provider: 'openai',
          displayName: 'GPT-4.1',
          capabilities: { chat: true, streaming: true },
          available: true,
        },
      ],
      status: 'success',
      isLoading: false,
      hasLoaded: true,
      error: null,
    });
  });

  it('creates a new conversation, auto-generates title on first message, and persists', async () => {
    vi.spyOn(chatService, 'streamChatCompletion').mockImplementationOnce(
      async (_payload, callbacks) => {
        callbacks.onChunk?.('Hello!');
        callbacks.onDone?.({ finishReason: 'stop' });
      }
    );

    useChatStore.getState().createNewConversation();
    expect(useChatStore.getState().conversations).toHaveLength(1);
    expect(useChatStore.getState().conversations[0].title).toBe('New Chat');

    await useChatStore.getState().sendMessage('How does quantum computing work?');

    const { conversations, activeConversationId } = useChatStore.getState();
    expect(conversations[0].title).toBe('How does quantum computing work?');
    expect(conversations[0].messages).toHaveLength(2);

    const restored = loadConversationsFromStorage();
    expect(restored.conversations).toHaveLength(1);
    expect(restored.activeConversationId).toBe(activeConversationId);
  });

  it('switches between conversations with independent message histories', () => {
    useChatStore.setState({
      conversations: [
        {
          id: 'c1',
          title: 'First',
          messages: [
            { id: 'm1', role: 'user', content: 'Msg 1', timestamp: '2026-12-22T00:00:00Z' },
          ],
          modelId: 'gpt-4.1',
          createdAt: '2026-12-22T00:00:00Z',
          updatedAt: '2026-12-22T00:00:00Z',
        },
        {
          id: 'c2',
          title: 'Second',
          messages: [
            { id: 'm2', role: 'user', content: 'Msg 2', timestamp: '2026-12-22T00:01:00Z' },
          ],
          modelId: 'gpt-4.1',
          createdAt: '2026-12-22T00:01:00Z',
          updatedAt: '2026-12-22T00:01:00Z',
        },
      ],
      activeConversationId: 'c1',
      messages: [{ id: 'm1', role: 'user', content: 'Msg 1', timestamp: '2026-12-22T00:00:00Z' }],
    });

    useChatStore.getState().selectConversation('c2');
    expect(useChatStore.getState().activeConversationId).toBe('c2');
    expect(useChatStore.getState().messages[0].content).toBe('Msg 2');
  });

  it('renames a conversation, ignores empty titles, and preserves manual title', async () => {
    useChatStore.getState().createNewConversation();
    const id = useChatStore.getState().activeConversationId!;

    useChatStore.getState().renameConversation(id, '   ');
    expect(useChatStore.getState().conversations[0].title).toBe('New Chat');

    useChatStore.getState().renameConversation(id, 'My Custom Title');
    expect(useChatStore.getState().conversations[0].title).toBe('My Custom Title');
    expect(useChatStore.getState().conversations[0].isTitleManual).toBe(true);

    vi.spyOn(chatService, 'streamChatCompletion').mockImplementationOnce(
      async (_payload, callbacks) => {
        callbacks.onChunk?.('Reply');
        callbacks.onDone?.({ finishReason: 'stop' });
      }
    );
    await useChatStore.getState().sendMessage('First user message');
    expect(useChatStore.getState().conversations[0].title).toBe('My Custom Title');
  });

  it('deletes active conversation and falls back to remaining or empty state', () => {
    useChatStore.setState({
      conversations: [
        {
          id: 'c1',
          title: 'First',
          messages: [{ id: 'm1', role: 'user', content: 'One', timestamp: '2026-12-22T00:00:00Z' }],
          modelId: 'gpt-4.1',
          createdAt: '2026-12-22T00:00:00Z',
          updatedAt: '2026-12-22T00:00:00Z',
        },
        {
          id: 'c2',
          title: 'Second',
          messages: [{ id: 'm2', role: 'user', content: 'Two', timestamp: '2026-12-22T00:01:00Z' }],
          modelId: 'gpt-4.1',
          createdAt: '2026-12-22T00:01:00Z',
          updatedAt: '2026-12-22T00:01:00Z',
        },
      ],
      activeConversationId: 'c1',
      messages: [{ id: 'm1', role: 'user', content: 'One', timestamp: '2026-12-22T00:00:00Z' }],
    });

    useChatStore.getState().deleteConversation('c1');
    expect(useChatStore.getState().activeConversationId).toBe('c2');
    expect(useChatStore.getState().messages[0].content).toBe('Two');

    useChatStore.getState().deleteConversation('c2');
    expect(useChatStore.getState().conversations).toHaveLength(0);
    expect(useChatStore.getState().activeConversationId).toBeNull();
    expect(useChatStore.getState().messages).toHaveLength(0);
  });

  it('handles malformed localStorage data safely and truncates long titles', () => {
    window.localStorage.setItem(CONVERSATIONS_STORAGE_KEY, '{bad-json');
    expect(loadConversationsFromStorage()).toEqual({
      version: 1,
      conversations: [],
      activeConversationId: null,
    });

    const longTitle = generateConversationTitle(
      'This is a very long first message that should be truncated cleanly'
    );
    expect(longTitle.endsWith('...')).toBe(true);
    expect(longTitle.length).toBeLessThanOrEqual(48);
  });

  it('searches conversations by title and message content case-insensitively without mutating', () => {
    const list = [
      {
        id: 'c1',
        title: 'TypeScript Tips',
        messages: [
          {
            id: 'm1',
            role: 'user' as const,
            content: 'Tell me about generics',
            timestamp: '2026-12-22T00:00:00Z',
          },
        ],
        modelId: 'gpt-4.1',
        createdAt: '2026-12-22T00:00:00Z',
        updatedAt: '2026-12-22T00:00:00Z',
      },
      {
        id: 'c2',
        title: 'Cooking',
        messages: [
          {
            id: 'm2',
            role: 'assistant' as const,
            content: 'Use fresh basil for pasta',
            timestamp: '2026-12-22T00:01:00Z',
          },
        ],
        modelId: 'gpt-4.1',
        createdAt: '2026-12-22T00:01:00Z',
        updatedAt: '2026-12-22T00:01:00Z',
      },
    ];

    expect(searchConversations(list, '  typescript  ')).toHaveLength(1);
    expect(searchConversations(list, 'BASIL')).toHaveLength(1);
    expect(searchConversations(list, 'nonexistent')).toHaveLength(0);
    expect(searchConversations(list, '   ')).toHaveLength(2);
    expect(list).toHaveLength(2);
  });

  it('preserves valid conversations, deduplicates IDs, and normalizes invalid timestamps', () => {
    window.localStorage.setItem(
      CONVERSATIONS_STORAGE_KEY,
      JSON.stringify({
        conversations: [
          null,
          { id: '', title: 'Bad' },
          {
            id: 'c1',
            title: 'Valid One',
            messages: [
              { id: 'm1', role: 'user', content: 'Hi', timestamp: '2026-12-22T00:00:00Z' },
              { id: 'bad-msg', role: 'unknown' },
            ],
            modelId: 'gpt-4.1',
            createdAt: 'invalid-date',
            updatedAt: 'invalid-date',
          },
          {
            id: 'c1',
            title: 'Duplicate ID',
            messages: [],
            modelId: 'gpt-4.1',
            createdAt: '2026-12-22T00:00:00Z',
            updatedAt: '2026-12-22T00:00:00Z',
          },
        ],
        activeConversationId: 'c1',
      })
    );

    const restored = loadConversationsFromStorage();
    expect(restored.conversations).toHaveLength(1);
    expect(restored.conversations[0].title).toBe('Valid One');
    expect(restored.conversations[0].messages).toHaveLength(1);
    expect(Number.isNaN(new Date(restored.conversations[0].createdAt).getTime())).toBe(false);
  });

  it('handles localStorage QuotaExceededError gracefully on save', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    const saved = saveConversationsToStorage({
      conversations: [],
      activeConversationId: null,
    });

    expect(saved).toBe(false);
    setItemSpy.mockRestore();
  });

  it('groups conversations by Today, Yesterday, Previous 7 Days, and Older', () => {
    const now = Date.now();
    expect(getConversationGroup(new Date(now).toISOString())).toBe('Today');
    expect(getConversationGroup(new Date(now - 86400000).toISOString())).toBe('Yesterday');
    expect(getConversationGroup(new Date(now - 3 * 86400000).toISOString())).toBe(
      'Previous 7 Days'
    );
    expect(getConversationGroup(new Date(now - 10 * 86400000).toISOString())).toBe('Older');
  });
});
