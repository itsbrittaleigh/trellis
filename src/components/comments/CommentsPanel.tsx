import { useState, type FormEvent } from 'react'
import { CheckCircle2, RotateCcw, X } from 'lucide-react'
import { useCommentMutations, useComments } from '../../hooks/useComments'
import { useUiStore } from '../../store/uiStore'

export function CommentsPanel({
  pageId,
  activeBlockId,
  onClose,
}: {
  pageId: string
  activeBlockId: string | null
  onClose: () => void
}) {
  const { data: comments = [] } = useComments(pageId)
  const { addComment, toggleResolve } = useCommentMutations(pageId)
  const [filter, setFilter] = useState<'open' | 'resolved'>('open')
  const [newBody, setNewBody] = useState('')
  const [replyTarget, setReplyTarget] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState('')

  const roots = comments.filter((c) => !c.parent_comment_id)
  const filteredRoots = roots.filter((c) =>
    filter === 'open' ? !c.resolved_at : Boolean(c.resolved_at),
  )

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!newBody.trim()) return
    await addComment.mutateAsync({ body: newBody.trim(), blockId: activeBlockId })
    setNewBody('')
  }

  async function handleReply(e: FormEvent, parentId: string) {
    e.preventDefault()
    if (!replyBody.trim()) return
    await addComment.mutateAsync({ body: replyBody.trim(), parentCommentId: parentId })
    setReplyBody('')
    setReplyTarget(null)
  }

  return (
    <aside className="w-80 shrink-0 border-l border-neutral-200 bg-white flex flex-col h-full">
      <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Comments</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setFilter('open')}
            className={`text-xs px-2 py-0.5 rounded ${
              filter === 'open' ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:bg-neutral-100'
            }`}
          >
            Open
          </button>
          <button
            type="button"
            onClick={() => setFilter('resolved')}
            className={`text-xs px-2 py-0.5 rounded ${
              filter === 'resolved' ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:bg-neutral-100'
            }`}
          >
            Resolved
          </button>
          <button type="button" onClick={onClose} aria-label="Close comments" className="p-1 rounded hover:bg-neutral-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <form onSubmit={handleAdd} className="p-3 border-b border-neutral-100 space-y-2">
        {activeBlockId && (
          <div className="flex items-center justify-between text-[11px] bg-neutral-100 text-neutral-600 px-2 py-1 rounded">
            <span>Commenting on block {activeBlockId.slice(0, 8)}…</span>
            <button
              type="button"
              onClick={() => useUiStore.getState().setCommentsOpen(true, null)}
              className="text-neutral-500 hover:text-neutral-900 font-medium"
            >
              Clear
            </button>
          </div>
        )}
        <textarea
          rows={2}
          value={newBody}
          onChange={(e) => setNewBody(e.target.value)}
          placeholder="Add a comment..."
          className="w-full px-2.5 py-1.5 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900"
        />
        <button
          type="submit"
          disabled={addComment.isPending}
          className="px-3 py-1 text-xs font-medium text-white bg-neutral-900 rounded-md hover:bg-neutral-800 disabled:opacity-50"
        >
          Comment
        </button>
      </form>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {filteredRoots.length === 0 ? (
          <p className="text-xs text-neutral-400 text-center py-6">No {filter} comments.</p>
        ) : (
          filteredRoots.map((thread) => {
            const replies = comments.filter((c) => c.parent_comment_id === thread.id)
            return (
              <div key={thread.id} className="border border-neutral-200 rounded-lg p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-800">
                      {thread.profiles?.display_name || 'Member'}
                    </p>
                    {thread.block_id && (
                      <span className="text-[10px] text-neutral-400">Block {thread.block_id.slice(0, 6)}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    title={thread.resolved_at ? 'Reopen' : 'Resolve'}
                    onClick={() =>
                      toggleResolve.mutate({ id: thread.id, resolved: Boolean(thread.resolved_at) })
                    }
                    className="text-neutral-400 hover:text-neutral-900"
                  >
                    {thread.resolved_at ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <p className="text-sm text-neutral-800">{thread.body}</p>

                {replies.length > 0 && (
                  <div className="pl-3 border-l-2 border-neutral-100 space-y-1.5">
                    {replies.map((r) => (
                      <div key={r.id}>
                        <p className="text-[11px] font-medium text-neutral-600">
                          {r.profiles?.display_name || 'Member'}
                        </p>
                        <p className="text-xs text-neutral-800">{r.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                {replyTarget === thread.id ? (
                  <form onSubmit={(e) => handleReply(e, thread.id)} className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Reply..."
                      className="flex-1 px-2 py-1 text-xs border border-neutral-200 rounded"
                    />
                    <button type="submit" className="px-2 py-1 text-xs bg-neutral-900 text-white rounded">
                      Send
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReplyTarget(thread.id)}
                    className="text-[11px] text-neutral-500 hover:text-neutral-800"
                  >
                    Reply
                  </button>
                )}
              </div>
            )
          })
        )}
      </div>
    </aside>
  )
}
