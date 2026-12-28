import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'

const mockGetSession = vi.fn()
const mockOnAuthStateChange = vi.fn()
const mockSignInWithPassword = vi.fn()
const mockSignInWithOAuth = vi.fn()
const mockUpdate = vi.fn()

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      onAuthStateChange: (cb: unknown) => mockOnAuthStateChange(cb),
      signInWithPassword: (args: unknown) => mockSignInWithPassword(args),
      signUp: vi.fn(),
      signInWithOAuth: (args: unknown) => mockSignInWithOAuth(args),
      signOut: vi.fn(),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { id: 'u1', display_name: 'Alice', avatar_url: null, updated_at: '' },
          }),
        }),
      }),
      update: (payload: unknown) => {
        mockUpdate(payload)
        return {
          eq: () => ({
            select: () => ({
              single: async () => ({
                data: { id: 'u1', ...(payload as object) },
                error: null,
              }),
            }),
          }),
        }
      },
    }),
  },
}))

import { AuthProvider } from '../../contexts/AuthContext'
import { ProtectedRoute } from './ProtectedRoute'
import { LoginPage } from '../../pages/LoginPage'
import { ProfileSettingsModal } from './ProfileSettingsModal'

describe('Authentication & Profile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockOnAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } })
  })

  it('redirects unauthenticated users from protected routes to /login', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } })

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/workspace/123']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/workspace/:id"
              element={
                <ProtectedRoute>
                  <div>Secret Workspace</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to notion clone/i })).toBeInTheDocument()
    })
  })

  it('triggers Google OAuth sign-in when Google button is clicked', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } })
    mockSignInWithOAuth.mockResolvedValue({ error: null })
    const user = userEvent.setup()

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByText('Google')).toBeInTheDocument())
    await user.click(screen.getByText('Google'))
    expect(mockSignInWithOAuth).toHaveBeenCalledWith(expect.objectContaining({ provider: 'google' }))
  })

  it('updates display name in ProfileSettingsModal', async () => {
    mockGetSession.mockResolvedValue({
      data: { session: { user: { id: 'u1', email: 'alice@example.com' } } },
    })
    const onClose = vi.fn()
    const user = userEvent.setup()

    render(
      <AuthProvider>
        <ProfileSettingsModal onClose={onClose} />
      </AuthProvider>,
    )

    const input = await screen.findByLabelText(/display name/i)
    await user.clear(input)
    await user.type(input, 'Alice Cooper')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ display_name: 'Alice Cooper' }))
      expect(onClose).toHaveBeenCalled()
    })
  })
})
