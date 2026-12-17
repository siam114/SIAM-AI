'use client';

import { PanelLeftClose, PanelLeftOpen, Sparkles, X } from 'lucide-react';

interface SidebarHeaderProps {
  isCollapsed?: boolean;
  isMobile?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}

export function SidebarHeader({
  isCollapsed = false,
  isMobile = false,
  onToggleCollapse,
  onCloseMobile,
}: SidebarHeaderProps) {
  return (
    <div className="flex h-14 items-center justify-between border-b border-border px-3">
      <div className="flex items-center gap-2.5 overflow-hidden">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </div>
        {!isCollapsed && (
          <div className="flex items-center gap-2 truncate">
            <span className="text-sm font-semibold tracking-tight text-foreground">SIAM AI</span>
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
              title="AI Ready"
              aria-hidden="true"
            />
          </div>
        )}
      </div>

      {isMobile ? (
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:flex"
        >
          {isCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      )}
    </div>
  );
}
