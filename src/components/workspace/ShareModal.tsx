import { useState } from 'react'
import { Check, Copy, Globe, Lock, Users, X } from 'lucide-react'
import type { Page, PageVisibility } from '../../types/database'

export function ShareModal({
  page,
  onUpdateVisibility,
  onTogglePublicLink,
  onClose,
}: {
  page: Page
  onUpdateVisibility: (visibility: PageVisibility) => Promise<void>
  onTogglePublicLink: (enable: boolean) => Promise<void>
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  const shareUrl = page.share_token
    ? `${window.location.origin}/share/${page.share_token}`
    : null

  async function handleVisibilityChange(visibility: PageVisibility) {
    setBusy(true)
    await onUpdateVisibility(visibility)
    setBusy(false)
  }

  async function handlePublicToggle() {
    setBusy(true)
    await onTogglePublicLink(!page.share_token)
    setBusy(false)
  }

  async function handleCopy() {
    if (!shareUrl) return
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-white rounded-xl border border-neutral-200 shadow-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Share "{page.title || 'Untitled'}"</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded hover:bg-neutral-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-neutral-500 uppercase tracking-wide">Visibility</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleVisibilityChange('private')}
              className={`flex items-center gap-2 p-2.5 text-sm rounded-lg border text-left transition ${
                page.visibility === 'private'
                  ? 'border-neutral-900 bg-neutral-50 font-medium'
                  : 'border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <div>
                <div>Private</div>
                <div className="text-[11px] text-neutral-500 font-normal">Only you</div>
              </div>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleVisibilityChange('workspace')}
              className={`flex items-center gap-2 p-2.5 text-sm rounded-lg border text-left transition ${
                page.visibility === 'workspace'
                  ? 'border-neutral-900 bg-neutral-50 font-medium'
                  : 'border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <div>
                <div>Workspace</div>
                <div className="text-[11px] text-neutral-500 font-normal">All members</div>
              </div>
            </button>
          </div>
        </div>

        <div className="border-t border-neutral-100 pt-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-neutral-600" />
              <div>
                <p className="text-sm font-medium">Public read-only link</p>
                <p className="text-xs text-neutral-500">Anyone with the link can view</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(page.share_token)}
              disabled={busy}
              onClick={handlePublicToggle}
              className={`px-3 py-1 text-xs font-medium rounded-md border transition ${
                page.share_token
                  ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                  : 'bg-neutral-900 text-white border-neutral-900 hover:bg-neutral-800'
              }`}
            >
              {page.share_token ? 'Revoke link' : 'Enable link'}
            </button>
          </div>

          {shareUrl && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Public share URL"
                className="flex-1 px-2.5 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-600"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 rounded-lg hover:bg-neutral-50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
