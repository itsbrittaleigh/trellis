import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'

const mockAddComment = vi.fn().mockResolvedValue(undefined)
const mockToggleResolve = vi.fn()

vi.mock('../../hooks/useComments', () => ({
  useComments: () => ({
    data: [
      {
        id: 'c1',
        page_id: 'p1',
        block_id: 'blk-1',
        parent_comment_id: null,
        author_id: 'u1',
        body: 'Needs review',
        resolved_at: null,
        created_at: '',
        profiles: { id: 'u1', display_name: 'Alice', avatar_url: null, updated_at: '' },
      },
      {
        id: 'c2',
        page_id: 'p1',
        block_id: null,
        parent_comment_id: null,
        author_id: 'u1',
        body: 'Fixed typo',
        resolved_at: '2026-01-01T00:00:00Z',
        created_at: '',
        profiles: { id: 'u1', display_name: 'Alice', avatar_url: null, updated_at: '' },
      },
    ],
  }),
  useCommentMutations: () => ({
    addComment: { mutateAsync: mockAddComment, isPending: false },
    toggleResolve: { mutate: mockToggleResolve },
  }),
}))

import { CommentsPanel } from './CommentsPanel'

describe('CommentsPanel', () => {
  it('filters open vs resolved comments and submits new comments', async () => {
    const user = userEvent.setup()
    render(<CommentsPanel pageId="p1" activeBlockId="blk-2" onClose={vi.fn()} />)

    expect(screen.getByText('Needs review')).toBeInTheDocument()
    expect(screen.queryByText('Fixed typo')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Resolved' }))
    expect(screen.getByText('Fixed typo')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText(/add a comment/i), 'Looks great!')
    await user.click(screen.getByRole('button', { name: 'Comment' }))
    expect(mockAddComment).toHaveBeenCalledWith({ body: 'Looks great!', blockId: 'blk-2' })
  })
})
