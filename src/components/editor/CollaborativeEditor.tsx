import { useEffect, useMemo, useRef, useState } from 'react'
import * as Y from 'yjs'
import { filterSuggestionItems } from '@blocknote/core'
import {
  BlockColorsItem,
  DragHandleMenu,
  FormattingToolbar,
  FormattingToolbarController,
  getDefaultReactSlashMenuItems,
  getFormattingToolbarItems,
  RemoveBlockItem,
  SideMenu,
  SideMenuController,
  SuggestionMenuController,
  useComponentsContext,
  useCreateBlockNote,
} from '@blocknote/react'
import { BlockNoteView } from '@blocknote/mantine'
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import { Database, ImagePlus, Link2, MessageSquare, Smile } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useCreateDatabase } from '../../hooks/useDatabase'
import {
  bytesToHex,
  extractPlainText,
  hexOrBase64ToBytes,
  SupabaseYjsProvider,
  type PresencePeer,
} from '../../lib/yjsProvider'
import { uploadWorkspaceMedia } from '../../lib/storage'
import type { Page } from '../../types/database'
import { InlineDatabasePortals, editorSchema, type TrellisBlockNoteEditor } from './editorSchema'

const EMOJI_CHOICES = ['📄', '📝', '📌', '🚀', '💡', '📚', '✅', '🗂️', '🎨', '🔧']
const CURSOR_COLORS = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2']

function pickColor(userId: string): string {
  let hash = 0
  for (let i = 0; i < userId.length; i++) hash = (hash * 31 + userId.charCodeAt(i)) | 0
  return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length]
}

function InlineCommentButton({
  onComment,
}: {
  onComment: () => void
}) {
  const Components = useComponentsContext()!
  return (
    <Components.FormattingToolbar.Button
      mainTooltip="Comment on block"
      onClick={onComment}
    >
      <span className="inline-flex items-center gap-1 text-xs font-medium px-1">
        <MessageSquare className="w-3.5 h-3.5" />
        Comment
      </span>
    </Components.FormattingToolbar.Button>
  )
}

function BlockCommentMenuItem({
  onClick,
}: {
  onClick: () => void
}) {
  const Components = useComponentsContext()!
  return (
    <Components.Generic.Menu.Item onClick={onClick}>
      Comment
    </Components.Generic.Menu.Item>
  )
}

function insertInlineDatabaseBlock(
  editor: TrellisBlockNoteEditor,
  targetBlockId: string,
  props: { databaseId: string; instanceId: string },
) {
  queueMicrotask(() => {
    const targetBlock = editor.getBlock(targetBlockId) ?? editor.getTextCursorPosition().block
    const newBlock = { type: 'inlineDatabase' as const, props }
    const isEmptyOrSlash =
      Array.isArray(targetBlock.content) &&
      (targetBlock.content.length === 0 ||
        (targetBlock.content.length === 1 &&
          targetBlock.content[0].type === 'text' &&
          targetBlock.content[0].text === '/'))

    if (isEmptyOrSlash) {
      editor.updateBlock(targetBlock, newBlock)
      editor.insertBlocks([{ type: 'paragraph' }], targetBlock.id, 'after')
    } else {
      editor.insertBlocks([newBlock, { type: 'paragraph' }], targetBlock, 'after')
    }
  })
}

export function CollaborativeEditor({
  page,
  onUpdateMeta,
  onOpenBlockComment,
  onPresenceChange,
}: {
  page: Page
  onUpdateMeta: (patch: Partial<Page>) => void
  onOpenBlockComment?: (blockId: string | null) => void
  onPresenceChange?: (peers: PresencePeer[]) => void
}) {
  const { user, profile } = useAuth()
  const createDatabase = useCreateDatabase(page.workspace_id)
  const [title, setTitle] = useState(page.title)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const editorContainerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setTitle(page.title)
  }, [page.id, page.title])

  const { ydoc, provider } = useMemo(() => {
    const doc = new Y.Doc()
    if (page.yjs_state) {
      try {
        Y.applyUpdate(doc, hexOrBase64ToBytes(page.yjs_state))
      } catch {
        // ignore empty/invalid initial state
      }
    }
    const prov = new SupabaseYjsProvider(
      supabase,
      page.id,
      doc,
      {
        userId: user?.id ?? 'anon',
        name: profile?.display_name || user?.email || 'Collaborator',
        color: pickColor(user?.id ?? 'anon'),
      },
      onPresenceChange,
      false,
    )
    return { ydoc: doc, provider: prov }
    // Re-create Y.Doc & provider only when switching pages
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.id])

  useEffect(() => {
    void provider.connect()
    return () => {
      provider.destroy()
    }
  }, [provider])

  useEffect(() => {
    return () => {
      ydoc.destroy()
    }
  }, [ydoc])

  const editor = useCreateBlockNote(
    {
      schema: editorSchema,
      collaboration: {
        provider,
        fragment: ydoc.getXmlFragment('document-store'),
        user: {
          name: profile?.display_name || user?.email || 'Collaborator',
          color: pickColor(user?.id ?? 'anon'),
        },
      },
      uploadFile: (file) => uploadWorkspaceMedia(page.workspace_id, page.id, file),
    },
    [page.id, provider, ydoc],
  )

  useEffect(() => {
    const persistSnapshot = async () => {
      const stateHex = bytesToHex(Y.encodeStateAsUpdate(ydoc))
      const searchText = extractPlainText(editor.document as unknown[])
      await supabase
        .from('pages')
        .update({ yjs_state: stateHex, search_text: searchText })
        .eq('id', page.id)
    }

    const onUpdate = (_update: Uint8Array, origin: unknown) => {
      if (origin === 'remote') return
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        void persistSnapshot()
      }, 2000)
    }

    ydoc.on('update', onUpdate)
    return () => {
      ydoc.off('update', onUpdate)
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
        void persistSnapshot()
      }
    }
  }, [ydoc, editor, page.id])

  useEffect(() => {
    const container = editorContainerRef.current
    if (!container) return

    const stopSelectMouseDown = (e: Event) => {
      e.stopPropagation()
    }

    const bindSelects = () => {
      container
        .querySelectorAll('.bn-block-content[data-content-type="codeBlock"] select')
        .forEach((sel) => {
          sel.removeEventListener('mousedown', stopSelectMouseDown)
          sel.addEventListener('mousedown', stopSelectMouseDown)
        })
    }

    bindSelects()
    const observer = new MutationObserver(bindSelects)
    observer.observe(container, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      container
        .querySelectorAll('.bn-block-content[data-content-type="codeBlock"] select')
        .forEach((sel) => sel.removeEventListener('mousedown', stopSelectMouseDown))
    }
  }, [page.id])

  async function handleCoverUpload(file: File) {
    const url = await uploadWorkspaceMedia(page.workspace_id, page.id, file)
    onUpdateMeta({ cover_url: url })
  }

  return (
    <div className="w-full">
      {page.cover_url && (
        <div className="relative h-44 w-full bg-neutral-100 overflow-hidden group">
          <img src={page.cover_url} alt="" className="w-full h-full object-cover" />
          <label className="hidden group-hover:inline-flex items-center gap-1.5 absolute bottom-3 right-4 px-2.5 py-1 text-xs font-medium bg-white/90 rounded-md shadow cursor-pointer hover:bg-white">
            <ImagePlus className="w-3.5 h-3.5" />
            Change cover
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void handleCoverUpload(f)
              }}
            />
          </label>
        </div>
      )}

      <div className="max-w-3xl mx-auto px-6 sm:px-10 pt-8 pb-24 space-y-4">
        {/* Page Header Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400 relative">
          <button
            type="button"
            onClick={() => setEmojiOpen((o) => !o)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-neutral-100 hover:text-neutral-700"
          >
            <Smile className="w-3.5 h-3.5" />
            {page.icon ? 'Change icon' : 'Add icon'}
          </button>

          {!page.cover_url && (
            <label className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-neutral-100 hover:text-neutral-700 cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              Add cover
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void handleCoverUpload(f)
                }}
              />
            </label>
          )}

          {emojiOpen && (
            <div className="absolute top-8 left-0 z-20 bg-white border border-neutral-200 rounded-lg shadow-md p-2 flex gap-1">
              {EMOJI_CHOICES.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onUpdateMeta({ icon: emoji })
                    setEmojiOpen(false)
                  }}
                  className="p-1.5 text-base rounded hover:bg-neutral-100"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Title */}
        <div className="flex items-center gap-3">
          {page.icon && (
            <button
              type="button"
              onClick={() => setEmojiOpen((o) => !o)}
              title="Change icon"
              className="text-4xl rounded-md hover:bg-neutral-100 px-1 transition cursor-pointer"
            >
              {page.icon}
            </button>
          )}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => {
              if (title !== page.title) onUpdateMeta({ title: title || 'Untitled' })
            }}
            placeholder="Untitled"
            className="w-full text-3xl sm:text-4xl font-bold text-neutral-900 placeholder-neutral-300 focus:outline-none bg-transparent"
          />
        </div>

        {/* BlockNote Canvas */}
        <div ref={editorContainerRef} className="-mx-4">
          <BlockNoteView
            editor={editor}
            theme="light"
            formattingToolbar={false}
            sideMenu={false}
            slashMenu={false}
          >
            <SuggestionMenuController
              triggerCharacter="/"
              getItems={async (query) =>
                filterSuggestionItems(
                  [
                    ...getDefaultReactSlashMenuItems(editor),
                    {
                      title: 'Database - Inline',
                      subtext: 'Create a new database inline on this page',
                      group: 'Database',
                      aliases: ['database', 'inline', 'table'],
                      icon: <Database className="w-4 h-4" />,
                      onItemClick: async () => {
                        const targetId = editor.getTextCursorPosition().block.id
                        const res = await createDatabase.mutateAsync({
                          title: 'Untitled Database',
                          visibility: page.visibility,
                          parentId: page.id,
                        })
                        insertInlineDatabaseBlock(editor, targetId, {
                          databaseId: res.database.id,
                          instanceId: crypto.randomUUID(),
                        })
                      },
                    },
                    {
                      title: 'Linked view of database',
                      subtext: 'Embed an existing workspace database',
                      group: 'Database',
                      aliases: ['linked', 'embed', 'database'],
                      icon: <Link2 className="w-4 h-4" />,
                      onItemClick: () => {
                        const targetId = editor.getTextCursorPosition().block.id
                        insertInlineDatabaseBlock(editor, targetId, {
                          databaseId: '',
                          instanceId: crypto.randomUUID(),
                        })
                      },
                    },
                  ],
                  query,
                )
              }
            />
            <FormattingToolbarController
              formattingToolbar={() => (
                <FormattingToolbar>
                  {getFormattingToolbarItems()}
                  {onOpenBlockComment && (
                    <InlineCommentButton
                      onComment={() => {
                        const currentBlock = editor.getTextCursorPosition().block
                        onOpenBlockComment(currentBlock?.id ?? null)
                      }}
                    />
                  )}
                </FormattingToolbar>
              )}
            />
            <SideMenuController
              sideMenu={(props) => (
                <SideMenu
                  {...props}
                  dragHandleMenu={(dragProps) => (
                    <DragHandleMenu {...dragProps}>
                      <RemoveBlockItem {...dragProps}>Delete</RemoveBlockItem>
                      <BlockColorsItem {...dragProps}>Colors</BlockColorsItem>
                      {onOpenBlockComment && (
                        <BlockCommentMenuItem
                          onClick={() => onOpenBlockComment(dragProps.block.id)}
                        />
                      )}
                    </DragHandleMenu>
                  )}
                />
              )}
            />
          </BlockNoteView>
          <InlineDatabasePortals />
        </div>
      </div>
    </div>
  )
}
