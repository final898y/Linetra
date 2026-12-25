import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { AuthChangeEvent, AuthError, Session, User } from '@supabase/supabase-js'
import { useAuthStore } from '@/stores/auth'
import { supabase } from '@/api/supabase'
import { DEMO_GUEST_USER, setGuestModeStored } from '@/mocks/demoData'

// Mock supabase
vi.mock('@/api/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(),
      signInWithOAuth: vi.fn(),
      signOut: vi.fn(),
    },
  },
}))

const mockUser = {
  id: 'user-123',
  email: 'tester@example.com',
} as User

const mockSession = {
  access_token: 'token-123',
  user: mockUser,
} as Session

const mockAuthError = {
  name: 'AuthError',
  message: 'Auth failed',
} as AuthError

describe('Auth Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    setGuestModeStored(false)
    window.history.replaceState({}, '', '/')
  })

  it('captures OAuth callback error during initialize before redirect', async () => {
    window.history.replaceState(
      {},
      '',
      `/#error=server_error&error_description=${encodeURIComponent('此帳號不在允許登入名單內')}`
    )

    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    })

    const authStore = useAuthStore()
    await authStore.initialize()

    expect(authStore.session).toBeNull()
    expect(authStore.loading).toBe(false)
    expect(authStore.error).toBe('登入失敗：此帳號不在允許登入名單內')
  })

  it('initializes with default null values when no session exists', async () => {
    const authStore = useAuthStore()

    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    })

    await authStore.initialize()

    expect(authStore.user).toBeNull()
    expect(authStore.session).toBeNull()
    expect(authStore.loading).toBe(false)
    expect(authStore.error).toBeNull()
  })

  it('initializes with an active session and finishes loading', async () => {
    const authStore = useAuthStore()

    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: mockSession },
      error: null,
    })

    await authStore.initialize()

    expect(authStore.session).toEqual(mockSession)
    expect(authStore.user).toEqual(mockUser)
    expect(authStore.loading).toBe(false)
    expect(authStore.error).toBeNull()
  })

  it('updates session and user when auth state changes', async () => {
    let authChangeCallback: ((event: AuthChangeEvent, session: Session | null) => void) | null =
      null

    vi.mocked(supabase.auth.onAuthStateChange).mockImplementation((callback) => {
      authChangeCallback = callback
      return { data: { subscription: { id: 'sub-1', callback, unsubscribe: vi.fn() } } }
    })
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    })

    const authStore = useAuthStore()
    await authStore.initialize()

    authChangeCallback?.('SIGNED_IN', mockSession)
    expect(authStore.session).toEqual(mockSession)
    expect(authStore.user).toEqual(mockUser)

    authChangeCallback?.('SIGNED_OUT', null)
    expect(authStore.session).toBeNull()
    expect(authStore.user).toBeNull()
  })

  it('sets error on initialize failure and allows retry without duplicate listeners', async () => {
    const authStore = useAuthStore()

    vi.mocked(supabase.auth.getSession)
      .mockResolvedValueOnce({
        data: { session: null },
        error: mockAuthError,
      })
      .mockResolvedValueOnce({
        data: { session: mockSession },
        error: null,
      })

    await expect(authStore.initialize()).rejects.toEqual(mockAuthError)
    expect(authStore.loading).toBe(false)
    expect(authStore.error).toBe('驗證狀態初始化失敗，請重新整理或再次登入')

    await authStore.initialize()
    expect(authStore.session).toEqual(mockSession)
    expect(authStore.error).toBeNull()
    expect(supabase.auth.onAuthStateChange).toHaveBeenCalledTimes(1)
  })

  it('calls signInWithGoogle', async () => {
    const authStore = useAuthStore()
    vi.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({
      data: { provider: 'google', url: '' },
      error: null,
    })

    await authStore.signInWithGoogle()

    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: expect.any(String) },
    })
    expect(authStore.error).toBeNull()
  })

  it('sets error and throws when signInWithGoogle fails', async () => {
    const authStore = useAuthStore()
    vi.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({
      data: { provider: 'google', url: null },
      error: mockAuthError,
    })

    await expect(authStore.signInWithGoogle()).rejects.toEqual(mockAuthError)
    expect(authStore.error).toBe('登入失敗，請再試一次')
  })

  it('clears user and session on signOut', async () => {
    const authStore = useAuthStore()
    authStore.session = mockSession
    authStore.user = mockUser

    vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: null })

    await authStore.signOut()

    expect(supabase.auth.signOut).toHaveBeenCalledTimes(1)
    expect(authStore.session).toBeNull()
    expect(authStore.user).toBeNull()
    expect(authStore.error).toBeNull()
  })

  it('sets error and keeps state when signOut fails', async () => {
    const authStore = useAuthStore()
    authStore.session = mockSession
    authStore.user = mockUser

    vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: mockAuthError })

    await expect(authStore.signOut()).rejects.toEqual(mockAuthError)
    expect(authStore.error).toBe('登出失敗，請再試一次')
    expect(authStore.session).toEqual(mockSession)
    expect(authStore.user).toEqual(mockUser)

    authStore.clearError()
    expect(authStore.error).toBeNull()
  })

  it('enters, restores, and exits guest mode without touching Supabase', async () => {
    const authStore = useAuthStore()
    authStore.enterGuestMode()

    expect(authStore.isGuest).toBe(true)
    expect(authStore.session).toBeNull()
    expect(authStore.user).toEqual(DEMO_GUEST_USER)

    // New Pinia instance simulates page refresh restoring guest mode
    setActivePinia(createPinia())
    const restoredStore = useAuthStore()
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    })

    await restoredStore.initialize()
    expect(restoredStore.isGuest).toBe(true)
    expect(restoredStore.user).toEqual(DEMO_GUEST_USER)

    await restoredStore.signOut()
    expect(supabase.auth.signOut).not.toHaveBeenCalled()
    expect(restoredStore.isGuest).toBe(false)
    expect(restoredStore.user).toBeNull()
  })

  it('automatically exits guest mode when a real Supabase session is found', async () => {
    setGuestModeStored(true)
    const authStore = useAuthStore()
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: mockSession },
      error: null,
    })

    await authStore.initialize()

    expect(authStore.isGuest).toBe(false)
    expect(authStore.session).toEqual(mockSession)
    expect(authStore.user).toEqual(mockUser)
  })
})
