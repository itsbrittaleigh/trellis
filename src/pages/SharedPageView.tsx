import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import * as Y from 'yjs'
import { useCreateBlockNote } from '@blocknote/react'
import { BlockNoteView } from '@blocknote/mantine'
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import { supabase } from '../lib/supabase'
import { InlineDatabasePortals, editorSchema } from '../components/editor/editorSchema'

interface SharedPageData {
  id: string
  title: string
  icon: string | null
  cover_url: string | null
  yjs_state: string | null
  search_text: string
  updated_at: string
}

function decodeHexOrBase64(raw: string): Uint8Array {
  if (raw.startsWith('\\x')) {
    const hex = raw.slice(2)
    const bytes = new Uint8Array(hex.length / 2)
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16)
    }
    return bytes
  }
  const bin = atob(raw)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

export function SharedPageView() {
  const { token } = useParams<{ token: string }>()
  const [page, setPage] = useState<SharedPageData | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [ydoc] = useState(() => new Y.Doc())

  useEffect(() => {
    if (!token) return
    supabase.rpc('get_shared_page', { token }).then(({ data, error }) => {
      const row = Array.isArray(data) ? data[0] : data
      if (error || !row) {
        setNotFound(true)
        return
      }
      if (row.yjs_state) {
        try {
          Y.applyUpdate(ydoc, decodeHexOrBase64(row.yjs_state))
        } catch {
          // fallback to search_text if snapshot is empty/corrupt
        }
      }
      setPage(row as SharedPageData)
    })
  }, [token, ydoc])

  const editor = useCreateBlockNote({
    schema: editorSchema,
    collaboration: {
      fragment: ydoc.getXmlFragment('document-store'),
      user: { name: 'Guest', color: '#737373' },
      provider: undefined,
    },
  })

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-3">
        <h1 className="text-xl font-semibold">Page not found or link revoked</h1>
        <p className="text-sm text-neutral-500">This public share link is no longer active.</p>
        <Link to="/login" className="text-sm font-medium text-neutral-900 underline">
          Sign in to Notion Clone
        </Link>
      </div>
    )
  }

  if (!page) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-neutral-500">
        Loading shared page...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-neutral-100 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <span>{page.icon || '📄'}</span>
          <span className="font-medium text-neutral-900">{page.title || 'Untitled'}</span>
          <span className="text-xs px-2 py-0.5 rounded bg-neutral-100 text-neutral-500">Read-only</span>
        </div>
        <Link to="/login" className="text-xs font-medium text-neutral-700 hover:text-neutral-900">
          Open app
        </Link>
      </header>

      {page.cover_url && (
        <div className="h-44 w-full overflow-hidden bg-neutral-100">
          <img src={page.cover_url} alt="" className="w-full h-full object-cover" />
        </div>
      )}

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <h1 className="text-4xl font-bold text-neutral-900 flex items-center gap-3">
          {page.icon && <span>{page.icon}</span>}
          <span>{page.title || 'Untitled'}</span>
        </h1>
        <BlockNoteView editor={editor} editable={false} theme="light" />
        <InlineDatabasePortals />
      </main>
    </div>
  )
}
