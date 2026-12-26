import { readonly, ref } from 'vue'

export type ConfirmVariant = 'danger' | 'default'

export interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: ConfirmVariant
}

export interface ConfirmState {
  isOpen: boolean
  title: string
  message: string
  confirmText: string
  cancelText: string
  variant: ConfirmVariant
}

const state = ref<ConfirmState>({
  isOpen: false,
  title: '',
  message: '',
  confirmText: '確認',
  cancelText: '取消',
  variant: 'default',
})

let activeResolver: ((confirmed: boolean) => void) | null = null

function confirm(options: ConfirmOptions): Promise<boolean> {
  if (activeResolver) {
    activeResolver(false)
    activeResolver = null
  }

  state.value = {
    isOpen: true,
    title: options.title,
    message: options.message,
    confirmText: options.confirmText ?? '確認',
    cancelText: options.cancelText ?? '取消',
    variant: options.variant ?? 'default',
  }

  return new Promise<boolean>((resolve) => {
    activeResolver = resolve
  })
}

function resolveConfirm(confirmed: boolean) {
  const resolver = activeResolver
  activeResolver = null
  state.value = {
    ...state.value,
    isOpen: false,
  }
  resolver?.(confirmed)
}

export function useConfirm() {
  return {
    state: readonly(state),
    confirm,
    resolveConfirm,
  }
}
