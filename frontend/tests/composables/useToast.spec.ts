import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { useToast } from '@/composables/useToast'
import ToastContainer from '@/components/common/ToastContainer.vue'

describe('useToast & ToastContainer', () => {
  const toast = useToast()

  beforeEach(() => {
    vi.useFakeTimers()
    toast.clear()
  })

  afterEach(() => {
    toast.clear()
    vi.useRealTimers()
  })

  it('auto-dismisses toast after its duration', () => {
    toast.success('已複製通報內容')
    expect(toast.toasts.value).toHaveLength(1)
    expect(toast.toasts.value[0]).toMatchObject({
      variant: 'success',
      message: '已複製通報內容',
      duration: 3000,
    })

    vi.advanceTimersByTime(3000)
    expect(toast.toasts.value).toHaveLength(0)
  })

  it('caps visible toasts to 3 by evicting the oldest toast', () => {
    toast.info('訊息 1')
    toast.info('訊息 2')
    toast.info('訊息 3')
    toast.info('訊息 4')

    expect(toast.toasts.value.map((item) => item.message)).toEqual(['訊息 2', '訊息 3', '訊息 4'])
  })

  it('pauses auto-dismiss on hover and resumes on mouseleave', async () => {
    const wrapper = mount(ToastContainer)
    toast.success('操作成功', 2000)
    await wrapper.vm.$nextTick()

    const card = wrapper.get('[data-toast-variant="success"]')
    vi.advanceTimersByTime(1000)
    await card.trigger('mouseenter')
    vi.advanceTimersByTime(5000)
    expect(toast.toasts.value).toHaveLength(1)

    await card.trigger('mouseleave')
    vi.advanceTimersByTime(1000)
    expect(toast.toasts.value).toHaveLength(0)
  })

  it('dismisses immediately when clicking the close button', async () => {
    const wrapper = mount(ToastContainer)
    toast.error('發生錯誤')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('發生錯誤')
    await wrapper.get('button[aria-label="關閉通知"]').trigger('click')
    expect(toast.toasts.value).toHaveLength(0)
  })
})
