import { create } from 'zustand';

interface LayoutState {
  isSidebarCollapsed: boolean;
  isMobileSidebarOpen: boolean;
  activeConversationId: string | null;
  searchQuery: string;
  toggleSidebarCollapsed: () => void;
  openMobileSidebar: () => void;
  closeMobileSidebar: () => void;
  setActiveConversation: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
}

export const useLayoutStore = create<LayoutState>((set) => ({
  isSidebarCollapsed: false,
  isMobileSidebarOpen: false,
  activeConversationId: 'conv-1',
  searchQuery: '',
  toggleSidebarCollapsed: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  openMobileSidebar: () => set({ isMobileSidebarOpen: true }),
  closeMobileSidebar: () => set({ isMobileSidebarOpen: false }),
  setActiveConversation: (id) =>
    set({
      activeConversationId: id,
      isMobileSidebarOpen: false,
    }),
  setSearchQuery: (query) => set({ searchQuery: query }),
}));
