import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import type { PageComment } from '../types/database'

export function useComments(pageId: string | undefined) {
  const qc = useQueryClient()

  useEffect(() => {
    if (!pageId) return
    const ch = supabase
      .channel(`comments-${pageId}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'comments', filter: `page_id=eq.${pageId}` },
        () => qc.invalidateQueries({ queryKey: ['comments', pageId] }),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(ch)
    }
  }, [pageId, qc])

  return useQuery({
    queryKey: ['comments', pageId],
    enabled: Boolean(pageId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('*, profiles(id, display_name, avatar_url, updated_at)')
        .eq('page_id', pageId!)
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as unknown as PageComment[]
    },
  })
}

export function useCommentMutations(pageId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const invalidate = () => qc.invalidateQueries({ queryKey: ['comments', pageId] })

  const addComment = useMutation({
    mutationFn: async ({
      body,
      blockId = null,
      parentCommentId = null,
    }: {
      body: string
      blockId?: string | null
      parentCommentId?: string | null
    }) => {
      if (!user || !pageId) throw new Error('Missing user or page')
      const { error } = await supabase.from('comments').insert({
        page_id: pageId,
        block_id: blockId,
        parent_comment_id: parentCommentId,
        author_id: user.id,
        body,
      })
      if (error) throw error
    },
    onSuccess: invalidate,
  })

  const toggleResolve = useMutation({
    mutationFn: async ({ id, resolved }: { id: string; resolved: boolean }) => {
      const { error } = await supabase
        .from('comments')
        .update({ resolved_at: resolved ? null : new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })

  return { addComment, toggleResolve }
}
