'use client';

import { Plus, Search, X } from 'lucide-react';

interface SidebarNavigationProps {
  isCollapsed?: boolean;
  searchQuery: string;
  onNewChat: () => void;
  onSearchChange: (query: string) => void;
  onExpandForSearch?: () => void;
}

export function SidebarNavigation({
  isCollapsed = false,
  searchQuery,
  onNewChat,
  onSearchChange,
  onExpandForSearch,
}: SidebarNavigationProps) {
  return (
    <div className="space-y-2 p-3">
      <button
        type="button"
        onClick={onNewChat}
        aria-label="New Chat"
        title="New Chat"
        className={`flex w-full items-center gap-2.5 rounded-lg border border-border bg-accent/60 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent ${
          isCollapsed ? 'justify-center px-0' : ''
        }`}
      >
        <Plus className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        {!isCollapsed && <span>New Chat</span>}
      </button>

      {isCollapsed ? (
        <button
          type="button"
          onClick={onExpandForSearch}
          aria-label="Search conversations"
          title="Search conversations"
          className="flex w-full items-center justify-center rounded-lg py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full rounded-lg border border-border bg-input py-1.5 pr-8 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              title="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
