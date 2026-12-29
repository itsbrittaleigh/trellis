import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Database } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useDatabaseById, useDatabaseMutations, useWorkspaceDatabases } from '../../hooks/useDatabase'
import { usePageMutations } from '../../hooks/usePages'
import { useWorkspaceMembers } from '../../hooks/useWorkspaces'
import { useUiStore } from '../../store/uiStore'
import { DatabaseViews } from './DatabaseViews'

export function InlineDatabaseBlock({
  databaseId,
  instanceId,
  onSelectDatabase,
}: {
  databaseId: string
  instanceId: string
  onSelectDatabase: (databaseId: string) => void
}) {
  const { user } = useAuth()
  const { activeWorkspaceId } = useUiStore()

  if (!user || !activeWorkspaceId) {
    return (
      <div
        contentEditable={false}
        className="my-2 flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs text-neutral-500"
      >
        <Database className="w-4 h-4 text-neutral-400 shrink-0" />
        <span>Embedded database — sign in to view</span>
      </div>
    )
  }

  if (!databaseId) {
    return <LinkedDatabasePicker workspaceId={activeWorkspaceId} onSelect={onSelectDatabase} />
  }

  return (
    <InlineDatabaseContent
      workspaceId={activeWorkspaceId}
      databaseId={databaseId}
      instanceId={instanceId}
    />
  )
}

function LinkedDatabasePicker({
  workspaceId,
  onSelect,
}: {
  workspaceId: string
  onSelect: (databaseId: string) => void
}) {
  const { data: databases = [], isLoading } = useWorkspaceDatabases(workspaceId)

  return (
    <div
      contentEditable={false}
      className="my-2 w-full rounded-lg border border-neutral-200 bg-neutral-50 p-4 space-y-2"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-neutral-700">
        <Database className="w-4 h-4 text-neutral-500" />
        <span>Select a database to link</span>
      </div>
      {isLoading ? (
        <p className="text-xs text-neutral-400">Loading workspace databases...</p>
      ) : databases.length === 0 ? (
        <p className="text-xs text-neutral-400">No databases found in this workspace.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {databases.map((db) => (
            <button
              key={db.id}
              type="button"
              onClick={() => onSelect(db.id)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-neutral-200 rounded-md hover:bg-neutral-100 transition"
            >
              <span>{db.icon || '🗂️'}</span>
              <span>{db.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function InlineDatabaseContent({
  workspaceId,
  databaseId,
  instanceId,
}: {
  workspaceId: string
  databaseId: string
  instanceId: string
}) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data, isLoading } = useDatabaseById(databaseId, instanceId || null)
  const { data: members = [] } = useWorkspaceMembers(workspaceId)
  const { updatePage } = usePageMutations(workspaceId)
  const dbMutations = useDatabaseMutations(databaseId, workspaceId)
  const seededRef = useRef(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')

  useEffect(() => {
    seededRef.current = false
  }, [databaseId, instanceId])

  useEffect(() => {
    if (data?.databasePage?.title !== undefined) {
      setTitleDraft(data.databasePage.title)
    }
  }, [data?.databasePage?.title])

  useEffect(() => {
    if (!isLoading && data && data.views.length === 0 && instanceId && !seededRef.current) {
      seededRef.current = true
      dbMutations.createView.mutate({
        name: 'Table',
        type: 'table',
        config: {},
        blockInstanceId: instanceId,
      })
    }
  }, [isLoading, data, instanceId, dbMutations.createView])

  const databasePage = data?.databasePage ?? null
  const properties = data?.properties ?? []
  const views = data?.views ?? []
  const rows = data?.rows ?? []
  const valuesByPage = data?.valuesByPage ?? {}
  const relations = data?.relations ?? []
  const targetValuesByPage = data?.targetValuesByPage ?? {}

  function handleUpdateMeta(patch: { title?: string; icon?: string }) {
    if (!databasePage?.id) return
    updatePage.mutate(
      { id: databasePage.id, ...patch },
      {
        onSuccess: () => {
          void qc.invalidateQueries({ queryKey: ['database_full', databaseId] })
          void qc.invalidateQueries({ queryKey: ['workspace_databases', workspaceId] })
        },
      },
    )
  }

  return (
    <div
      contentEditable={false}
      className="my-3 w-full rounded-lg border border-neutral-200 bg-white overflow-hidden"
    >
      <div className="relative flex items-center justify-between gap-2 px-3 py-2 bg-neutral-50 border-b border-neutral-200">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-neutral-900 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setEmojiOpen((o) => !o)}
            title="Change icon"
            aria-label="Change database icon"
            className="rounded hover:bg-neutral-200/70 px-1 py-0.5 transition cursor-pointer shrink-0"
          >
            {databasePage?.icon || '🗂️'}
          </button>
          <input
            type="text"
            aria-label="Database title"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => {
              const next = titleDraft.trim() || 'Untitled Database'
              setTitleDraft(next)
              if (databasePage && next !== databasePage.title) {
                handleUpdateMeta({ title: next })
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            placeholder="Untitled Database"
            className="w-full min-w-0 bg-transparent focus:outline-none placeholder-neutral-400 truncate"
          />
        </div>
        {emojiOpen && (
          <div className="absolute top-10 left-2 z-20 bg-white border border-neutral-200 rounded-lg shadow-md p-1.5 flex gap-1">
            {['🗂️', '📊', '📋', '📅', '🚀', '💡', '📚', '✅', '🎨', '🔧'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  handleUpdateMeta({ icon: emoji })
                  setEmojiOpen(false)
                }}
                className="p-1 text-sm rounded hover:bg-neutral-100"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
        {databasePage?.id && (
          <button
            type="button"
            onClick={() => navigate(`/page/${databasePage.id}`)}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60 rounded transition shrink-0"
          >
            <span>Open as full page</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="p-3 overflow-x-auto">
        {isLoading ? (
          <div className="py-4 text-xs text-neutral-400">Loading database...</div>
        ) : (
          <DatabaseViews
            properties={properties}
            views={views}
            rows={rows}
            valuesByPage={valuesByPage}
            relations={relations}
            targetValuesByPage={targetValuesByPage}
            members={members}
            onAddRow={() => dbMutations.addRow.mutate({ title: 'Untitled' })}
            onUpdateRowTitle={(id, title) => updatePage.mutate({ id, title })}
            onSetPropertyValue={(pId, propId, value) =>
              dbMutations.setPropertyValue.mutate({ pageId: pId, propertyId: propId, value })
            }
            onAddProperty={(name, type) => dbMutations.addProperty.mutate({ name, type })}
            onCreateView={(name, type) =>
              dbMutations.createView.mutate({
                name,
                type,
                blockInstanceId: instanceId || null,
              })
            }
            onUpdateViewConfig={(viewId, config) =>
              dbMutations.updateViewConfig.mutate({ viewId, config })
            }
          />
        )}
      </div>
    </div>
  )
}
