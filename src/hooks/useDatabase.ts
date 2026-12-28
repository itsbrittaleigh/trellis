import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import type {
  DatabaseProperty,
  DatabaseRecord,
  DatabaseRelation,
  DatabaseView,
  DatabaseViewType,
  Page,
  PageVisibility,
  PropertyConfig,
  PropertyType,
  ViewConfig,
} from '../types/database'
import type { ValuesByPage } from '../lib/databaseEngine'

export function useCreateDatabase(workspaceId: string | null) {
  const { user } = useAuth()
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (opts: string | { title?: string; visibility?: PageVisibility } = {}) => {
      if (!user || !workspaceId) throw new Error('Workspace required')
      const title = typeof opts === 'string' ? opts : opts.title ?? 'Untitled Database'
      const visibility = typeof opts === 'string' ? 'workspace' : opts.visibility ?? 'workspace'

      const { data: page, error: pErr } = await supabase
        .from('pages')
        .insert({
          workspace_id: workspaceId,
          title,
          icon: '🗂️',
          visibility,
          created_by: user.id,
          position: Date.now(),
        })
        .select()
        .single()
      if (pErr) throw pErr

      const { data: db, error: dErr } = await supabase
        .from('databases')
        .insert({ page_id: page.id, workspace_id: workspaceId })
        .select()
        .single()
      if (dErr) throw dErr

      await supabase.from('database_properties').insert([
        { database_id: db.id, name: 'Name', type: 'title', config: {}, position: 0 },
        {
          database_id: db.id,
          name: 'Status',
          type: 'select',
          config: {
            options: [
              { id: 'todo', label: 'To Do', color: '#e5e7eb' },
              { id: 'in_progress', label: 'In Progress', color: '#dbeafe' },
              { id: 'done', label: 'Done', color: '#dcfce7' },
            ],
          },
          position: 1,
        },
        { database_id: db.id, name: 'Due Date', type: 'date', config: {}, position: 2 },
      ])

      const { data: statusProp } = await supabase
        .from('database_properties')
        .select('id')
        .eq('database_id', db.id)
        .eq('name', 'Status')
        .single()

      await supabase.from('database_views').insert([
        { database_id: db.id, name: 'Table', type: 'table', config: {}, position: 0 },
        {
          database_id: db.id,
          name: 'Board',
          type: 'board',
          config: { groupByPropertyId: statusProp?.id },
          position: 1,
        },
      ])

      return { page: page as Page, database: db as DatabaseRecord }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pages', workspaceId] })
    },
  })
}

export function useDatabaseByPage(pageId: string | undefined) {
  const qc = useQueryClient()

  const dbQuery = useQuery({
    queryKey: ['database_by_page', pageId],
    enabled: Boolean(pageId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('databases')
        .select('*')
        .eq('page_id', pageId!)
        .maybeSingle()
      if (error) throw error
      return data as DatabaseRecord | null
    },
  })

  const dbId = dbQuery.data?.id

  useEffect(() => {
    if (!dbId) return
    const ch = supabase
      .channel(`db-${dbId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'database_properties' }, () =>
        qc.invalidateQueries({ queryKey: ['database_full', dbId] }),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'database_views' }, () =>
        qc.invalidateQueries({ queryKey: ['database_full', dbId] }),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'database_property_values' }, () =>
        qc.invalidateQueries({ queryKey: ['database_full', dbId] }),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'database_relations' }, () =>
        qc.invalidateQueries({ queryKey: ['database_full', dbId] }),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(ch)
    }
  }, [dbId, qc])

  const fullQuery = useQuery({
    queryKey: ['database_full', dbId],
    enabled: Boolean(dbId),
    queryFn: async () => {
      const [propsRes, viewsRes, rowsRes] = await Promise.all([
        supabase
          .from('database_properties')
          .select('*')
          .eq('database_id', dbId!)
          .order('position', { ascending: true }),
        supabase
          .from('database_views')
          .select('*')
          .eq('database_id', dbId!)
          .order('position', { ascending: true }),
        supabase
          .from('pages')
          .select('*')
          .eq('database_id', dbId!)
          .eq('is_trashed', false)
          .order('position', { ascending: true }),
      ])

      const properties = (propsRes.data ?? []) as DatabaseProperty[]
      const views = (viewsRes.data ?? []) as DatabaseView[]
      const rows = (rowsRes.data ?? []) as Page[]
      const rowIds = rows.map((r) => r.id)

      let valuesByPage: ValuesByPage = {}
      let relations: DatabaseRelation[] = []
      let targetValuesByPage: ValuesByPage = {}

      if (rowIds.length > 0) {
        const [valsRes, relsRes] = await Promise.all([
          supabase.from('database_property_values').select('*').in('page_id', rowIds),
          supabase.from('database_relations').select('*').in('source_page_id', rowIds),
        ])
        for (const v of valsRes.data ?? []) {
          valuesByPage[v.page_id] = valuesByPage[v.page_id] ?? {}
          valuesByPage[v.page_id][v.property_id] = v.value
        }
        relations = (relsRes.data ?? []) as DatabaseRelation[]

        const targetIds = Array.from(new Set(relations.map((r) => r.target_page_id)))
        if (targetIds.length > 0) {
          const { data: tVals } = await supabase
            .from('database_property_values')
            .select('*')
            .in('page_id', targetIds)
          for (const v of tVals ?? []) {
            targetValuesByPage[v.page_id] = targetValuesByPage[v.page_id] ?? {}
            targetValuesByPage[v.page_id][v.property_id] = v.value
          }
        }
      }

      return { properties, views, rows, valuesByPage, relations, targetValuesByPage }
    },
  })

  return { database: dbQuery.data, ...fullQuery }
}

export function useDatabaseMutations(databaseId: string | undefined, workspaceId: string | null) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const invalidate = () => qc.invalidateQueries({ queryKey: ['database_full', databaseId] })

  const addRow = useMutation({
    mutationFn: async (opts: string | { title?: string; visibility?: PageVisibility } = {}) => {
      if (!user || !workspaceId || !databaseId) throw new Error('Missing context')
      const title = typeof opts === 'string' ? opts : opts.title ?? 'Untitled'
      const visibility = typeof opts === 'string' ? 'workspace' : opts.visibility ?? 'workspace'
      const { data, error } = await supabase
        .from('pages')
        .insert({
          workspace_id: workspaceId,
          database_id: databaseId,
          title,
          visibility,
          created_by: user.id,
          position: Date.now(),
        })
        .select()
        .single()
      if (error) throw error
      return data as Page
    },
    onSuccess: invalidate,
  })

  const setPropertyValue = useMutation({
    mutationFn: async ({ pageId, propertyId, value }: { pageId: string; propertyId: string; value: unknown }) => {
      const { error } = await supabase
        .from('database_property_values')
        .upsert({ page_id: pageId, property_id: propertyId, value }, { onConflict: 'page_id,property_id' })
      if (error) throw error
    },
    onSuccess: invalidate,
  })

  const addProperty = useMutation({
    mutationFn: async ({ name, type, config = {} }: { name: string; type: PropertyType; config?: PropertyConfig }) => {
      const { error } = await supabase
        .from('database_properties')
        .insert({ database_id: databaseId!, name, type, config, position: Date.now() })
      if (error) throw error
    },
    onSuccess: invalidate,
  })

  const createView = useMutation({
    mutationFn: async ({ name, type, config = {} }: { name: string; type: DatabaseViewType; config?: ViewConfig }) => {
      const { data, error } = await supabase
        .from('database_views')
        .insert({ database_id: databaseId!, name, type, config, position: Date.now() })
        .select()
        .single()
      if (error) throw error
      return data as DatabaseView
    },
    onSuccess: invalidate,
  })

  const updateViewConfig = useMutation({
    mutationFn: async ({ viewId, config }: { viewId: string; config: ViewConfig }) => {
      const { error } = await supabase
        .from('database_views')
        .update({ config })
        .eq('id', viewId)
      if (error) throw error
    },
    onSuccess: invalidate,
  })

  const toggleRelation = useMutation({
    mutationFn: async ({
      sourcePageId,
      sourcePropertyId,
      targetPageId,
      linked,
    }: {
      sourcePageId: string
      sourcePropertyId: string
      targetPageId: string
      linked: boolean
    }) => {
      if (linked) {
        const { error } = await supabase
          .from('database_relations')
          .delete()
          .eq('source_page_id', sourcePageId)
          .eq('source_property_id', sourcePropertyId)
          .eq('target_page_id', targetPageId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('database_relations').insert({
          source_page_id: sourcePageId,
          source_property_id: sourcePropertyId,
          target_page_id: targetPageId,
        })
        if (error) throw error
      }
    },
    onSuccess: invalidate,
  })

  return { addRow, setPropertyValue, addProperty, createView, updateViewConfig, toggleRelation }
}
