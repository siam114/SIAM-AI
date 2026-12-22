import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildExportFilename,
  buildExportPayload,
  CONVERSATION_EXPORT_VERSION,
  parseAndValidateImport,
} from '@/lib/conversationExportImport';
import * as storage from '@/lib/conversationStorage';
import { useChatStore } from '@/stores/useChatStore';
import { Conversation } from '@/types/conversation';

const sampleConv: Conversation = {
  id: 'conv-1',
  title: 'Sample Chat',
  isTitleManual: true,
  messages: [
    {
      id: 'msg-1',
      role: 'user',
      content: 'Hello',
      timestamp: '2026-12-22T00:00:00.000Z',
    },
  ],
  modelId: 'gpt-4.1',
  createdAt: '2026-12-22T00:00:00.000Z',
  updatedAt: '2026-12-22T00:00:00.000Z',
};

describe('Conversation Export & Import', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useChatStore.setState({
      conversations: [sampleConv],
      activeConversationId: 'conv-1',
      messages: sampleConv.messages,
    });
  });

  it('builds single and all export payloads and readable filenames', () => {
    const single = buildExportPayload([sampleConv], 'single');
    expect(single.version).toBe(CONVERSATION_EXPORT_VERSION);
    expect(single.scope).toBe('single');
    expect(single.conversations).toHaveLength(1);

    const all = buildExportPayload([sampleConv], 'all');
    expect(all.scope).toBe('all');

    expect(buildExportFilename('single', 'Sample Chat')).toMatch(
      /^siam-ai-sample-chat-\d{4}-\d{2}-\d{2}\.json$/
    );
    expect(buildExportFilename('all')).toMatch(/^siam-ai-conversations-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it('rejects invalid JSON and unsupported versions', () => {
    expect(parseAndValidateImport('{bad-json', new Set())).toEqual({
      ok: false,
      error: 'Invalid JSON file. Please select a valid SIAM AI export.',
    });

    expect(
      parseAndValidateImport(JSON.stringify({ version: 99, conversations: [] }), new Set())
    ).toEqual({
      ok: false,
      error: 'Unsupported export version (99).',
    });
  });

  it('preserves valid conversations, skips malformed ones, and reassigns duplicate IDs', () => {
    const raw = JSON.stringify({
      version: CONVERSATION_EXPORT_VERSION,
      conversations: [
        null,
        { id: '', title: 'Invalid' },
        sampleConv,
        {
          id: 'conv-2',
          title: 'New Imported',
          messages: [
            { id: 'm1', role: 'user', content: 'Hi', timestamp: '2026-12-22T00:00:00Z' },
            { id: 'bad', role: 'system' },
          ],
          modelId: 'gpt-4.1',
          createdAt: '2026-12-22T00:00:00Z',
          updatedAt: '2026-12-22T00:00:00Z',
        },
      ],
    });

    const result = parseAndValidateImport(raw, new Set(['conv-1']));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.validConversations).toHaveLength(2);
    expect(result.skippedCount).toBe(2);
    expect(result.duplicateCount).toBe(1);
    expect(result.validConversations[0].id).not.toBe('conv-1');
    expect(result.validConversations[1].id).toBe('conv-2');
    expect(result.validConversations[1].messages).toHaveLength(1);
  });

  it('does not modify existing conversations if persistence fails during import', () => {
    const spy = vi.spyOn(storage, 'saveConversationsToStorage').mockReturnValueOnce(false);

    const ok = useChatStore.getState().importConversations([
      {
        ...sampleConv,
        id: 'conv-imported',
        title: 'Imported',
      },
    ]);

    expect(ok).toBe(false);
    expect(useChatStore.getState().conversations).toHaveLength(1);
    expect(useChatStore.getState().conversations[0].id).toBe('conv-1');
    spy.mockRestore();
  });
});
