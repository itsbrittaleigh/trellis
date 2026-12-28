import { useState } from 'react'
import {
  ChevronsLeft,
  LogOut,
  Plus,
  Search,
  Settings,
  Table2,
  Trash2,
  Users,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useUiStore } from '../../store/uiStore'
import { useCreateWorkspace, useWorkspaces } from '../../hooks/useWorkspaces'
import { useFavorites, usePageMutations, usePages } from '../../hooks/usePages'
import { buildPageTree } from '../../lib/pageTree'
import { PageTreeItem } from './PageTreeItem'
import { TrashModal } from './TrashModal'
import { ProfileSettingsModal } from '../auth/ProfileSettingsModal'
import { WorkspaceMembersModal } from '../workspace/WorkspaceMembersModal'

export function Sidebar({
  onCreateDatabase,
}: {
  onCreateDatabase: (visibility?: 'workspace' | 'private') => void
}) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const {
    activeWorkspaceId,
    setActiveWorkspaceId,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    setSearchOpen,
  } = useUiStore()

  const { data: workspaces = [] } = useWorkspaces()
  const createWorkspace = useCreateWorkspace()
  const { data: pages = [] } = usePages(activeWorkspaceId)
  const { data: favorites = new Set<string>() } = useFavorites()
  const { createPage, trashPage, restorePage, deletePagePermanently, toggleFavorite } =
    usePageMutations(activeWorkspaceId)

  const [trashOpen, setTrashOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [membersOpen, setMembersOpen] = useState(false)

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0]
  const trashedPages = pages.filter((p) => p.is_trashed)
  const sharedTree = buildPageTree(pages.filter((p) => p.visibility === 'workspace'))
  const privateTree = buildPageTree(pages.filter((p) => p.visibility === 'private'))
  const favoritePages = pages.filter((p) => !p.is_trashed && favorites.has(p.id))

  async function handleNewPage(parentId: string | null = null, visibility: 'workspace' | 'private' = 'workspace') {
    const page = await createPage.mutateAsync({ parentId, visibility })
    navigate(`/page/${page.id}`)
    setMobileDrawerOpen(false)
  }

  async function handleNewWorkspace() {
    const name = window.prompt('New workspace name:')
    if (!name?.trim()) return
    const ws = await createWorkspace.mutateAsync({ name: name.trim() })
    setActiveWorkspaceId(ws.id)
  }

  const content = (
    <div className="flex flex-col h-full bg-neutral-50 border-r border-neutral-200 w-64 select-none">
      {/* Workspace Header */}
      <div className="px-3 py-2.5 flex items-center justify-between border-b border-neutral-200/70">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <select
            aria-label="Switch workspace"
            value={activeWorkspace?.id ?? ''}
            onChange={(e) => setActiveWorkspaceId(e.target.value)}
            className="text-sm font-semibold text-neutral-900 bg-transparent truncate focus:outline-none cursor-pointer max-w-[160px]"
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.icon || '🏠'} {w.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title="New workspace"
            onClick={handleNewWorkspace}
            className="p-1 rounded hover:bg-neutral-200 text-neutral-500"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Collapse sidebar"
            onClick={toggleSidebarCollapsed}
            className="hidden md:inline-flex p-1 rounded hover:bg-neutral-200 text-neutral-500"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-2 py-2 space-y-0.5 border-b border-neutral-200/70">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="w-full flex items-center justify-between px-2 py-1.5 text-sm text-neutral-600 rounded-md hover:bg-neutral-100"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            Search
          </span>
          <kbd className="text-[10px] px-1.5 py-0.5 bg-neutral-200/70 rounded text-neutral-500">⌘K</kbd>
        </button>

        <button
          type="button"
          onClick={() => handleNewPage(null, 'workspace')}
          className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-neutral-600 rounded-md hover:bg-neutral-100"
        >
          <Plus className="w-3.5 h-3.5" />
          New Page
        </button>

        <button
          type="button"
          onClick={() => {
            onCreateDatabase()
            setMobileDrawerOpen(false)
          }}
          className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-neutral-600 rounded-md hover:bg-neutral-100"
        >
          <Table2 className="w-3.5 h-3.5" />
          New Database
        </button>
      </div>

      {/* Page Trees */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
        {favoritePages.length > 0 && (
          <div>
            <p className="px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Favorites
            </p>
            {favoritePages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  navigate(`/page/${p.id}`)
                  setMobileDrawerOpen(false)
                }}
                className="w-full flex items-center gap-2 px-2 py-1 text-[13px] text-neutral-700 rounded-md hover:bg-neutral-100 truncate"
              >
                <span>{p.icon || '📄'}</span>
                <span className="truncate">{p.title || 'Untitled'}</span>
              </button>
            ))}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between px-2 mb-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Shared</p>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                title="Add shared database"
                onClick={() => {
                  onCreateDatabase('workspace')
                  setMobileDrawerOpen(false)
                }}
                className="p-0.5 rounded hover:bg-neutral-200 text-neutral-400"
              >
                <Table2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Add shared page"
                onClick={() => handleNewPage(null, 'workspace')}
                className="p-0.5 rounded hover:bg-neutral-200 text-neutral-400"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          {sharedTree.map((node) => (
            <PageTreeItem
              key={node.page.id}
              node={node}
              favorites={favorites}
              onCreateSubpage={(pid) => handleNewPage(pid, 'workspace')}
              onToggleFavorite={(pageId, isFavorite) => toggleFavorite.mutate({ pageId, isFavorite })}
              onTrash={(id) => trashPage.mutate(id)}
              onNavigate={() => setMobileDrawerOpen(false)}
            />
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between px-2 mb-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Private</p>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                title="Add private database"
                onClick={() => {
                  onCreateDatabase('private')
                  setMobileDrawerOpen(false)
                }}
                className="p-0.5 rounded hover:bg-neutral-200 text-neutral-400"
              >
                <Table2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Add private page"
                onClick={() => handleNewPage(null, 'private')}
                className="p-0.5 rounded hover:bg-neutral-200 text-neutral-400"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          {privateTree.map((node) => (
            <PageTreeItem
              key={node.page.id}
              node={node}
              favorites={favorites}
              onCreateSubpage={(pid) => handleNewPage(pid, 'private')}
              onToggleFavorite={(pageId, isFavorite) => toggleFavorite.mutate({ pageId, isFavorite })}
              onTrash={(id) => trashPage.mutate(id)}
              onNavigate={() => setMobileDrawerOpen(false)}
            />
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="px-2 py-2 border-t border-neutral-200/70 space-y-0.5">
        <button
          type="button"
          onClick={() => setTrashOpen(true)}
          className="w-full flex items-center justify-between px-2 py-1.5 text-xs text-neutral-600 rounded-md hover:bg-neutral-100"
        >
          <span className="flex items-center gap-2">
            <Trash2 className="w-3.5 h-3.5" />
            Trash
          </span>
          {trashedPages.length > 0 && (
            <span className="text-[11px] text-neutral-400">{trashedPages.length}</span>
          )}
        </button>

        {activeWorkspace && (
          <button
            type="button"
            onClick={() => setMembersOpen(true)}
            className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-neutral-600 rounded-md hover:bg-neutral-100"
          >
            <Users className="w-3.5 h-3.5" />
            Members
          </button>
        )}

        <div className="flex items-center justify-between px-2 pt-1.5">
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex items-center gap-2 text-xs font-medium text-neutral-700 hover:text-neutral-900 truncate"
          >
            <Settings className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{profile?.display_name || 'Profile'}</span>
          </button>
          <button
            type="button"
            title="Sign out"
            onClick={signOut}
            className="p-1 rounded hover:bg-neutral-200 text-neutral-500"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {trashOpen && (
        <TrashModal
          trashedPages={trashedPages}
          onRestore={(id) => restorePage.mutate(id)}
          onDeletePermanent={(id) => deletePagePermanently.mutate(id)}
          onClose={() => setTrashOpen(false)}
        />
      )}
      {profileOpen && <ProfileSettingsModal onClose={() => setProfileOpen(false)} />}
      {membersOpen && activeWorkspace && (
        <WorkspaceMembersModal workspaceId={activeWorkspace.id} onClose={() => setMembersOpen(false)} />
      )}
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      {!sidebarCollapsed && <aside className="hidden md:block shrink-0 h-screen">{content}</aside>}

      {/* Mobile drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileDrawerOpen(false)} />
          <aside className="relative z-10 h-full">{content}</aside>
        </div>
      )}
    </>
  )
}
