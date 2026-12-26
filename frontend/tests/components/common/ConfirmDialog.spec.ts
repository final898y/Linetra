import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { useConfirm } from '@/composables/useConfirm'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

describe('useConfirm & ConfirmDialog', () => {
  it('resolves true when confirm button is clicked', async () => {
    const wrapper = mount(ConfirmDialog)
    const { confirm } = useConfirm()

    const pending = confirm({
      title: '刪除案件',
      message: '確定要刪除此案件嗎？',
      confirmText: '確認刪除',
      variant: 'danger',
    })
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('刪除案件')
    expect(wrapper.text()).toContain('確定要刪除此案件嗎？')

    await wrapper.get('button[value="confirm"]').trigger('click')
    await expect(pending).resolves.toBe(true)
  })

  it('resolves false when cancel button is clicked', async () => {
    const wrapper = mount(ConfirmDialog)
    const { confirm } = useConfirm()

    const pending = confirm({
      title: '停用公文範本',
      message: '確定要停用這個公文範本嗎？',
    })
    await wrapper.vm.$nextTick()

    await wrapper.get('button[value="cancel"]').trigger('click')
    await expect(pending).resolves.toBe(false)
  })
})
