import { useEffect } from 'react'
import { ChevronsRight, Menu } from 'lucide-react'
import { Outlet, useNavigate, useParams } from 'react-router-dom'
import { useUiStore } from '../store/uiStore'
import { useWorkspaces } from '../hooks/useWorkspaces'
import { usePages } from '../hooks/usePages'
import { useCreateDatabase } from '../hooks/useDatabase'
import { Sidebar } from '../components/sidebar/Sidebar'
import { QuickSearchModal } from '../components/search/QuickSearchModal'

export function WorkspaceLayout() {
  const navigate = useNavigate()
  const { pageId } = useParams<{ pageId: string }>()
  const {
    activeWorkspaceId,
    setActiveWorkspaceId,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    setMobileDrawerOpen,
    searchOpen,
    setSearchOpen,
  } = useUiStore()

  const { data: workspaces = [] } = useWorkspaces()
  const { data: pages = [] } = usePages(activeWorkspaceId)
  const createDatabase = useCreateDatabase(activeWorkspaceId)

  useEffect(() => {
    if (!activeWorkspaceId && workspaces.length > 0) {
      setActiveWorkspaceId(workspaces[0].id)
    }
  }, [activeWorkspaceId, workspaces, setActiveWorkspaceId])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setSearchOpen])

  async function handleCreateDatabase(visibility: 'workspace' | 'private' = 'workspace') {
    const { page } = await createDatabase.mutateAsync({ title: 'Untitled Database', visibility })
    navigate(`/page/${page.id}`)
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white">
      <Sidebar onCreateDatabase={handleCreateDatabase} />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top bar for mobile menu & collapsed sidebar */}
        <div className="h-11 shrink-0 border-b border-neutral-100 px-3 flex items-center gap-2 md:hidden">
          <button
            type="button"
            aria-label="Open sidebar"
            onClick={() => setMobileDrawerOpen(true)}
            className="p-1.5 rounded hover:bg-neutral-100"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium text-neutral-700 truncate">
            {pages.find((p) => p.id === pageId)?.title || 'Notion Clone'}
          </span>
        </div>

        {sidebarCollapsed && (
          <button
            type="button"
            title="Expand sidebar"
            onClick={toggleSidebarCollapsed}
            className="hidden md:inline-flex fixed top-3 left-3 z-20 p-1.5 rounded-md bg-white border border-neutral-200 shadow-xs hover:bg-neutral-50"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        )}

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {searchOpen && (
        <QuickSearchModal
          workspaceId={activeWorkspaceId}
          localPages={pages}
          onClose={() => setSearchOpen(false)}
        />
      )}
    </div>
  )
}
