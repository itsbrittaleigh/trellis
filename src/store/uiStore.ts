import { create } from 'zustand'

interface UiState {
  activeWorkspaceId: string | null
  sidebarCollapsed: boolean
  mobileDrawerOpen: boolean
  searchOpen: boolean
  commentsOpen: boolean
  activeCommentBlockId: string | null
  setActiveWorkspaceId: (id: string | null) => void
  toggleSidebarCollapsed: () => void
  setMobileDrawerOpen: (open: boolean) => void
  setSearchOpen: (open: boolean) => void
  setCommentsOpen: (open: boolean, blockId?: string | null) => void
}

export const useUiStore = create<UiState>((set) => ({
  activeWorkspaceId: localStorage.getItem('notion_clone_workspace_id'),
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  searchOpen: false,
  commentsOpen: false,
  activeCommentBlockId: null,
  setActiveWorkspaceId: (id) => {
    if (id) localStorage.setItem('notion_clone_workspace_id', id)
    else localStorage.removeItem('notion_clone_workspace_id')
    set({ activeWorkspaceId: id })
  },
  toggleSidebarCollapsed: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileDrawerOpen: (open) => set({ mobileDrawerOpen: open }),
  setSearchOpen: (open) => set({ searchOpen: open }),
  setCommentsOpen: (open, blockId = null) =>
    set({ commentsOpen: open, activeCommentBlockId: blockId }),
}))
