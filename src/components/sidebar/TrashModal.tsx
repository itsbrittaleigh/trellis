import { RotateCcw, Trash2, X } from 'lucide-react'
import type { Page } from '../../types/database'

export function TrashModal({
  trashedPages,
  onRestore,
  onDeletePermanent,
  onClose,
}: {
  trashedPages: Page[]
  onRestore: (id: string) => void
  onDeletePermanent: (id: string) => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-white rounded-xl border border-neutral-200 shadow-lg p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Trash</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded hover:bg-neutral-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {trashedPages.length === 0 ? (
          <p className="text-sm text-neutral-500 py-6 text-center">Trash is empty.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 max-h-72 overflow-y-auto">
            {trashedPages.map((p) => (
              <li key={p.id} className="py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span>{p.icon || '📄'}</span>
                  <span className="text-sm truncate">{p.title || 'Untitled'}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    title="Restore"
                    onClick={() => onRestore(p.id)}
                    className="p-1.5 rounded hover:bg-neutral-100 text-neutral-600"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Delete permanently"
                    onClick={() => onDeletePermanent(p.id)}
                    className="p-1.5 rounded hover:bg-red-50 text-neutral-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
