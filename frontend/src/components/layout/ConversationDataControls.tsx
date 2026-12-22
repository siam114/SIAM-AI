'use client';

import { Download, Upload } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import {
  buildExportFilename,
  buildExportPayload,
  ImportPreviewResult,
  parseAndValidateImport,
  triggerJsonDownload,
} from '@/lib/conversationExportImport';
import { useChatStore } from '@/stores/useChatStore';

interface ConversationDataControlsProps {
  isCollapsed?: boolean;
}

export function ConversationDataControls({ isCollapsed = false }: ConversationDataControlsProps) {
  const { conversations, activeConversationId, importConversations } = useChatStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<ImportPreviewResult | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  if (isCollapsed) {
    return null;
  }

  const activeConversation = conversations.find((c) => c.id === activeConversationId);

  const handleExportCurrent = () => {
    if (!activeConversation) {
      setFeedback({ type: 'error', text: 'Select a conversation to export.' });
      return;
    }
    const payload = buildExportPayload([activeConversation], 'single');
    triggerJsonDownload(payload, buildExportFilename('single', activeConversation.title));
    setFeedback({ type: 'success', text: 'Conversation exported.' });
  };

  const handleExportAll = () => {
    if (conversations.length === 0) {
      setFeedback({ type: 'error', text: 'No conversations to export.' });
      return;
    }
    const payload = buildExportPayload(conversations, 'all');
    triggerJsonDownload(payload, buildExportFilename('all'));
    setFeedback({ type: 'success', text: `Exported ${conversations.length} conversations.` });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const existingIds = new Set(conversations.map((c) => c.id));
      const result = parseAndValidateImport(text, existingIds);
      if (!result.ok) {
        setPendingImport(null);
        setFeedback({ type: 'error', text: result.error });
        return;
      }
      setFeedback(null);
      setPendingImport(result);
    } catch {
      setPendingImport(null);
      setFeedback({ type: 'error', text: 'Unable to read the selected file.' });
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) {
      return;
    }
    const ok = importConversations(pendingImport.validConversations);
    if (!ok) {
      setFeedback({
        type: 'error',
        text: 'Failed to save imported conversations. Storage quota may be full.',
      });
    } else {
      setFeedback({
        type: 'success',
        text: `Imported ${pendingImport.validConversations.length} conversation(s).`,
      });
    }
    setPendingImport(null);
  };

  return (
    <div className="border-t border-border px-3 py-2 space-y-2">
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={handleExportCurrent}
          disabled={!activeConversation}
          title="Export current conversation"
          aria-label="Export current conversation"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-3 w-3" aria-hidden="true" />
          <span>Export</span>
        </button>

        <button
          type="button"
          onClick={handleExportAll}
          disabled={conversations.length === 0}
          title="Export all conversations"
          aria-label="Export all conversations"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-3 w-3" aria-hidden="true" />
          <span>Export All</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Import conversations"
          aria-label="Import conversations"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Upload className="h-3 w-3" aria-hidden="true" />
          <span>Import</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          aria-label="Import conversations JSON file"
          className="hidden"
        />
      </div>

      {pendingImport && (
        <div className="rounded-lg border border-border bg-background p-2 text-[11px] space-y-1.5">
          <p className="font-medium text-foreground">
            Ready to import {pendingImport.validConversations.length} conversation(s).
          </p>
          {pendingImport.skippedCount > 0 && (
            <p className="text-muted-foreground">
              {pendingImport.skippedCount} invalid record(s) will be skipped.
            </p>
          )}
          {pendingImport.duplicateCount > 0 && (
            <p className="text-muted-foreground">
              {pendingImport.duplicateCount} duplicate ID(s) will be assigned new IDs so existing
              chats are not overwritten.
            </p>
          )}
          <div className="flex items-center justify-end gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => setPendingImport(null)}
              className="rounded px-2 py-0.5 text-muted-foreground hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              className="rounded bg-primary px-2 py-0.5 font-medium text-primary-foreground hover:opacity-90"
            >
              Confirm
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <p
          role="status"
          className={`text-[11px] ${
            feedback.type === 'error' ? 'text-destructive' : 'text-primary'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
