import { render, screen, waitFor } from '@testing-library/react'
import { vi } from 'vitest'

vi.mock('./lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}))

import App from './App'

describe('App', () => {
  it('renders sign-in screen when unauthenticated', async () => {
    render(<App />)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to notion clone/i })).toBeInTheDocument()
    })
  })
})
