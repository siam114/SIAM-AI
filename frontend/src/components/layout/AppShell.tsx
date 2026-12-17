'use client';

import { Menu, Sparkles } from 'lucide-react';
import { MOCK_CONVERSATIONS } from '@/features/chat/mockConversations';
import { useLayoutStore } from '@/stores/useLayoutStore';
import { MobileSidebar } from './MobileSidebar';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const {
    isSidebarCollapsed,
    isMobileSidebarOpen,
    activeConversationId,
    searchQuery,
    toggleSidebarCollapsed,
    openMobileSidebar,
    closeMobileSidebar,
    setActiveConversation,
    setSearchQuery,
  } = useLayoutStore();

  const handleNewChat = () => {
    setActiveConversation(null);
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      <Sidebar
        conversations={MOCK_CONVERSATIONS}
        activeConversationId={activeConversationId}
        searchQuery={searchQuery}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
        onNewChat={handleNewChat}
        onSearchChange={setSearchQuery}
        onSelectConversation={setActiveConversation}
      />

      <MobileSidebar
        isOpen={isMobileSidebarOpen}
        conversations={MOCK_CONVERSATIONS}
        activeConversationId={activeConversationId}
        searchQuery={searchQuery}
        onClose={closeMobileSidebar}
        onNewChat={handleNewChat}
        onSearchChange={setSearchQuery}
        onSelectConversation={setActiveConversation}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4 md:hidden">
          <button
            type="button"
            onClick={openMobileSidebar}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-sm font-semibold tracking-tight">SIAM AI</span>
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6 sm:p-8">
          <div className="surface-card w-full max-w-md p-8 text-center">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Welcome to SIAM AI
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">Your personal AI workspace.</p>
          </div>
        </main>
      </div>
    </div>
  );
}
