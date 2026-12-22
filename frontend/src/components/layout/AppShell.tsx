'use client';

import { Menu } from 'lucide-react';
import { NeuralAICore } from '@/features/ai/components/NeuralAICore';
import { ChatWorkspace } from '@/features/chat/components/ChatWorkspace';
import { MOCK_CONVERSATIONS } from '@/features/chat/mockConversations';
import { useChatStore } from '@/stores/useChatStore';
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

  const clearMessages = useChatStore((state) => state.clearMessages);

  const handleNewChat = () => {
    setActiveConversation(null);
    clearMessages();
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

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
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
            <NeuralAICore size={22} state="idle" />
            <span className="text-sm font-semibold tracking-tight">SIAM AI</span>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">
          <ChatWorkspace />
        </main>
      </div>
    </div>
  );
}
