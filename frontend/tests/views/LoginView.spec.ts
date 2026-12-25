import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import LoginView from '@/views/LoginView.vue'

vi.mock('/logo.svg', () => ({
  default: '/logo.svg',
}))

const mocks = vi.hoisted(() => ({
  signInWithGoogle: vi.fn(),
  clearError: vi.fn(),
  enterGuestMode: vi.fn(),
  routerPush: vi.fn(),
}))

const mockAuthStore = reactive({
  error: null as string | null,
  signInWithGoogle: mocks.signInWithGoogle,
  enterGuestMode: mocks.enterGuestMode,
  clearError: () => {
    mockAuthStore.error = null
    mocks.clearError()
  },
})

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mocks.routerPush }),
}))

vi.mock('@/stores/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/stores/auth')>()
  return {
    ...actual,
    useAuthStore: () => mockAuthStore,
  }
})

describe('LoginView.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAuthStore.error = null
    window.history.replaceState({}, '', '/login')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('calls signInWithGoogle and disables button while processing', async () => {
    let resolveLogin: (() => void) | null = null
    mocks.signInWithGoogle.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLogin = resolve
        })
    )

    const wrapper = mount(LoginView)
    const button = wrapper.get('button')

    await button.trigger('click')

    expect(mocks.signInWithGoogle).toHaveBeenCalledTimes(1)
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.text()).toContain('登入處理中...')

    resolveLogin?.()
    await flushPromises()
  })

  it('shows error message and re-enables button when signInWithGoogle fails', async () => {
    mocks.signInWithGoogle.mockImplementation(async () => {
      mockAuthStore.error = '登入失敗，請再試一次'
      throw new Error('OAuth error')
    })

    const wrapper = mount(LoginView)
    const button = wrapper.get('button')

    await button.trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="login-error"]').text()).toContain('登入失敗，請再試一次')
    expect(button.attributes('disabled')).toBeUndefined()
    expect(button.text()).toContain('以 Google 帳號登入')
  })

  it('displays whitelist rejection message from Before User Created Auth Hook', () => {
    window.history.replaceState(
      {},
      '',
      `/login#error=server_error&error_description=${encodeURIComponent('此帳號不在允許登入名單內')}`
    )

    const wrapper = mount(LoginView)

    expect(wrapper.get('[data-testid="login-error"]').text()).toBe(
      '登入失敗：此帳號不在允許登入名單內'
    )
  })

  it('displays signup_disabled message when new user signups are disabled', () => {
    window.history.replaceState(
      {},
      '',
      '/login#error=access_denied&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance'
    )

    const wrapper = mount(LoginView)

    expect(wrapper.get('[data-testid="login-error"]').text()).toBe(
      '目前僅限授權帳號登入，尚未開放新帳號註冊'
    )
  })

  it('displays access_denied message from OAuth query callback', () => {
    window.history.replaceState({}, '', '/login?error=access_denied')

    const wrapper = mount(LoginView)

    expect(wrapper.get('[data-testid="login-error"]').text()).toBe(
      '登入失敗：Google 授權未完成，請再試一次'
    )
  })

  it('displays generic OAuth error message from URL hash callback and clears it on retry', async () => {
    window.history.replaceState({}, '', '/login#error=server_error')
    mocks.signInWithGoogle.mockResolvedValue(undefined)

    const wrapper = mount(LoginView)

    expect(wrapper.get('[data-testid="login-error"]').text()).toBe(
      '登入失敗：Google 授權失敗，請再試一次'
    )

    await wrapper.get('button').trigger('click')
    expect(wrapper.find('[data-testid="login-error"]').exists()).toBe(false)
    expect(mocks.clearError).toHaveBeenCalledTimes(1)
  })

  it('displays authStore.error when present', () => {
    mockAuthStore.error = '驗證狀態初始化失敗，請重新整理或再次登入'

    const wrapper = mount(LoginView)

    expect(wrapper.get('[data-testid="login-error"]').text()).toBe(
      '驗證狀態初始化失敗，請重新整理或再次登入'
    )
  })

  it('enters guest preview mode and navigates to dashboard when clicking guest button', async () => {
    const wrapper = mount(LoginView)

    await wrapper.get('[data-testid="guest-preview-btn"]').trigger('click')

    expect(mocks.enterGuestMode).toHaveBeenCalledTimes(1)
    expect(mocks.routerPush).toHaveBeenCalledWith({ name: 'dashboard' })
  })
})
