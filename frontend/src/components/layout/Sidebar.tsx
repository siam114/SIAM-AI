'use client';

import { ConversationItem } from '@/types/conversation';
import { ConversationDataControls } from './ConversationDataControls';
import { ConversationList } from './ConversationList';
import { SidebarHeader } from './SidebarHeader';
import { SidebarNavigation } from './SidebarNavigation';
import { UserProfile } from './UserProfile';

interface SidebarProps {
  conversations: ConversationItem[];
  activeConversationId: string | null;
  searchQuery: string;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onNewChat: () => void;
  onSearchChange: (query: string) => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation?: (id: string, title: string) => void;
  onDeleteConversation?: (id: string) => void;
}

export function Sidebar({
  conversations,
  activeConversationId,
  searchQuery,
  isCollapsed,
  onToggleCollapse,
  onNewChat,
  onSearchChange,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
}: SidebarProps) {
  return (
    <aside
      aria-label="Primary sidebar"
      className={`hidden h-full shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 md:flex ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      <SidebarHeader isCollapsed={isCollapsed} onToggleCollapse={onToggleCollapse} />
      <SidebarNavigation
        isCollapsed={isCollapsed}
        searchQuery={searchQuery}
        onNewChat={onNewChat}
        onSearchChange={onSearchChange}
        onExpandForSearch={onToggleCollapse}
      />
      <ConversationList
        conversations={conversations}
        activeConversationId={activeConversationId}
        searchQuery={searchQuery}
        isCollapsed={isCollapsed}
        onSelectConversation={onSelectConversation}
        onRenameConversation={onRenameConversation}
        onDeleteConversation={onDeleteConversation}
      />
      <ConversationDataControls isCollapsed={isCollapsed} />
      <UserProfile isCollapsed={isCollapsed} />
    </aside>
  );
}
