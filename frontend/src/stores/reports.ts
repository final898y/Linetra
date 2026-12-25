import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/api/supabase'
import { useAuthStore } from '@/stores/auth'
import {
  DEMO_USER_ID,
  loadDemoReportsState,
  saveDemoReportsState,
  type DemoReportsState,
} from '@/mocks/demoData'
import dayjs from 'dayjs'
import type {
  Report,
  ReportWithTags,
  ReportInsert,
  ReportItemInsert,
  ReportStatus,
  ReportItem,
  Tag,
} from '@/types/models'
import type { FilterOptions } from '@/composables/useReportFilters'

let latestFetchRequestId = 0

export const buildKeywordFilter = (keyword: string): string => {
  const escapedKeyword = keyword
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_')
  const pattern = `"%${escapedKeyword}%"`
  return `subject.ilike.${pattern},remarks.ilike.${pattern}`
}

export const useReportStore = defineStore('report', () => {
  const authStore = useAuthStore()
  const reports = ref<ReportWithTags[]>([])
  const currentReport = ref<ReportWithTags | null>(null)
  const currentItems = ref<ReportItem[]>([])
  const loading = ref(false)

  const createLocalId = (prefix: string) =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  const hydrateDemoReport = (report: Report, state: DemoReportsState): ReportWithTags => {
    const tagMap = new Map(state.tags.map((tag) => [tag.id, tag]))
    const reportTags = state.reportTags
      .filter((rt) => rt.report_id === report.id)
      .map((rt) => {
        const tag = tagMap.get(rt.tag_id)
        return tag ? { report_id: rt.report_id, tag_id: rt.tag_id, tags: tag } : null
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)

    return {
      ...report,
      report_tags: reportTags,
    }
  }

  const reportsByDate = computed(() => {
    const group = new Map<string, ReportWithTags[]>()
    reports.value.forEach((report) => {
      if (report.announced_due_at) {
        const dateKey = dayjs(report.announced_due_at).format('YYYY-MM-DD')
        if (!group.has(dateKey)) {
          group.set(dateKey, [])
        }
        group.get(dateKey)!.push(report)
      }
    })
    return group
  })

  const allUniqueTags = computed(() => {
    const tags = new Set<string>()
    reports.value.forEach((report) => {
      report.report_tags?.forEach((rt) => {
        if (rt.tags?.name) tags.add(rt.tags.name)
      })
    })
    return Array.from(tags).sort()
  })

  const topTags = computed(() => {
    const tagCounts = new Map<string, number>()
    reports.value.forEach((report) => {
      report.report_tags?.forEach((rt) => {
        if (rt.tags?.name) {
          tagCounts.set(rt.tags.name, (tagCounts.get(rt.tags.name) || 0) + 1)
        }
      })
    })
    return Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map((entry) => entry[0])
  })

  const fetchReports = async (options?: FilterOptions) => {
    const requestId = ++latestFetchRequestId
    loading.value = true
    try {
      if (authStore.isGuest) {
        const state = loadDemoReportsState()
        let filtered = state.reports.map((report) => hydrateDemoReport(report, state))

        if (options?.statuses && options.statuses.length > 0) {
          filtered = filtered.filter((report) => options.statuses!.includes(report.status))
        } else {
          filtered = filtered.filter(
            (report) => report.status !== 'archived' && report.status !== 'deleted'
          )
        }

        if (options?.templateTypes && options.templateTypes.length > 0) {
          filtered = filtered.filter((report) =>
            options.templateTypes!.includes(report.template_type)
          )
        }

        if (options?.tags && options.tags.length > 0) {
          filtered = filtered.filter((report) =>
            report.report_tags?.some((rt) => rt.tags?.name && options.tags!.includes(rt.tags.name))
          )
        }

        if (options?.hideAnnouncements) {
          filtered = filtered.filter((report) => report.template_type !== 'announcement')
        }

        if (options?.hideCompleted && !options.statuses?.includes('completed')) {
          filtered = filtered.filter((report) => report.status !== 'completed')
        }

        if (options?.keyword) {
          const kw = options.keyword.toLowerCase()
          filtered = filtered.filter(
            (report) =>
              report.subject.toLowerCase().includes(kw) ||
              (report.remarks ?? '').toLowerCase().includes(kw)
          )
        }

        const direction = options?.sortOrder === 'desc' ? -1 : 1
        filtered.sort((a, b) => {
          if (!a.announced_due_at && !b.announced_due_at) return 0
          if (!a.announced_due_at) return 1
          if (!b.announced_due_at) return -1
          return (
            (new Date(a.announced_due_at).getTime() - new Date(b.announced_due_at).getTime()) *
            direction
          )
        })

        if (requestId === latestFetchRequestId) {
          reports.value = filtered
        }
        return
      }

      let query = supabase
        .from('reports')
        .select(
          `
          *,
          report_tags (
            tags (
              name
            )
          )
        `
        )
        .order('announced_due_at', { ascending: options?.sortOrder === 'desc' ? false : true })

      // 處理狀態多選 (若無選擇，預設排除 archived/deleted)
      if (options?.statuses && options.statuses.length > 0) {
        query = query.in('status', options.statuses)
      } else {
        query = query.not('status', 'in', '("archived","deleted")')
      }

      // 處理模板多選
      if (options?.templateTypes && options.templateTypes.length > 0) {
        query = query.in('template_type', options.templateTypes)
      }

      // 處理標籤多選 (任一符合 - 需要 join filter)
      if (options?.tags && options.tags.length > 0) {
        query = query.in('report_tags.tags.name', options.tags)
      }

      // 處理隱藏公告
      if (options?.hideAnnouncements) {
        query = query.neq('template_type', 'announcement')
      }

      // 處理隱藏已完成
      if (options?.hideCompleted && !options.statuses?.includes('completed')) {
        query = query.neq('status', 'completed')
      }

      // 處理關鍵字搜尋
      if (options?.keyword) {
        query = query.or(buildKeywordFilter(options.keyword))
      }

      const { data, error } = await query
      if (error) throw error
      if (requestId === latestFetchRequestId) {
        reports.value = (data as unknown as ReportWithTags[]) || []
      }
    } catch (error) {
      if (requestId === latestFetchRequestId) throw error
    } finally {
      if (requestId === latestFetchRequestId) loading.value = false
    }
  }

  const fetchReportById = async (id: string) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      const found = state.reports.find((report) => report.id === id)
      if (!found) throw new Error('找不到此範例案件')
      return hydrateDemoReport(found, state)
    }

    const { data, error } = await supabase
      .from('reports')
      .select(
        `
        *,
        report_tags (
          tags (
            name
          )
        )
      `
      )
      .eq('id', id)
      .single()
    if (error) throw error
    return data as unknown as ReportWithTags
  }

  const fetchReportItemsById = async (reportId: string) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      return state.reportItems
        .filter((item) => item.report_id === reportId)
        .sort((a, b) => a.sort_order - b.sort_order)
    }

    const { data, error } = await supabase
      .from('report_items')
      .select('*')
      .eq('report_id', reportId)
      .order('sort_order', { ascending: true })
    if (error) throw error
    return data as ReportItem[]
  }

  const createReport = async (reportData: ReportInsert) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      const now = dayjs().toISOString()
      const newReport: Report = {
        id: reportData.id || createLocalId('demo-report'),
        user_id: reportData.user_id || DEMO_USER_ID,
        template_type: reportData.template_type,
        department: reportData.department ?? null,
        subject: reportData.subject,
        remarks: reportData.remarks ?? null,
        formatted_content: reportData.formatted_content ?? null,
        actual_due_at: reportData.actual_due_at ?? null,
        announced_due_at: reportData.announced_due_at ?? null,
        sent_at: reportData.sent_at ?? null,
        importance_flag: reportData.importance_flag ?? false,
        status: reportData.status ?? 'pending',
        created_at: reportData.created_at ?? now,
        updated_at: reportData.updated_at ?? now,
      }
      state.reports.unshift(newReport)
      saveDemoReportsState(state)
      reports.value.unshift(hydrateDemoReport(newReport, state))
      return newReport
    }

    const { data, error } = await supabase.from('reports').insert(reportData).select().single()

    if (error) throw error
    const newReport = data as Report
    if (newReport) {
      reports.value.unshift(newReport)
    }
    return newReport
  }

  const createReportItems = async (items: ReportItemInsert[]) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      const newItems: ReportItem[] = items.map((item) => ({
        id: item.id || createLocalId('demo-item'),
        report_id: item.report_id,
        item_type: item.item_type,
        content: item.content,
        sort_order: item.sort_order,
      }))
      state.reportItems.push(...newItems)
      saveDemoReportsState(state)
      return
    }

    const { error } = await supabase.from('report_items').insert(items)

    if (error) throw error
  }

  const updateStatus = async (id: string, status: ReportStatus) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      const target = state.reports.find((r) => r.id === id)
      if (target) {
        target.status = status
        target.updated_at = dayjs().toISOString()
        saveDemoReportsState(state)
      }
      const index = reports.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        reports.value[index].status = status
      }
      return
    }

    try {
      const { error } = await supabase.from('reports').update({ status }).eq('id', id)
      if (error) throw error

      const index = reports.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        reports.value[index].status = status
      }
    } catch (error) {
      console.error('Error updating status:', error)
      throw error
    }
  }

  const updateReport = async (id: string, reportData: Partial<ReportInsert>) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      const targetIndex = state.reports.findIndex((r) => r.id === id)
      if (targetIndex === -1) throw new Error('找不到此範例案件')
      const updatedReport: Report = {
        ...state.reports[targetIndex],
        ...reportData,
        id,
        updated_at: dayjs().toISOString(),
      }
      state.reports[targetIndex] = updatedReport
      saveDemoReportsState(state)
      const index = reports.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        reports.value[index] = hydrateDemoReport(updatedReport, state)
      }
      return updatedReport
    }

    const { data, error } = await supabase
      .from('reports')
      .update(reportData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    const updatedReport = data as Report
    const index = reports.value.findIndex((r) => r.id === id)
    if (index !== -1 && updatedReport) {
      reports.value[index] = updatedReport
    }
    return updatedReport
  }

  const deleteReportItems = async (reportId: string) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      state.reportItems = state.reportItems.filter((item) => item.report_id !== reportId)
      saveDemoReportsState(state)
      return
    }

    const { error } = await supabase.from('report_items').delete().eq('report_id', reportId)
    if (error) throw error
  }

  const upsertTags = async (tagNames: string[], userId: string) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      const persisted: Tag[] = []
      for (const name of tagNames) {
        const existing = state.tags.find((t) => t.name === name && t.user_id === userId)
        if (existing) {
          persisted.push(existing)
        } else {
          const created: Tag = { id: createLocalId('demo-tag'), name, user_id: userId }
          state.tags.push(created)
          persisted.push(created)
        }
      }
      saveDemoReportsState(state)
      return persisted
    }

    const tagsToInsert = tagNames.map((name) => ({ name, user_id: userId }))
    const { data, error } = await supabase
      .from('tags')
      .upsert(tagsToInsert, { onConflict: 'user_id,name' })
      .select('id, name, user_id')

    if (error) throw error
    return data as Tag[]
  }

  const deleteReportTags = async (reportId: string) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      state.reportTags = state.reportTags.filter((rt) => rt.report_id !== reportId)
      saveDemoReportsState(state)
      return
    }

    const { error } = await supabase.from('report_tags').delete().eq('report_id', reportId)
    if (error) throw error
  }

  const createReportTags = async (reportTags: { report_id: string; tag_id: string }[]) => {
    if (authStore.isGuest) {
      const state = loadDemoReportsState()
      for (const link of reportTags) {
        const exists = state.reportTags.some(
          (rt) => rt.report_id === link.report_id && rt.tag_id === link.tag_id
        )
        if (!exists) state.reportTags.push(link)
      }
      saveDemoReportsState(state)
      return
    }

    const { error } = await supabase.from('report_tags').insert(reportTags)
    if (error) throw error
  }

  const setCurrentReport = (report: ReportWithTags | null) => {
    currentReport.value = report
  }

  const setCurrentItems = (items: ReportItem[]) => {
    currentItems.value = items
  }

  return {
    reports,
    currentReport,
    currentItems,
    reportsByDate,
    allUniqueTags,
    topTags,
    loading,
    fetchReports,
    fetchReportById,
    fetchReportItemsById,
    createReport,
    updateReport,
    createReportItems,
    deleteReportItems,
    updateStatus,
    upsertTags,
    deleteReportTags,
    createReportTags,
    setCurrentReport,
    setCurrentItems,
  }
})
