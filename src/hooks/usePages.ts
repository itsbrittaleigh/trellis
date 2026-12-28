import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import type { Page, PageVisibility } from '../types/database'

export function usePages(workspaceId: string | null) {
  const qc = useQueryClient()

  useEffect(() => {
    if (!workspaceId) return
    const channel = supabase
      .channel(`pages-ws-${workspaceId}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pages', filter: `workspace_id=eq.${workspaceId}` },
        () => {
          qc.invalidateQueries({ queryKey: ['pages', workspaceId] })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [workspaceId, qc])

  return useQuery({
    queryKey: ['pages', workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pages')
        .select('*')
        .eq('workspace_id', workspaceId!)
        .is('database_id', null)
        .order('position', { ascending: true })
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as Page[]
    },
  })
}

export function usePage(pageId: string | undefined) {
  return useQuery({
    queryKey: ['page', pageId],
    enabled: Boolean(pageId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pages')
        .select('*')
        .eq('id', pageId!)
        .single()
      if (error) throw error
      return data as Page
    },
  })
}

export function useFavorites() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['page_favorites', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('page_favorites')
        .select('page_id')
        .eq('user_id', user!.id)
      if (error) throw error
      return new Set((data ?? []).map((r) => r.page_id as string))
    },
  })
}

export function usePageMutations(workspaceId: string | null) {
  const { user } = useAuth()
  const qc = useQueryClient()

  const invalidate = (pageId?: string) => {
    qc.invalidateQueries({ queryKey: ['pages', workspaceId] })
    if (pageId) qc.invalidateQueries({ queryKey: ['page', pageId] })
  }

  const createPage = useMutation({
    mutationFn: async (opts: {
      parentId?: string | null
      title?: string
      icon?: string | null
      visibility?: PageVisibility
      databaseId?: string | null
    }) => {
      if (!user || !workspaceId) throw new Error('Workspace required')
      const { data, error } = await supabase
        .from('pages')
        .insert({
          workspace_id: workspaceId,
          parent_id: opts.parentId ?? null,
          database_id: opts.databaseId ?? null,
          title: opts.title ?? 'Untitled',
          icon: opts.icon ?? null,
          visibility: opts.visibility ?? 'workspace',
          created_by: user.id,
          position: Date.now(),
        })
        .select()
        .single()
      if (error) throw error
      return data as Page
    },
    onSuccess: () => invalidate(),
  })

  const updatePage = useMutation({
    mutationFn: async ({ id, ...patch }: Partial<Page> & { id: string }) => {
      const { data, error } = await supabase
        .from('pages')
        .update(patch)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data as Page
    },
    onSuccess: (data) => invalidate(data.id),
  })

  const trashPage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('pages')
        .update({ is_trashed: true, trashed_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => invalidate(),
  })

  const restorePage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('pages')
        .update({ is_trashed: false, trashed_at: null })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => invalidate(),
  })

  const deletePagePermanently = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('pages').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => invalidate(),
  })

  const toggleFavorite = useMutation({
    mutationFn: async ({ pageId, isFavorite }: { pageId: string; isFavorite: boolean }) => {
      if (!user) throw new Error('Not authenticated')
      if (isFavorite) {
        const { error } = await supabase
          .from('page_favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('page_id', pageId)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('page_favorites')
          .insert({ user_id: user.id, page_id: pageId })
        if (error) throw error
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['page_favorites', user?.id] }),
  })

  return {
    createPage,
    updatePage,
    trashPage,
    restorePage,
    deletePagePermanently,
    toggleFavorite,
  }
}
