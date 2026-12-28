import { useEffect, useState } from 'react'
import { FileText, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Page } from '../../types/database'

export function QuickSearchModal({
  workspaceId,
  localPages,
  onClose,
}: {
  workspaceId: string | null
  localPages: Page[]
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Page[]>(localPages.filter((p) => !p.is_trashed).slice(0, 12))
  const [selectedIndex, setSelectedIndex] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setResults(localPages.filter((p) => !p.is_trashed).slice(0, 12))
      setSelectedIndex(0)
      return
    }

    let cancelled = false
    const timer = setTimeout(async () => {
      if (workspaceId) {
        const { data } = await supabase
          .from('pages')
          .select('*')
          .eq('workspace_id', workspaceId)
          .eq('is_trashed', false)
          .textSearch('search_vector', trimmed, { type: 'websearch' })
          .limit(15)
        if (!cancelled && data && data.length > 0) {
          setResults(data as Page[])
          setSelectedIndex(0)
          return
        }
      }
      // Fallback substring match for partial words
      const q = trimmed.toLowerCase()
      const filtered = localPages.filter(
        (p) =>
          !p.is_trashed &&
          (p.title.toLowerCase().includes(q) || p.search_text.toLowerCase().includes(q)),
      )
      if (!cancelled) {
        setResults(filtered.slice(0, 15))
        setSelectedIndex(0)
      }
    }, 150)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, workspaceId, localPages])

  function openPage(id: string) {
    navigate(`/page/${id}`)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-20 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-white rounded-xl border border-neutral-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-neutral-100">
          <Search className="w-4 h-4 text-neutral-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setSelectedIndex((i) => Math.min(i + 1, Math.max(0, results.length - 1)))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setSelectedIndex((i) => Math.max(i - 1, 0))
              } else if (e.key === 'Enter' && results[selectedIndex]) {
                openPage(results[selectedIndex].id)
              } else if (e.key === 'Escape') {
                onClose()
              }
            }}
            placeholder="Search page titles and content..."
            className="flex-1 text-sm focus:outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded hover:bg-neutral-100">
            <X className="w-4 h-4 text-neutral-400" />
          </button>
        </div>

        <ul className="max-h-80 overflow-y-auto py-1">
          {results.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-neutral-400">No matching pages found</li>
          ) : (
            results.map((page, idx) => (
              <li key={page.id}>
                <button
                  type="button"
                  onClick={() => openPage(page.id)}
                  className={`w-full px-4 py-2 flex items-center gap-2.5 text-left text-sm ${
                    idx === selectedIndex ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                  }`}
                >
                  <span className="shrink-0">
                    {page.icon || <FileText className="w-4 h-4 text-neutral-400" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-neutral-900 truncate">{page.title || 'Untitled'}</div>
                    {page.search_text && (
                      <div className="text-xs text-neutral-400 truncate">{page.search_text}</div>
                    )}
                  </div>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}
