import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InlineDatabaseBlock } from './InlineDatabaseBlock'

const mockUseAuth = vi.fn()
const mockUseUiStore = vi.fn()
const mockUseWorkspaceDatabases = vi.fn()
const mockUseDatabaseById = vi.fn()
const mockCreateViewMutate = vi.fn()
const mockUpdateViewConfigMutate = vi.fn()
const mockUpdatePageMutate = vi.fn()

function renderWithQuery(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('../../store/uiStore', () => ({
  useUiStore: () => mockUseUiStore(),
}))

vi.mock('../../hooks/useWorkspaces', () => ({
  useWorkspaceMembers: () => ({ data: [] }),
}))

vi.mock('../../hooks/usePages', () => ({
  usePageMutations: () => ({ updatePage: { mutate: mockUpdatePageMutate } }),
}))

vi.mock('../../hooks/useDatabase', () => ({
  useWorkspaceDatabases: (wsId: string | null) => mockUseWorkspaceDatabases(wsId),
  useDatabaseById: (dbId: string | undefined, instId: string | null) =>
    mockUseDatabaseById(dbId, instId),
  useDatabaseMutations: () => ({
    addRow: { mutate: vi.fn() },
    setPropertyValue: { mutate: vi.fn() },
    addProperty: { mutate: vi.fn() },
    createView: { mutate: mockCreateViewMutate },
    updateViewConfig: { mutate: mockUpdateViewConfigMutate },
  }),
}))

describe('InlineDatabaseBlock', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseAuth.mockReturnValue({ user: { id: 'u1' } })
    mockUseUiStore.mockReturnValue({ activeWorkspaceId: 'ws1' })
    mockUseWorkspaceDatabases.mockReturnValue({ data: [], isLoading: false })
    mockUseDatabaseById.mockReturnValue({
      isLoading: false,
      data: {
        databasePage: { id: 'db-page-1', title: 'Project Tasks', icon: '📋' },
        properties: [{ id: 'p-title', database_id: 'db1', name: 'Name', type: 'title', config: {}, position: 0 }],
        views: [{ id: 'v1', database_id: 'db1', block_instance_id: 'inst-1', name: 'Table', type: 'table', config: {}, position: 0 }],
        rows: [],
        valuesByPage: {},
        relations: [],
        targetValuesByPage: {},
      },
    })
  })

  it('renders a read-only placeholder when unauthenticated', () => {
    mockUseAuth.mockReturnValue({ user: null })

    renderWithQuery(
      <MemoryRouter>
        <InlineDatabaseBlock databaseId="db1" instanceId="inst-1" onSelectDatabase={vi.fn()} />
      </MemoryRouter>,
    )

    expect(screen.getByText(/Embedded database — sign in to view/i)).toBeInTheDocument()
  })

  it('renders database picker when databaseId is empty and calls onSelectDatabase', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    mockUseWorkspaceDatabases.mockReturnValue({
      isLoading: false,
      data: [{ id: 'db-99', page_id: 'p-99', title: 'Roadmap', icon: '🚀' }],
    })

    renderWithQuery(
      <MemoryRouter>
        <InlineDatabaseBlock databaseId="" instanceId="inst-2" onSelectDatabase={onSelect} />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /Roadmap/i }))
    expect(onSelect).toHaveBeenCalledWith('db-99')
  })

  it('seeds a default Table view for instanceId when views are empty', () => {
    mockUseDatabaseById.mockReturnValue({
      isLoading: false,
      data: {
        databasePage: { id: 'db-page-1', title: 'Project Tasks', icon: '📋' },
        properties: [],
        views: [],
        rows: [],
        valuesByPage: {},
        relations: [],
        targetValuesByPage: {},
      },
    })

    renderWithQuery(
      <MemoryRouter>
        <InlineDatabaseBlock databaseId="db1" instanceId="inst-new" onSelectDatabase={vi.fn()} />
      </MemoryRouter>,
    )

    expect(mockCreateViewMutate).toHaveBeenCalledWith({
      name: 'Table',
      type: 'table',
      config: {},
      blockInstanceId: 'inst-new',
    })
  })

  it('navigates to full-page database when clicking Open as full page', async () => {
    const user = userEvent.setup()

    renderWithQuery(
      <MemoryRouter initialEntries={['/page/host']}>
        <Routes>
          <Route
            path="/page/host"
            element={<InlineDatabaseBlock databaseId="db1" instanceId="inst-1" onSelectDatabase={vi.fn()} />}
          />
          <Route path="/page/db-page-1" element={<div>Full Page DB</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByDisplayValue('Project Tasks')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Open as full page/i }))
    expect(screen.getByText('Full Page DB')).toBeInTheDocument()
  })

  it('allows editing the inline database title and icon', async () => {
    const user = userEvent.setup()

    renderWithQuery(
      <MemoryRouter>
        <InlineDatabaseBlock databaseId="db1" instanceId="inst-1" onSelectDatabase={vi.fn()} />
      </MemoryRouter>,
    )

    const titleInput = screen.getByLabelText('Database title')
    await user.clear(titleInput)
    await user.type(titleInput, 'Sprint Board{Enter}')
    expect(mockUpdatePageMutate).toHaveBeenCalledWith(
      { id: 'db-page-1', title: 'Sprint Board' },
      expect.any(Object),
    )

    await user.click(screen.getByRole('button', { name: 'Change database icon' }))
    await user.click(screen.getByRole('button', { name: '🚀' }))
    expect(mockUpdatePageMutate).toHaveBeenCalledWith(
      { id: 'db-page-1', icon: '🚀' },
      expect.any(Object),
    )
  })
})
