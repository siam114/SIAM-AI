'use client';

import { Menu } from 'lucide-react';
import { useEffect } from 'react';
import { NeuralAICore } from '@/features/ai/components/NeuralAICore';
import { ChatWorkspace } from '@/features/chat/components/ChatWorkspace';
import { getConversationGroup, searchConversations } from '@/lib/conversationStorage';
import { useChatStore } from '@/stores/useChatStore';
import { useLayoutStore } from '@/stores/useLayoutStore';
import { MobileSidebar } from './MobileSidebar';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const {
    isSidebarCollapsed,
    isMobileSidebarOpen,
    searchQuery,
    toggleSidebarCollapsed,
    openMobileSidebar,
    closeMobileSidebar,
    setSearchQuery,
  } = useLayoutStore();

  const {
    conversations,
    activeConversationId,
    initConversations,
    createNewConversation,
    selectConversation,
    renameConversation,
    deleteConversation,
  } = useChatStore();

  useEffect(() => {
    initConversations();
  }, [initConversations]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileSidebarOpen) {
        closeMobileSidebar();
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTypingTarget =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if (
        !isTypingTarget &&
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 'o'
      ) {
        e.preventDefault();
        createNewConversation();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [createNewConversation, isMobileSidebarOpen, closeMobileSidebar]);

  const filteredConversations = searchConversations(conversations, searchQuery);
  const sidebarItems = [...filteredConversations]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map((c) => ({
      id: c.id,
      title: c.title,
      group: getConversationGroup(c.updatedAt),
    }));

  const handleNewChat = () => {
    createNewConversation();
    closeMobileSidebar();
  };

  const handleSelectConversation = (id: string) => {
    selectConversation(id);
    closeMobileSidebar();
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      <Sidebar
        conversations={sidebarItems}
        activeConversationId={activeConversationId}
        searchQuery={searchQuery}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
        onNewChat={handleNewChat}
        onSearchChange={setSearchQuery}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={renameConversation}
        onDeleteConversation={deleteConversation}
      />

      <MobileSidebar
        isOpen={isMobileSidebarOpen}
        conversations={sidebarItems}
        activeConversationId={activeConversationId}
        searchQuery={searchQuery}
        onClose={closeMobileSidebar}
        onNewChat={handleNewChat}
        onSearchChange={setSearchQuery}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={renameConversation}
        onDeleteConversation={deleteConversation}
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

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <ChatWorkspace />
        </main>
      </div>
    </div>
  );
}
