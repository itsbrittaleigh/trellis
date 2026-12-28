import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Workspace, WorkspaceMember, WorkspaceRole } from '../types/database'
import { useAuth } from '../contexts/AuthContext'

export function useWorkspaces() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['workspaces', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workspaces')
        .select('*')
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as Workspace[]
    },
  })
}

export function useCreateWorkspace() {
  const { user } = useAuth()
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async ({ name, icon }: { name: string; icon?: string }) => {
      if (!user) throw new Error('Not authenticated')
      const { data: ws, error: wsErr } = await supabase
        .from('workspaces')
        .insert({ name, icon: icon ?? '🏠', created_by: user.id })
        .select()
        .single()
      if (wsErr) throw wsErr

      const { error: memErr } = await supabase.from('workspace_members').insert({
        workspace_id: ws.id,
        user_id: user.id,
        role: 'owner',
      })
      if (memErr) throw memErr

      return ws as Workspace
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })
}

export function useWorkspaceMembers(workspaceId: string | null) {
  return useQuery({
    queryKey: ['workspace_members', workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workspace_members')
        .select('workspace_id, user_id, role, created_at, profiles(id, display_name, avatar_url, updated_at)')
        .eq('workspace_id', workspaceId!)
      if (error) throw error
      return (data ?? []) as unknown as WorkspaceMember[]
    },
  })
}

export function useManageWorkspaceMember(workspaceId: string | null) {
  const qc = useQueryClient()

  const addMember = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: WorkspaceRole }) => {
      const { error } = await supabase
        .from('workspace_members')
        .insert({ workspace_id: workspaceId!, user_id: userId, role })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspace_members', workspaceId] }),
  })

  const updateRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: WorkspaceRole }) => {
      const { error } = await supabase
        .from('workspace_members')
        .update({ role })
        .eq('workspace_id', workspaceId!)
        .eq('user_id', userId)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspace_members', workspaceId] }),
  })

  const removeMember = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('workspace_members')
        .delete()
        .eq('workspace_id', workspaceId!)
        .eq('user_id', userId)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspace_members', workspaceId] }),
  })

  return { addMember, updateRole, removeMember }
}
