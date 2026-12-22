'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ConversationItem } from '@/types/conversation';
import { ConversationDataControls } from './ConversationDataControls';
import { ConversationList } from './ConversationList';
import { SidebarHeader } from './SidebarHeader';
import { SidebarNavigation } from './SidebarNavigation';
import { UserProfile } from './UserProfile';

interface MobileSidebarProps {
  isOpen: boolean;
  conversations: ConversationItem[];
  activeConversationId: string | null;
  searchQuery: string;
  onClose: () => void;
  onNewChat: () => void;
  onSearchChange: (query: string) => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation?: (id: string, title: string) => void;
  onDeleteConversation?: (id: string) => void;
}

export function MobileSidebar({
  isOpen,
  conversations,
  activeConversationId,
  searchQuery,
  onClose,
  onNewChat,
  onSearchChange,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
}: MobileSidebarProps) {
  const prefersReducedMotion = useReducedMotion();
  const duration = prefersReducedMotion ? 0 : 0.2;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-black/60"
          />
          <motion.aside
            aria-label="Mobile navigation"
            initial={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
            transition={{ duration, ease: 'easeOut' }}
            className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-card"
          >
            <SidebarHeader isMobile onCloseMobile={onClose} />
            <SidebarNavigation
              searchQuery={searchQuery}
              onNewChat={onNewChat}
              onSearchChange={onSearchChange}
            />
            <ConversationList
              conversations={conversations}
              activeConversationId={activeConversationId}
              searchQuery={searchQuery}
              onSelectConversation={onSelectConversation}
              onRenameConversation={onRenameConversation}
              onDeleteConversation={onDeleteConversation}
            />
            <ConversationDataControls />
            <UserProfile />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
