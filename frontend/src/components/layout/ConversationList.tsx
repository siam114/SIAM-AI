'use client';

import { Check, MessageSquare, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { ConversationGroup, ConversationItem } from '@/types/conversation';

interface ConversationListProps {
  conversations: ConversationItem[];
  activeConversationId: string | null;
  searchQuery: string;
  isCollapsed?: boolean;
  onSelectConversation: (id: string) => void;
  onRenameConversation?: (id: string, title: string) => void;
  onDeleteConversation?: (id: string) => void;
}

const GROUPS: ConversationGroup[] = ['Today', 'Yesterday', 'Previous 7 Days', 'Older'];

export function ConversationList({
  conversations,
  activeConversationId,
  searchQuery,
  isCollapsed = false,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
}: ConversationListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = normalizedQuery
    ? conversations.filter((item) => item.title.toLowerCase().includes(normalizedQuery))
    : conversations;

  const handleSaveRename = (id: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed && onRenameConversation) {
      onRenameConversation(id, trimmed);
    }
    setEditingId(null);
  };

  if (isCollapsed) {
    return (
      <nav aria-label="Recent conversations" className="flex-1 space-y-1 overflow-y-auto px-2 py-2">
        {filtered.map((item) => {
          const isActive = item.id === activeConversationId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectConversation(item.id)}
              title={item.title}
              aria-label={item.title}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center justify-center rounded-lg py-2 transition-colors ${
                isActive
                  ? 'bg-accent text-primary'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
              }`}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Recent conversations" className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
      {filtered.length === 0 ? (
        <p className="px-2 py-4 text-xs text-muted-foreground">
          {conversations.length === 0 ? 'No conversations yet.' : 'No matching conversations.'}
        </p>
      ) : (
        GROUPS.map((group) => {
          const items = filtered.filter((item) => item.group === group);
          if (items.length === 0) {
            return null;
          }

          return (
            <div key={group} className="space-y-1">
              <h2 className="px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {group}
              </h2>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const isActive = item.id === activeConversationId;
                  const isEditing = editingId === item.id;
                  const isConfirmingDelete = confirmDeleteId === item.id;

                  if (isEditing) {
                    return (
                      <li key={item.id} className="flex items-center gap-1 px-1 py-1">
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSaveRename(item.id);
                            } else if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          aria-label="Rename conversation"
                          autoFocus
                          className="min-w-0 flex-1 rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(item.id)}
                          aria-label="Save title"
                          className="rounded p-1 text-primary hover:bg-accent"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="rounded p-1 text-muted-foreground hover:bg-accent"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    );
                  }

                  if (isConfirmingDelete) {
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-destructive/10 px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate text-destructive">Delete chat?</span>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteConversation?.(item.id);
                            }}
                            aria-label="Confirm delete"
                            className="rounded bg-destructive px-2 py-0.5 text-[11px] font-medium text-white hover:opacity-90"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancel delete"
                            className="rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent"
                          >
                            Cancel
                          </button>
                        </div>
                      </li>
                    );
                  }

                  return (
                    <li
                      key={item.id}
                      className={`group flex items-center gap-1 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-accent font-medium text-foreground'
                          : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectConversation(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left text-xs"
                      >
                        <MessageSquare
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isActive ? 'text-primary' : 'text-muted-foreground'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.title}</span>
                      </button>

                      {(onRenameConversation || onDeleteConversation) && (
                        <div className="flex shrink-0 items-center gap-0.5 pr-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          {onRenameConversation && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setDraftTitle(item.title);
                                setEditingId(item.id);
                              }}
                              aria-label={`Rename ${item.title}`}
                              title="Rename"
                              className="rounded p-1 text-muted-foreground hover:bg-background/60 hover:text-foreground"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          )}
                          {onDeleteConversation && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(item.id);
                              }}
                              aria-label={`Delete ${item.title}`}
                              title="Delete"
                              className="rounded p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })
      )}
    </nav>
  );
}
