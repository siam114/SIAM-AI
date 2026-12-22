import { sanitizeConversation } from '@/lib/conversationStorage';
import { Conversation } from '@/types/conversation';

export const CONVERSATION_EXPORT_VERSION = 1;

export interface ConversationExportPayload {
  version: number;
  exportedAt: string;
  scope: 'single' | 'all';
  conversations: Conversation[];
}

export interface ImportPreviewResult {
  ok: true;
  validConversations: Conversation[];
  skippedCount: number;
  duplicateCount: number;
}

export interface ImportErrorResult {
  ok: false;
  error: string;
}

export type ImportParseResult = ImportPreviewResult | ImportErrorResult;

export const buildExportPayload = (
  conversations: Conversation[],
  scope: 'single' | 'all'
): ConversationExportPayload => ({
  version: CONVERSATION_EXPORT_VERSION,
  exportedAt: new Date().toISOString(),
  scope,
  conversations,
});

export const buildExportFilename = (scope: 'single' | 'all', title?: string): string => {
  const datePart = new Date().toISOString().slice(0, 10);
  if (scope === 'single' && title) {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    return `siam-ai-${slug || 'chat'}-${datePart}.json`;
  }
  return `siam-ai-conversations-${datePart}.json`;
};

export const triggerJsonDownload = (payload: ConversationExportPayload, filename: string): void => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const parseAndValidateImport = (
  rawJson: string,
  existingIds: Set<string>
): ImportParseResult => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please select a valid SIAM AI export.' };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'Unsupported export format.' };
  }

  const record = parsed as Record<string, unknown>;
  if (record.version !== CONVERSATION_EXPORT_VERSION) {
    return {
      ok: false,
      error: `Unsupported export version (${String(record.version ?? 'unknown')}).`,
    };
  }

  if (!Array.isArray(record.conversations)) {
    return { ok: false, error: 'Export file is missing a conversations list.' };
  }

  const seenIds = new Set<string>(existingIds);
  const validConversations: Conversation[] = [];
  let skippedCount = 0;
  let duplicateCount = 0;
  const baseTime = Date.now();

  record.conversations.forEach((item, index) => {
    const sanitized = sanitizeConversation(item);
    if (!sanitized) {
      skippedCount += 1;
      return;
    }

    if (seenIds.has(sanitized.id)) {
      duplicateCount += 1;
      const newId = `conv-imported-${baseTime}-${index}`;
      seenIds.add(newId);
      validConversations.push({
        ...sanitized,
        id: newId,
        messages: sanitized.messages.map((m, mIdx) => ({
          ...m,
          id: `msg-imported-${baseTime}-${index}-${mIdx}`,
        })),
      });
    } else {
      seenIds.add(sanitized.id);
      validConversations.push(sanitized);
    }
  });

  if (validConversations.length === 0) {
    return { ok: false, error: 'No valid conversations found in the selected file.' };
  }

  return {
    ok: true,
    validConversations,
    skippedCount,
    duplicateCount,
  };
};
