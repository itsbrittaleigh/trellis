import { applyViewFiltersAndSorts, computeRollupValue } from './databaseEngine'
import type { DatabaseProperty, DatabaseRelation, Page } from '../types/database'

function makeRow(id: string, title: string): Page {
  return {
    id,
    workspace_id: 'ws1',
    parent_id: null,
    database_id: 'db1',
    title,
    icon: null,
    cover_url: null,
    visibility: 'workspace',
    share_token: null,
    is_trashed: false,
    trashed_at: null,
    position: 0,
    yjs_state: null,
    search_text: '',
    created_by: 'u1',
    created_at: '',
    updated_at: '',
  }
}

const props: DatabaseProperty[] = [
  { id: 'p-title', database_id: 'db1', name: 'Name', type: 'title', config: {}, position: 0 },
  { id: 'p-status', database_id: 'db1', name: 'Status', type: 'select', config: {}, position: 1 },
  { id: 'p-prio', database_id: 'db1', name: 'Priority', type: 'number', config: {}, position: 2 },
  { id: 'p-rel', database_id: 'db1', name: 'Tasks', type: 'relation', config: { targetDatabaseId: 'db2' }, position: 3 },
  {
    id: 'p-roll-count',
    database_id: 'db1',
    name: 'Task Count',
    type: 'rollup',
    config: { relationPropertyId: 'p-rel', aggregation: 'count' },
    position: 4,
  },
  {
    id: 'p-roll-sum',
    database_id: 'db1',
    name: 'Total Hours',
    type: 'rollup',
    config: { relationPropertyId: 'p-rel', targetPropertyId: 't-hours', aggregation: 'sum' },
    position: 5,
  },
]

describe('databaseEngine', () => {
  it('filters and multi-column sorts database rows', () => {
    const rows = [
      makeRow('r1', 'Alpha'),
      makeRow('r2', 'Beta'),
      makeRow('r3', 'Gamma'),
    ]
    const values = {
      r1: { 'p-status': 'In Progress', 'p-prio': 2 },
      r2: { 'p-status': 'Done', 'p-prio': 1 },
      r3: { 'p-status': 'In Progress', 'p-prio': 1 },
    }

    const result = applyViewFiltersAndSorts(
      rows,
      props,
      {
        filters: [{ propertyId: 'p-status', operator: 'equals', value: 'In Progress' }],
        sorts: [{ propertyId: 'p-prio', direction: 'asc' }],
      },
      values,
      [],
      {},
    )

    expect(result.map((r) => r.id)).toEqual(['r3', 'r1'])
  })

  it('computes rollup count and sum across database_relations', () => {
    const relations: DatabaseRelation[] = [
      { source_page_id: 'r1', source_property_id: 'p-rel', target_page_id: 't1' },
      { source_page_id: 'r1', source_property_id: 'p-rel', target_page_id: 't2' },
    ]
    const targetValues = {
      t1: { 't-hours': 3 },
      t2: { 't-hours': 5 },
    }

    expect(computeRollupValue('r1', props[4], relations, targetValues)).toBe(2)
    expect(computeRollupValue('r1', props[5], relations, targetValues)).toBe(8)
  })
})
