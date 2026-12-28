import { buildPageTree, getBreadcrumbs } from './pageTree'
import type { Page } from '../types/database'

function makePage(overrides: Partial<Page> & { id: string }): Page {
  return {
    workspace_id: 'ws1',
    parent_id: null,
    database_id: null,
    title: 'Untitled',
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
    ...overrides,
  }
}

describe('pageTree helpers', () => {
  it('builds a sorted nested hierarchy and excludes trashed pages', () => {
    const pages = [
      makePage({ id: 'p2', title: 'Child B', parent_id: 'p1', position: 2 }),
      makePage({ id: 'p1', title: 'Root', parent_id: null, position: 1 }),
      makePage({ id: 'p3', title: 'Child A', parent_id: 'p1', position: 1 }),
      makePage({ id: 'p4', title: 'Deleted', parent_id: 'p1', is_trashed: true }),
    ]

    const tree = buildPageTree(pages)
    expect(tree).toHaveLength(1)
    expect(tree[0].page.id).toBe('p1')
    expect(tree[0].children.map((c) => c.page.id)).toEqual(['p3', 'p2'])
  })

  it('computes breadcrumbs from root to target page', () => {
    const pages = [
      makePage({ id: 'root', title: 'Company' }),
      makePage({ id: 'eng', title: 'Engineering', parent_id: 'root' }),
      makePage({ id: 'rfc', title: 'RFC 001', parent_id: 'eng' }),
    ]
    const trail = getBreadcrumbs(pages, 'rfc')
    expect(trail.map((p) => p.title)).toEqual(['Company', 'Engineering', 'RFC 001'])
  })
})
