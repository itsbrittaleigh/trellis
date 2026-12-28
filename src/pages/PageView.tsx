import { useState } from 'react'
import { MessageSquare, Share2 } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { usePage, usePageMutations, usePages } from '../hooks/usePages'
import { useDatabaseByPage, useDatabaseMutations } from '../hooks/useDatabase'
import { useWorkspaceMembers } from '../hooks/useWorkspaces'
import { useUiStore } from '../store/uiStore'
import { getBreadcrumbs } from '../lib/pageTree'
import type { PresencePeer } from '../lib/yjsProvider'
import { CollaborativeEditor } from '../components/editor/CollaborativeEditor'
import { DatabaseViews } from '../components/database/DatabaseViews'
import { ShareModal } from '../components/workspace/ShareModal'
import { CommentsPanel } from '../components/comments/CommentsPanel'

export function PageView() {
  const { pageId } = useParams<{ pageId: string }>()
  const { activeWorkspaceId, commentsOpen, activeCommentBlockId, setCommentsOpen } = useUiStore()
  const { data: page, isLoading } = usePage(pageId)
  const { data: allPages = [] } = usePages(activeWorkspaceId)
  const { data: members = [] } = useWorkspaceMembers(activeWorkspaceId)
  const { updatePage } = usePageMutations(activeWorkspaceId)

  const { database, data: dbData } = useDatabaseByPage(pageId)
  const properties = dbData?.properties ?? []
  const views = dbData?.views ?? []
  const rows = dbData?.rows ?? []
  const valuesByPage = dbData?.valuesByPage ?? {}
  const relations = dbData?.relations ?? []
  const targetValuesByPage = dbData?.targetValuesByPage ?? {}
  const dbMutations = useDatabaseMutations(database?.id, activeWorkspaceId)

  const [shareOpen, setShareOpen] = useState(false)
  const [peers, setPeers] = useState<PresencePeer[]>([])
  const [dbEmojiOpen, setDbEmojiOpen] = useState(false)

  if (!pageId) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-neutral-400">
        Select or create a page from the sidebar.
      </div>
    )
  }

  if (isLoading || !page) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-neutral-400">
        Loading page...
      </div>
    )
  }

  const breadcrumbs = getBreadcrumbs(allPages, page.id)

  async function handleTogglePublicLink(enable: boolean) {
    const share_token = enable ? crypto.randomUUID().replace(/-/g, '').slice(0, 16) : null
    await updatePage.mutateAsync({ id: page!.id, share_token })
  }

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Page Top Bar */}
        <div className="h-11 shrink-0 px-4 border-b border-neutral-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-neutral-500 truncate">
            {breadcrumbs.map((b, idx) => (
              <span key={b.id} className="flex items-center gap-1.5 truncate">
                {idx > 0 && <span>/</span>}
                <span className="truncate">{b.icon || '📄'} {b.title || 'Untitled'}</span>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live Presence Avatars */}
            <div className="flex -space-x-1.5">
              {peers.map((p) => (
                <span
                  key={p.userId}
                  title={p.name}
                  style={{ backgroundColor: p.color }}
                  className="w-6 h-6 rounded-full text-[11px] font-medium text-white flex items-center justify-center ring-2 ring-white"
                >
                  {p.name.charAt(0).toUpperCase()}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-neutral-200 rounded-md hover:bg-neutral-50"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>

            <button
              type="button"
              onClick={() => setCommentsOpen(!commentsOpen)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-neutral-200 rounded-md hover:bg-neutral-50"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Comments
            </button>
          </div>
        </div>

        {/* Main Content: Database OR Collaborative Page */}
        {database ? (
          <div className="p-6 sm:p-10 space-y-6">
            <div className="relative">
              <h1 className="text-3xl font-bold text-neutral-900 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDbEmojiOpen((o) => !o)}
                  title="Change icon"
                  className="rounded-md hover:bg-neutral-100 px-1 transition cursor-pointer"
                >
                  {page.icon || '🗂️'}
                </button>
                <input
                  key={page.id}
                  type="text"
                  defaultValue={page.title}
                  onBlur={(e) => {
                    const next = e.target.value.trim() || 'Untitled Database'
                    if (next !== page.title) updatePage.mutate({ id: page.id, title: next })
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                  }}
                  placeholder="Untitled Database"
                  className="w-full bg-transparent focus:outline-none placeholder-neutral-300"
                />
              </h1>
              {dbEmojiOpen && (
                <div className="absolute top-12 left-0 z-20 bg-white border border-neutral-200 rounded-lg shadow-md p-2 flex gap-1">
                  {['🗂️', '📊', '📋', '📅', '🚀', '💡', '📚', '✅', '🎨', '🔧'].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        updatePage.mutate({ id: page.id, icon: emoji })
                        setDbEmojiOpen(false)
                      }}
                      className="p-1.5 text-base rounded hover:bg-neutral-100"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <DatabaseViews
              properties={properties}
              views={views}
              rows={rows}
              valuesByPage={valuesByPage}
              relations={relations}
              targetValuesByPage={targetValuesByPage}
              members={members}
              onAddRow={() => dbMutations.addRow.mutate({ title: 'Untitled', visibility: page.visibility })}
              onUpdateRowTitle={(id, title) => updatePage.mutate({ id, title })}
              onSetPropertyValue={(pId, propId, value) =>
                dbMutations.setPropertyValue.mutate({ pageId: pId, propertyId: propId, value })
              }
              onAddProperty={(name, type) => dbMutations.addProperty.mutate({ name, type })}
              onCreateView={(name, type) => dbMutations.createView.mutate({ name, type })}
              onUpdateViewConfig={(viewId, config) => dbMutations.updateViewConfig.mutate({ viewId, config })}
            />
          </div>
        ) : (
          <CollaborativeEditor
            page={page}
            onUpdateMeta={(patch) => updatePage.mutate({ id: page.id, ...patch })}
            onOpenBlockComment={(blockId) => setCommentsOpen(true, blockId)}
            onPresenceChange={setPeers}
          />
        )}
      </div>

      {commentsOpen && (
        <CommentsPanel
          pageId={page.id}
          activeBlockId={activeCommentBlockId}
          onClose={() => setCommentsOpen(false)}
        />
      )}

      {shareOpen && (
        <ShareModal
          page={page}
          onUpdateVisibility={async (visibility) => {
            await updatePage.mutateAsync({ id: page.id, visibility })
            if (database && rows.length > 0) {
              await Promise.all(rows.map((r) => updatePage.mutateAsync({ id: r.id, visibility })))
            }
          }}
          onTogglePublicLink={handleTogglePublicLink}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  )
}
