<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XCircleIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import { useToast, type ToastVariant } from '@/composables/useToast'

const { toasts, politeAnnouncement, assertiveAnnouncement, dismiss, pause, resume } = useToast()

const regionRef = ref<HTMLElement | null>(null)

const variantStyles: Record<
  ToastVariant,
  { accent: string; iconBg: string; iconColor: string; icon: typeof CheckCircleIcon }
> = {
  success: {
    accent: 'bg-status-completed',
    iconBg: 'bg-status-completed/15',
    iconColor: 'text-status-completed',
    icon: CheckCircleIcon,
  },
  warning: {
    accent: 'bg-status-warning',
    iconBg: 'bg-status-warning/15',
    iconColor: 'text-status-warning',
    icon: ExclamationTriangleIcon,
  },
  error: {
    accent: 'bg-status-overdue',
    iconBg: 'bg-status-overdue/15',
    iconColor: 'text-status-overdue',
    icon: XCircleIcon,
  },
  info: {
    accent: 'bg-brand',
    iconBg: 'bg-brand/15',
    iconColor: 'text-brand',
    icon: InformationCircleIcon,
  },
}

// Promote toast container to the browser top layer via Popover API when supported
watch(
  () => toasts.value.length,
  (count) => {
    const el = regionRef.value as
      | (HTMLElement & { showPopover?: () => void; hidePopover?: () => void })
      | null
    if (!el || typeof el.showPopover !== 'function' || typeof el.hidePopover !== 'function') return
    try {
      if (count > 0 && !el.matches(':popover-open')) {
        el.showPopover()
      } else if (count === 0 && el.matches(':popover-open')) {
        el.hidePopover()
      }
    } catch {
      // Ignore if environment does not fully support popover state transitions
    }
  },
  { flush: 'post' }
)

const handleFocusOut = (id: number, event: FocusEvent) => {
  const currentTarget = event.currentTarget as HTMLElement | null
  const nextFocused = event.relatedTarget as Node | null
  if (!currentTarget || !nextFocused || !currentTarget.contains(nextFocused)) {
    resume(id)
  }
}
</script>

<template>
  <!-- Pre-mounted hidden ARIA live regions as fallback for browsers without ariaNotify() -->
  <div class="sr-only" aria-live="polite" aria-atomic="true">{{ politeAnnouncement }}</div>
  <div class="sr-only" aria-live="assertive" aria-atomic="true">{{ assertiveAnnouncement }}</div>

  <div
    ref="regionRef"
    popover="manual"
    role="region"
    aria-label="系統通知"
    class="toast-region pointer-events-none fixed top-4 right-4 z-[60] m-0 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3 border-0 bg-transparent p-0"
  >
    <TransitionGroup name="toast-slide">
      <div
        v-for="item in toasts"
        :key="item.id"
        :data-toast-variant="item.variant"
        class="pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl border border-dark-border bg-dark-surface px-4 py-3.5 text-dark-text shadow-2xl shadow-black/30"
        @mouseenter="pause(item.id)"
        @mouseleave="resume(item.id)"
        @focusin="pause(item.id)"
        @focusout="handleFocusOut(item.id, $event)"
      >
        <span
          aria-hidden="true"
          class="absolute inset-y-0 left-0 w-1"
          :class="variantStyles[item.variant].accent"
        />

        <div
          class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl"
          :class="variantStyles[item.variant].iconBg"
        >
          <component
            :is="variantStyles[item.variant].icon"
            class="size-5"
            :class="variantStyles[item.variant].iconColor"
            aria-hidden="true"
          />
        </div>

        <p class="min-w-0 flex-1 self-center text-sm font-semibold leading-relaxed break-words">
          {{ item.message }}
        </p>

        <button
          type="button"
          aria-label="關閉通知"
          class="shrink-0 rounded-lg p-1 text-dark-muted transition-colors hover:bg-dark-elevated hover:text-dark-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          @click="dismiss(item.id)"
        >
          <XMarkIcon class="size-4" aria-hidden="true" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-region {
  inset: auto;
  top: 1rem;
  right: 1rem;
  overflow: visible;
}

.toast-slide-enter-active,
.toast-slide-leave-active {
  transition:
    opacity 0.22s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(1.25rem) scale(0.98);
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(1.25rem) scale(0.98);
}

.toast-slide-move {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

@media (prefers-reduced-motion: reduce) {
  .toast-slide-enter-active,
  .toast-slide-leave-active,
  .toast-slide-move {
    transition: opacity 0.01ms;
  }

  .toast-slide-enter-from,
  .toast-slide-leave-to {
    transform: none;
  }
}
</style>
