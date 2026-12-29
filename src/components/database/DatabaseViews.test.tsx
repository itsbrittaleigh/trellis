import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import type { DatabaseProperty, DatabaseView, Page } from '../../types/database'
import { DatabaseViews } from './DatabaseViews'

const properties: DatabaseProperty[] = [
  { id: 'p-title', database_id: 'db1', name: 'Name', type: 'title', config: {}, position: 0 },
  { id: 'p-status', database_id: 'db1', name: 'Status', type: 'select', config: {}, position: 1 },
]

const views: DatabaseView[] = [
  { id: 'v1', database_id: 'db1', block_instance_id: null, name: 'Table', type: 'table', config: {}, position: 0 },
]

const rows: Page[] = [
  {
    id: 'r1',
    workspace_id: 'ws1',
    parent_id: null,
    database_id: 'db1',
    title: 'Beta',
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
  },
]

describe('DatabaseViews Sort UI', () => {
  it('allows adding a sort rule and persists it via onUpdateViewConfig', async () => {
    const onUpdateViewConfig = vi.fn()
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <DatabaseViews
          properties={properties}
          views={views}
          rows={rows}
          valuesByPage={{}}
          relations={[]}
          targetValuesByPage={{}}
          members={[]}
          onAddRow={vi.fn()}
          onUpdateRowTitle={vi.fn()}
          onSetPropertyValue={vi.fn()}
          onAddProperty={vi.fn()}
          onCreateView={vi.fn()}
          onUpdateViewConfig={onUpdateViewConfig}
        />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /sort/i }))
    await user.click(screen.getByRole('button', { name: /\+ add sort/i }))

    expect(onUpdateViewConfig).toHaveBeenCalledWith('v1', {
      sorts: [{ propertyId: 'p-title', direction: 'asc' }],
    })
  })
})
