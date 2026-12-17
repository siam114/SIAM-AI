'use client';

import { MessageSquare } from 'lucide-react';
import { ConversationGroup, ConversationItem } from '@/types/conversation';

interface ConversationListProps {
  conversations: ConversationItem[];
  activeConversationId: string | null;
  searchQuery: string;
  isCollapsed?: boolean;
  onSelectConversation: (id: string) => void;
}

const GROUPS: ConversationGroup[] = ['Today', 'Yesterday', 'Previous 7 Days'];

export function ConversationList({
  conversations,
  activeConversationId,
  searchQuery,
  isCollapsed = false,
  onSelectConversation,
}: ConversationListProps) {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = normalizedQuery
    ? conversations.filter((item) => item.title.toLowerCase().includes(normalizedQuery))
    : conversations;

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
        <p className="px-2 py-4 text-xs text-muted-foreground">No matching conversations.</p>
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
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectConversation(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                          isActive
                            ? 'bg-accent font-medium text-foreground'
                            : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                        }`}
                      >
                        <MessageSquare
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isActive ? 'text-primary' : 'text-muted-foreground'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.title}</span>
                      </button>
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
