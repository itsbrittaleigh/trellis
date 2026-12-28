import { useState, type FormEvent } from 'react'
import { Trash2, UserPlus, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useManageWorkspaceMember, useWorkspaceMembers } from '../../hooks/useWorkspaces'
import type { WorkspaceRole } from '../../types/database'

export function WorkspaceMembersModal({
  workspaceId,
  onClose,
}: {
  workspaceId: string
  onClose: () => void
}) {
  const { user } = useAuth()
  const { data: members = [] } = useWorkspaceMembers(workspaceId)
  const { addMember, updateRole, removeMember } = useManageWorkspaceMember(workspaceId)

  const [newUserId, setNewUserId] = useState('')
  const [newRole, setNewRole] = useState<WorkspaceRole>('member')
  const [error, setError] = useState<string | null>(null)

  const currentMember = members.find((m) => m.user_id === user?.id)
  const canManage = currentMember?.role === 'owner' || currentMember?.role === 'admin'

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await addMember.mutateAsync({ userId: newUserId.trim(), role: newRole })
      setNewUserId('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-white rounded-xl border border-neutral-200 shadow-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Workspace Members</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded hover:bg-neutral-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {canManage && (
          <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
            <input
              type="text"
              required
              value={newUserId}
              onChange={(e) => setNewUserId(e.target.value)}
              placeholder="User UUID to invite"
              className="flex-1 min-w-[180px] px-3 py-1.5 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
            <select
              aria-label="New member role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as WorkspaceRole)}
              className="px-2.5 py-1.5 text-sm border border-neutral-200 rounded-lg bg-white"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
              <option value="owner">Owner</option>
            </select>
            <button
              type="submit"
              disabled={addMember.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-neutral-900 rounded-lg hover:bg-neutral-800 disabled:opacity-50"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Invite
            </button>
          </form>
        )}

        {error && <p className="text-xs text-red-600">{error}</p>}

        <ul className="divide-y divide-neutral-100 max-h-64 overflow-y-auto">
          {members.map((m) => (
            <li key={m.user_id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-neutral-900 truncate">
                  {m.profiles?.display_name || m.user_id}
                </p>
                <p className="text-xs text-neutral-400 truncate">{m.user_id}</p>
              </div>
              <div className="flex items-center gap-2">
                {canManage ? (
                  <select
                    aria-label={`Role for ${m.profiles?.display_name || m.user_id}`}
                    value={m.role}
                    onChange={(e) =>
                      updateRole.mutate({ userId: m.user_id, role: e.target.value as WorkspaceRole })
                    }
                    className="px-2 py-1 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                    <option value="owner">Owner</option>
                  </select>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 capitalize">
                    {m.role}
                  </span>
                )}
                {canManage && m.user_id !== user?.id && (
                  <button
                    type="button"
                    aria-label="Remove member"
                    onClick={() => removeMember.mutate(m.user_id)}
                    className="p-1 text-neutral-400 hover:text-red-600 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
