import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { vi } from 'vitest'
import type { Page } from '../../types/database'

const mockMembers = [
  {
    workspace_id: 'ws1',
    user_id: 'u1',
    role: 'member',
    created_at: '',
    profiles: { id: 'u1', display_name: 'Bob', avatar_url: null, updated_at: '' },
  },
]

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' } }),
}))

vi.mock('../../hooks/useWorkspaces', () => ({
  useWorkspaceMembers: () => ({ data: mockMembers }),
  useManageWorkspaceMember: () => ({
    addMember: { mutateAsync: vi.fn(), isPending: false },
    updateRole: { mutate: vi.fn() },
    removeMember: { mutate: vi.fn() },
  }),
}))

import { WorkspaceMembersModal } from './WorkspaceMembersModal'
import { ShareModal } from './ShareModal'

const samplePage: Page = {
  id: 'p1',
  workspace_id: 'ws1',
  parent_id: null,
  database_id: null,
  title: 'Roadmap',
  icon: '🗺️',
  cover_url: null,
  visibility: 'private',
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

describe('Workspace Permissions & Sharing', () => {
  it('hides invite controls when current user is a regular member', () => {
    const qc = new QueryClient()
    render(
      <QueryClientProvider client={qc}>
        <WorkspaceMembersModal workspaceId="ws1" onClose={vi.fn()} />
      </QueryClientProvider>,
    )
    expect(screen.queryByPlaceholderText(/user uuid to invite/i)).not.toBeInTheDocument()
  })

  it('toggles page visibility and public share link in ShareModal', async () => {
    const onUpdateVisibility = vi.fn().mockResolvedValue(undefined)
    const onTogglePublicLink = vi.fn().mockResolvedValue(undefined)
    const user = userEvent.setup()

    render(
      <ShareModal
        page={samplePage}
        onUpdateVisibility={onUpdateVisibility}
        onTogglePublicLink={onTogglePublicLink}
        onClose={vi.fn()}
      />,
    )

    await user.click(screen.getByText('Workspace'))
    expect(onUpdateVisibility).toHaveBeenCalledWith('workspace')

    await user.click(screen.getByRole('switch'))
    expect(onTogglePublicLink).toHaveBeenCalledWith(true)
  })
})
