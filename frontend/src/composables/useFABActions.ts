import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useReportStore } from '@/stores/reports'
import { useAuthStore } from '@/stores/auth'
import { useGoogleCalendar } from '@/composables/useGoogleCalendar'
import { useToast } from '@/composables/useToast'
import { PlusIcon, DocumentDuplicateIcon, CalendarDaysIcon } from '@heroicons/vue/24/outline'
import { getReportBehavior } from '@/config/reportTemplates'
import type { Component } from 'vue'

export interface FABAction {
  icon: Component
  label: string
  handler: () => void
}

export function useFABActions() {
  const route = useRoute()
  const router = useRouter()
  const reportStore = useReportStore()
  const authStore = useAuthStore()
  const { addEvent } = useGoogleCalendar()
  const toast = useToast()

  const actions = computed<FABAction[]>(() => {
    switch (route.name) {
      case 'report-detail': {
        const report = reportStore.currentReport
        return [
          {
            icon: DocumentDuplicateIcon,
            label: '複製通報內容',
            handler: async () => {
              if (!report) return
              const text = report.formatted_content
              if (!text) {
                toast.warning('此案件無格式化內容')
                return
              }
              await navigator.clipboard.writeText(text)
              toast.success('已複製通報內容')
            },
          },
          {
            icon: CalendarDaysIcon,
            label: '加入 Google 日曆',
            handler: () => {
              if (!report) return
              const clientId = import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_ID
              if (!clientId) {
                toast.warning('請先設定 Google Calendar Client ID')
                return
              }
              const meetingStart = reportStore.currentItems.find(
                (item) => item.item_type === 'meeting_time'
              )?.content
              const meetingEnd = reportStore.currentItems.find(
                (item) => item.item_type === 'meeting_end_time'
              )?.content
              const calendarMode = getReportBehavior(report.template_type).calendarMode
              const isMeeting = calendarMode === 'meeting'
              if (isMeeting && !meetingStart) {
                toast.warning('請先設定會議時間')
                return
              }
              const eventStart = isMeeting
                ? meetingStart
                : report.announced_due_at || report.actual_due_at
              if (!eventStart) {
                toast.warning('請先設定案件日期')
                return
              }
              addEvent(
                clientId,
                {
                  summary: report.subject,
                  description: report.formatted_content || '',
                  startAt: isMeeting ? meetingStart! : eventStart,
                  endAt: isMeeting ? meetingEnd : undefined,
                  allDay: !isMeeting,
                },
                authStore.user?.email ?? undefined
              )
            },
          },
        ]
      }
      case 'dashboard':
      case 'calendar':
        return [
          {
            icon: PlusIcon,
            label: '建立新通報',
            handler: () => router.push('/reports/new'),
          },
        ]
      default:
        return []
    }
  })

  return { actions }
}
