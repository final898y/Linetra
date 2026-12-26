<script setup lang="ts">
import { computed } from 'vue'
import type { ReportWithTags } from '@/types/models'
import { useTimeFormatter } from '@/composables/useTimeFormatter'
import { useToast } from '@/composables/useToast'
import { useReportStore } from '@/stores/reports'
import { ALL_REPORT_TYPES } from '@/config/reportTypes'
import { getReportBehavior } from '@/config/reportTemplates'
import { CheckIcon } from '@heroicons/vue/24/outline'

const props = defineProps<{
  report: ReportWithTags
}>()

const { formatRelative, formatFull, getRemainingTimeColor } = useTimeFormatter()
const toast = useToast()
const reportStore = useReportStore()
const reportTypeLabel = computed(
  () =>
    ALL_REPORT_TYPES.find((type) => type.id === props.report.template_type)?.name ||
    props.report.template_type
)
const reportTypeNoteClass = computed(() => {
  if (props.report.template_type === 'announcement') return 'report-card-note-announcement'
  if (props.report.template_type === 'task') return 'report-card-note-task'
  return 'report-card-note-type'
})
const showDueDates = computed(
  () => getReportBehavior(props.report.template_type).showDueDates !== false
)

const handleComplete = async () => {
  try {
    await reportStore.updateStatus(props.report.id, 'completed')
  } catch (error) {
    console.error('Failed to update status:', error)
    toast.error('更新狀態失敗，請稍後再試')
  }
}

const statusColors = {
  pending: 'bg-brand/10 text-brand border-brand/20',
  completed: 'bg-status-completed/10 text-status-completed border-status-completed/20',
  overdue: 'bg-status-overdue/10 text-status-overdue border-status-overdue/20',
  archived: 'bg-status-archived/10 text-status-archived border-status-archived/20',
  deleted: 'bg-status-overdue/5 text-status-overdue/70 border-status-overdue/10 grayscale',
}
</script>

<template>
  <div
    class="relative bg-cream-surface border border-cream-border rounded-2xl p-6 pt-8 hover:bg-cream-hover transition-all group flex flex-col justify-between h-full"
  >
    <div class="absolute -top-3 left-5 z-10 flex items-start gap-2">
      <span
        v-if="report.importance_flag"
        class="report-card-note report-card-note-important -rotate-2"
        aria-label="重要性"
      >
        重要案件
      </span>
      <span class="report-card-note rotate-2" :class="reportTypeNoteClass" aria-label="案件類型">
        案件：{{ reportTypeLabel }}
      </span>
    </div>
    <div>
      <div class="flex justify-between items-start mb-4">
        <span
          class="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase border"
          :class="statusColors[report.status]"
        >
          {{ report.status }}
        </span>
      </div>

      <h3 class="text-xl font-bold text-cream-text mb-2 line-clamp-2 leading-tight">
        {{ report.subject }}
      </h3>
      <p
        v-if="report.department"
        class="text-xs font-bold text-cream-muted uppercase tracking-wider mb-4"
      >
        {{ report.department }}
      </p>

      <!-- Tags display -->
      <div
        v-if="report.report_tags && report.report_tags.length > 0"
        class="flex flex-wrap gap-1 mb-4"
      >
        <span
          v-for="rt in report.report_tags"
          :key="rt.tags?.name"
          class="text-[9px] font-bold px-1.5 py-0.5 bg-cream-bg text-cream-muted border border-cream-border rounded"
        >
          #{{ rt.tags?.name }}
        </span>
      </div>
    </div>

    <div class="mt-6 pt-4 border-t border-cream-border/50">
      <div class="flex justify-between items-end gap-4">
        <div
          v-if="showDueDates && (report.announced_due_at || report.actual_due_at)"
          class="space-y-2"
        >
          <div v-if="report.announced_due_at">
            <p class="text-[10px] font-bold text-cream-muted uppercase tracking-widest mb-1">
              對外通知期限
            </p>
            <p
              class="text-sm font-bold"
              :class="
                getRemainingTimeColor(
                  report.announced_due_at,
                  report.status === 'completed' || report.status === 'deleted'
                )
              "
            >
              {{ formatFull(report.announced_due_at) }}
              <span class="ml-2">{{ formatRelative(report.announced_due_at) }}</span>
            </p>
          </div>
          <div v-if="report.actual_due_at">
            <p class="text-[10px] font-bold text-cream-muted uppercase tracking-widest mb-1">
              實際截止 (內控)
            </p>
            <p
              class="text-sm font-bold"
              :class="
                getRemainingTimeColor(
                  report.actual_due_at,
                  report.status === 'completed' || report.status === 'deleted'
                )
              "
            >
              {{ formatFull(report.actual_due_at) }}
              <span class="ml-2">{{ formatRelative(report.actual_due_at) }}</span>
            </p>
          </div>
        </div>
        <div v-else class="text-[10px] text-cream-muted font-bold tracking-widest uppercase mb-1">
          免截止期限
        </div>
        <button
          v-if="report.status !== 'completed'"
          @click.stop.prevent="handleComplete"
          class="w-8 h-8 rounded-lg bg-cream-bg border border-cream-border flex items-center justify-center hover:bg-brand hover:text-white hover:border-brand transition-all"
          title="標記完成"
        >
          <CheckIcon class="size-5" />
        </button>
      </div>
    </div>
  </div>
</template>
