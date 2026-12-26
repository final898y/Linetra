import { readonly, ref } from 'vue'

export type ToastVariant = 'success' | 'warning' | 'error' | 'info'

export interface ToastItem {
  id: number
  message: string
  variant: ToastVariant
  duration: number
}

export interface ToastOptions {
  variant?: ToastVariant
  duration?: number
}

const DEFAULT_DURATIONS: Record<ToastVariant, number> = {
  success: 3000,
  info: 3000,
  warning: 4000,
  error: 5000,
}

const MAX_TOASTS = 3

interface TimerState {
  timerId: ReturnType<typeof setTimeout> | null
  startedAt: number
  remaining: number
}

const toasts = ref<ToastItem[]>([])
const politeAnnouncement = ref('')
const assertiveAnnouncement = ref('')
const timers = new Map<number, TimerState>()
let nextToastId = 1

function clearTimer(id: number) {
  const state = timers.get(id)
  if (state?.timerId !== null && state?.timerId !== undefined) {
    clearTimeout(state.timerId)
  }
  timers.delete(id)
}

function scheduleDismiss(id: number, delay: number) {
  if (delay <= 0) return
  const existing = timers.get(id)
  if (existing?.timerId !== null && existing?.timerId !== undefined) {
    clearTimeout(existing.timerId)
  }
  const timerId = setTimeout(() => {
    dismiss(id)
  }, delay)
  timers.set(id, {
    timerId,
    startedAt: Date.now(),
    remaining: delay,
  })
}

function announce(message: string, variant: ToastVariant) {
  if (typeof document !== 'undefined') {
    const doc = document as Document & {
      ariaNotify?: (text: string, options?: { priority?: 'high' | 'normal' }) => void
    }
    if (typeof doc.ariaNotify === 'function') {
      doc.ariaNotify(message, { priority: variant === 'error' ? 'high' : 'normal' })
      return
    }
  }

  // Fallback for browsers without ariaNotify(): update pre-mounted ARIA live region
  if (variant === 'error') {
    assertiveAnnouncement.value = ''
    queueMicrotask(() => {
      assertiveAnnouncement.value = message
    })
  } else {
    politeAnnouncement.value = ''
    queueMicrotask(() => {
      politeAnnouncement.value = message
    })
  }
}

function show(message: string, options: ToastOptions = {}): number {
  const variant = options.variant ?? 'info'
  const duration = options.duration ?? DEFAULT_DURATIONS[variant]
  const id = nextToastId++

  if (toasts.value.length >= MAX_TOASTS) {
    const oldest = toasts.value[0]
    if (oldest) dismiss(oldest.id)
  }

  toasts.value = [...toasts.value, { id, message, variant, duration }]
  scheduleDismiss(id, duration)
  announce(message, variant)

  return id
}

function dismiss(id: number) {
  clearTimer(id)
  toasts.value = toasts.value.filter((item) => item.id !== id)
}

function pause(id: number) {
  const state = timers.get(id)
  if (!state || state.timerId === null) return
  clearTimeout(state.timerId)
  const elapsed = Date.now() - state.startedAt
  state.remaining = Math.max(0, state.remaining - elapsed)
  state.timerId = null
}

function resume(id: number) {
  const state = timers.get(id)
  if (!state || state.timerId !== null) return
  if (state.remaining <= 0) {
    dismiss(id)
    return
  }
  scheduleDismiss(id, state.remaining)
}

function clear() {
  for (const id of [...timers.keys()]) {
    clearTimer(id)
  }
  toasts.value = []
}

export function useToast() {
  return {
    toasts: readonly(toasts),
    politeAnnouncement: readonly(politeAnnouncement),
    assertiveAnnouncement: readonly(assertiveAnnouncement),
    show,
    success: (message: string, duration?: number) => show(message, { variant: 'success', duration }),
    warning: (message: string, duration?: number) => show(message, { variant: 'warning', duration }),
    error: (message: string, duration?: number) => show(message, { variant: 'error', duration }),
    info: (message: string, duration?: number) => show(message, { variant: 'info', duration }),
    dismiss,
    pause,
    resume,
    clear,
  }
}
