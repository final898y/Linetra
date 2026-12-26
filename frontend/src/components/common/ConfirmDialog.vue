<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { ExclamationTriangleIcon, QuestionMarkCircleIcon } from '@heroicons/vue/24/outline'
import { useConfirm } from '@/composables/useConfirm'

const { state, resolveConfirm } = useConfirm()

const dialogRef = ref<HTMLDialogElement | null>(null)
const cancelBtnRef = ref<HTMLButtonElement | null>(null)
let pressedOutside = false

const isOutsideDialog = (event: PointerEvent, dialog: HTMLDialogElement) => {
  const rect = dialog.getBoundingClientRect()
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
}

const handlePointerDown = (event: PointerEvent) => {
  const dialog = dialogRef.value
  if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
  pressedOutside = isOutsideDialog(event, dialog)
}

const handlePointerUp = (event: PointerEvent) => {
  const dialog = dialogRef.value
  if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
  if (pressedOutside && isOutsideDialog(event, dialog)) {
    closeDialog('cancel')
  }
  pressedOutside = false
}

const closeDialog = (value: 'confirm' | 'cancel') => {
  const dialog = dialogRef.value
  if (!dialog) {
    resolveConfirm(value === 'confirm')
    return
  }

  if (typeof dialog.close === 'function' && dialog.open) {
    dialog.close(value)
    return
  }

  dialog.returnValue = value
  dialog.removeAttribute('open')
  handleDialogClose()
}

const handleDialogClose = () => {
  const dialog = dialogRef.value
  const result = dialog?.returnValue ?? ''
  if (dialog) {
    dialog.returnValue = ''
  }
  if (state.value.isOpen) {
    resolveConfirm(result === 'confirm')
  }
}

watch(
  () => state.value.isOpen,
  async (open) => {
    await nextTick()
    const dialog = dialogRef.value
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal()
        } else {
          dialog.setAttribute('open', '')
        }
      }
      cancelBtnRef.value?.focus()
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close('')
      } else {
        dialog.removeAttribute('open')
      }
    }
  }
)
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="confirm-dialog-title"
    aria-describedby="confirm-dialog-message"
    class="confirm-dialog m-auto w-[calc(100vw-2rem)] max-w-md rounded-2xl border border-cream-border bg-cream-surface p-6 text-cream-text shadow-2xl"
    @close="handleDialogClose"
    @pointerdown="handlePointerDown"
    @pointerup="handlePointerUp"
  >
    <div class="flex items-start gap-4">
      <div
        class="flex size-11 shrink-0 items-center justify-center rounded-2xl"
        :class="
          state.variant === 'danger'
            ? 'bg-status-overdue/15 text-status-overdue'
            : 'bg-brand/15 text-brand'
        "
      >
        <ExclamationTriangleIcon
          v-if="state.variant === 'danger'"
          class="size-6"
          aria-hidden="true"
        />
        <QuestionMarkCircleIcon v-else class="size-6" aria-hidden="true" />
      </div>

      <div class="min-w-0 flex-1 space-y-2">
        <h1 id="confirm-dialog-title" class="text-lg font-extrabold tracking-tight text-cream-text">
          {{ state.title }}
        </h1>
        <p id="confirm-dialog-message" class="text-sm leading-relaxed text-cream-muted">
          {{ state.message }}
        </p>
      </div>
    </div>

    <form method="dialog" class="mt-6 flex items-center justify-end gap-3">
      <button
        ref="cancelBtnRef"
        type="submit"
        value="cancel"
        autofocus
        class="rounded-xl border border-cream-border bg-cream-bg px-4 py-2.5 text-sm font-bold text-cream-text transition-colors hover:bg-cream-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        @click.prevent="closeDialog('cancel')"
      >
        {{ state.cancelText }}
      </button>
      <button
        type="submit"
        value="confirm"
        class="rounded-xl px-4 py-2.5 text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2"
        :class="
          state.variant === 'danger'
            ? 'bg-status-overdue text-white shadow-lg shadow-status-overdue/20 hover:opacity-90 focus-visible:outline-status-overdue'
            : 'bg-cream-text text-dark-text shadow-lg shadow-cream-text/15 hover:opacity-90 focus-visible:outline-brand'
        "
        @click.prevent="closeDialog('confirm')"
      >
        {{ state.confirmText }}
      </button>
    </form>
  </dialog>
</template>

<style scoped>
.confirm-dialog::backdrop {
  background-color: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
}
</style>
